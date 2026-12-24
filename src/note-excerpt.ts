import { type NoteDocument, noteTextContent } from "./note-markdown";

export interface NoteExcerptOptions {
	anchor: string | null;
	idPrefix: string;
}

type DocumentChild = NoteDocument["children"][number];
type DocumentElement = Extract<DocumentChild, { type: "element" }>;

function headingLevel(node: DocumentChild): number {
	return node.type === "element" && /^h[1-6]$/.test(node.tagName)
		? Number(node.tagName.slice(1))
		: 0;
}

function containsAnchor(node: DocumentChild, id: string): boolean {
	return (
		node.type === "element" &&
		(node.properties.id === id ||
			node.children.some((child) => containsAnchor(child, id)))
	);
}

function decodeAnchor(anchor: string): string {
	try {
		return decodeURIComponent(anchor.replace(/^#/, ""));
	} catch {
		return anchor.replace(/^#/, "");
	}
}

/** Narrow the input before MarkdownPreview clones a long note for rendering. */
export function getFigureExcerpt(
	tree: NoteDocument,
	anchor: string | null,
): NoteDocument | null {
	if (!anchor) return null;
	const id = decodeAnchor(anchor);
	const figure = tree.children.find(
		(child) =>
			child.type === "element" &&
			child.tagName === "figure" &&
			child.properties.id === id,
	);
	return figure ? { type: "root", children: [figure] } : null;
}

/** A soft size budget: keep complete blocks even when one code block is long. */
function introductoryBlocks(children: DocumentChild[]): DocumentChild[] {
	let blockCount = 0;
	let length = 0;
	let end = children.length;
	for (const [index, child] of children.entries()) {
		const isHeading = headingLevel(child) > 0;
		const isContent =
			child.type === "element" && !isHeading && child.tagName !== "hr";
		if (
			blockCount > 0 &&
			(blockCount >= 6 ||
				length >= 1800 ||
				(isHeading && (blockCount >= 3 || length >= 1000)))
		) {
			end = index;
			break;
		}
		if (isContent) blockCount++;
		if (child.type !== "doctype") length += noteTextContent(child).length;
	}
	// Do not end on a heading whose body was excluded by the budget.
	while (end > 0) {
		const last = children[end - 1];
		const whitespace = last.type === "text" && !last.value.trim();
		if (!headingLevel(last) && !whitespace) break;
		end--;
	}
	return children.slice(0, end || children.length);
}

const ID_REFERENCE_PROPERTIES = [
	"ariaActiveDescendant",
	"ariaControls",
	"ariaDescribedBy",
	"ariaDetails",
	"ariaErrorMessage",
	"ariaFlowTo",
	"ariaLabelledBy",
	"ariaOwns",
	"headers",
	"htmlFor",
];

export function namespaceNoteIds(tree: NoteDocument, prefix: string): void {
	const ids = new Set<string>();
	function visit(
		nodes: DocumentChild[],
		apply: (node: DocumentElement) => void,
	) {
		for (const node of nodes) {
			if (node.type !== "element") continue;
			apply(node);
			visit(node.children, apply);
		}
	}
	visit(tree.children, (node) => {
		const id = node.properties.id;
		if (typeof id === "string") ids.add(id);
	});
	const mapId = (id: string) => (ids.has(id) ? `${prefix}${id}` : id);
	visit(tree.children, ({ properties }) => {
		if (typeof properties.id === "string") {
			properties.id = mapId(properties.id);
		}
		for (const key of ["href", "xLinkHref"]) {
			const value = properties[key];
			if (typeof value === "string" && value.startsWith("#")) {
				const id = decodeAnchor(value);
				if (ids.has(id)) properties[key] = `#${mapId(id)}`;
			}
		}
		for (const key of ID_REFERENCE_PROPERTIES) {
			const value = properties[key];
			if (typeof value === "string") {
				properties[key] = value.split(/\s+/).map(mapId).join(" ");
			} else if (Array.isArray(value)) {
				properties[key] = value.map((id) =>
					typeof id === "string" ? mapId(id) : id,
				);
			}
		}
	});
}

/** Run after rehypeSlug so repeated headings keep their full-document anchors. */
export function rehypeNoteExcerpt(options: NoteExcerptOptions) {
	return (tree: NoteDocument) => {
		const { children } = tree;
		const anchor = options.anchor ? decodeAnchor(options.anchor) : null;
		const start = anchor
			? children.findIndex((child) => containsAnchor(child, anchor))
			: -1;
		if (start >= 0) {
			// An explicit ID inside a heading names the same section as its slug.
			const level = headingLevel(children[start]);
			let end = start + 1;
			if (level) {
				while (end < children.length) {
					const nextLevel = headingLevel(children[end]);
					if (nextLevel && nextLevel <= level) break;
					end++;
				}
			}
			tree.children = children.slice(start, end);
		} else {
			tree.children = introductoryBlocks(children);
			if (anchor) {
				tree.children.unshift({
					type: "element",
					tagName: "p",
					properties: { className: ["note-excerpt-notice"] },
					children: [
						{
							type: "text",
							value: "未找到该小节，显示章节开头。",
						},
					],
				});
			}
		}
		namespaceNoteIds(tree, options.idPrefix);
	};
}
