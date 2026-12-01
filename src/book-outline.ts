import { type NoteDocument, noteTextContent } from "./note-markdown";
import type { NestedTreeNode, NoteLinkTarget } from "./notes";

type Element = Extract<NoteDocument["children"][number], { type: "element" }>;
type Child = Element["children"][number];
type Section = { heading: Element; body: Child[] };
type ResolveLink = (href: string) => NoteLinkTarget | null;

const platePaths = new Set(
	Object.keys(import.meta.glob("/public/assets/notes/bookplates/*.webp")),
);

function element(
	tagName: string,
	children: Child[],
	className?: string,
): Element {
	return {
		type: "element",
		tagName,
		properties: className ? { className: [className] } : {},
		children,
	};
}

function text(value: string): Child {
	return { type: "text", value };
}

function isTag(node: Child | undefined, ...tags: string[]): node is Element {
	return node?.type === "element" && tags.includes(node.tagName);
}

function firstLink(
	node: Child,
	accepts: (href: string) => boolean,
): Element | undefined {
	if (node.type !== "element") return;
	const href = node.properties.href;
	if (node.tagName === "a" && typeof href === "string" && accepts(href))
		return node;
	for (const child of node.children) {
		const link = firstLink(child, accepts);
		if (link) return link;
	}
}

function splitAtHeadings(nodes: Child[], level: string) {
	const lead: Child[] = [];
	const sections: Section[] = [];
	let body = lead;
	for (const node of nodes) {
		if (isTag(node, level)) {
			body = [];
			sections.push({ heading: node, body });
		} else body.push(node);
	}
	return { lead, sections };
}

function childDirectory(book: NestedTreeNode): Element {
	return element(
		"ul",
		book.children.map((child) => {
			const file = "file" in child ? child.file : child.indexFile;
			if (file) {
				const link = element("a", [text(child.title)]);
				link.properties.href = file.replace(/^\.\//, "/");
				return element("li", [link]);
			}
			return element("li", [
				text(child.title),
				...("children" in child ? [childDirectory(child)] : []),
			]);
		}),
		"book-entries",
	);
}

// The part headings themselves replace a second, identical in-page list of jumps.
function repeatsParts(node: Child, sections: Section[]) {
	if (!isTag(node, "details") || !sections.length) return false;
	const blocks = node.children.filter(
		(child) => child.type !== "text" || child.value.trim(),
	);
	if (
		blocks.length !== 2 ||
		!isTag(blocks[0], "summary") ||
		!isTag(blocks[1], "ul", "ol")
	)
		return false;
	const items = blocks[1].children.filter((child) => isTag(child, "li"));
	return (
		items.length === sections.length &&
		items.every((item, index) => {
			const heading = sections[index].heading;
			const partNumber = heading.children.find(
				(child) => isTag(child, "span") && child.properties.id,
			);
			const label = item.children.filter(
				(child) => child.type !== "text" || child.value.trim(),
			);
			const [link] = label;
			if (
				label.length !== 1 ||
				!isTag(link, "a") ||
				noteTextContent(link).trim() !== noteTextContent(heading).trim()
			)
				return false;
			return [
				heading.properties.id,
				isTag(partNumber, "span") && partNumber.properties.id,
			].some(
				(id) => typeof id === "string" && link.properties.href === `#${id}`,
			);
		})
	);
}

export function buildBookOutline(
	tree: NoteDocument,
	book: NestedTreeNode,
	resolveLink: ResolveLink,
	grouped: boolean,
	plannedLabel: string,
): NoteDocument {
	const blocks = tree.children.filter(
		(node): node is Child =>
			node.type !== "doctype" &&
			(node.type !== "text" || Boolean(node.value.trim())),
	);
	const title = isTag(blocks[0], "h1")
		? blocks[0]
		: element("h1", [text(book.title)]);
	if (title === blocks[0]) blocks.shift();
	const intro = isTag(blocks[0], "p") ? blocks.shift() : undefined;
	const header = element(
		"header",
		[element("div", intro ? [title, intro] : [title])],
		"book-outline-header",
	);
	const plate = `/assets/notes/bookplates/${book.key}.webp`;
	if (platePaths.has(`/public${plate}`)) {
		const drawing = element("span", [], "book-outline-plate");
		drawing.properties.ariaHidden = true;
		drawing.properties.style = `--book-plate: url("${import.meta.env.BASE_URL}${plate.slice(1)}")`;
		header.children.push(drawing);
	}

	function noteDestination(href: string) {
		if (href.startsWith("#")) return;
		const target = resolveLink(href);
		if (target && !target.isWiki && target.file !== book.indexFile)
			return target.file;
	}
	const leadsToNote = (href: string) => Boolean(noteDestination(href));
	const published = (href: string) => {
		const file = noteDestination(href);
		return Boolean(file && !file.includes("/_drafts/"));
	};
	function isReadingList(node: Child) {
		return isTag(node, "ul", "ol") && Boolean(firstLink(node, leadsToNote));
	}
	function directoryList(node: Child): Child {
		if (node.type !== "element" || !isReadingList(node)) return node;
		return {
			...node,
			properties: {
				...node.properties,
				className: [
					...(Array.isArray(node.properties.className)
						? node.properties.className
						: []),
					"book-entries",
				],
			},
		};
	}
	function chapterBody(section: Section): Child[] {
		const { lead, sections: chapters } = splitAtHeadings(section.body, "h3");
		const body = lead.map(directoryList);
		const readable = chapters.map((chapter) =>
			Boolean(
				firstLink(chapter.heading, leadsToNote) ||
					chapter.body.some((node) => firstLink(node, published)),
			),
		);
		const lastLinked = readable.lastIndexOf(true);
		const remaining: Child[] = [];
		chapters.forEach((chapter, index) => {
			const contents = chapter.body.map(directoryList);
			if (readable[index] || !contents.length) {
				body.push(
					element("div", [chapter.heading, ...contents], "book-chapter"),
				);
			} else {
				const planned = element(
					"details",
					[element("summary", [chapter.heading]), ...contents],
					"book-planned",
				);
				if (lastLinked >= 0 && index > lastLinked) remaining.push(planned);
				else body.push(planned);
			}
		});
		if (remaining.length)
			body.push(
				element(
					"details",
					[element("summary", [text(plannedLabel)]), ...remaining],
					"book-planned",
				),
			);
		return body;
	}
	function preview(section: Section) {
		const chapters = section.body.filter((child) => isTag(child, "h3"));
		const list = section.body.find(isReadingList);
		const entries = chapters.length
			? chapters
			: isTag(list, "ol", "ul")
				? list.children.filter((child) => isTag(child, "li"))
				: [];
		return entries
			.slice(0, 2)
			.map((entry) =>
				noteTextContent(entry)
					.trim()
					.replace(/^\d+(?:\.\d+)*\s+/, ""),
			)
			.join(" · ");
	}

	const { lead, sections } = splitAtHeadings(blocks, "h2");
	const parts = sections.filter(
		(s) =>
			s.body.some(isReadingList) ||
			s.body.some(
				(node) =>
					isTag(node, "h3") && (grouped || firstLink(node, leadsToNote)),
			),
	);
	const partSet = new Set(parts);
	const collapsible = grouped || parts.length > 1;
	const firstPart =
		parts.find((s) => s.body.some((node) => firstLink(node, leadsToNote))) ??
		parts[0];
	const content = lead
		.filter((node) => !repeatsParts(node, parts))
		.map(directoryList);
	if (!parts.length && !lead.some(isReadingList) && book.children.length)
		content.unshift(childDirectory(book));
	for (const section of sections) {
		if (!partSet.has(section)) {
			content.push(section.heading, ...section.body);
		} else if (!collapsible) {
			content.push(
				element(
					"section",
					[section.heading, ...chapterBody(section)],
					"book-flat-section",
				),
			);
		} else {
			const excerpt = element(
				"span",
				[text(preview(section))],
				"book-part-preview",
			);
			excerpt.properties.ariaHidden = true;
			const label = element("span", section.heading.children, "book-part-name");
			const heading = { ...section.heading, children: [label, excerpt] };
			const part = element(
				"details",
				[
					element("summary", [heading]),
					element("div", chapterBody(section), "book-part-content"),
				],
				"book-part",
			);
			if (section === firstPart) part.properties.open = true;
			content.push(part);
		}
	}
	return {
		...tree,
		children: [element("section", [header, ...content], "book-outline")],
	};
}

export function revealOutlineTarget(target: globalThis.Element) {
	if (!target.closest(".book-outline")) return;
	let fold = target.closest("details");
	while (fold) {
		fold.open = true;
		fold = fold.parentElement?.closest("details") ?? null;
	}
}

export function outlinePosition(reader: HTMLElement | null) {
	const outline = reader?.querySelector(".book-outline");
	if (!outline) return;
	const focused = document.activeElement;
	return {
		open: Array.from(outline.querySelectorAll("details"), (fold) => fold.open),
		href:
			focused instanceof HTMLAnchorElement && outline.contains(focused)
				? focused.getAttribute("href")
				: null,
	};
}

export function restoreOutlinePosition(
	reader: HTMLElement,
	position: ReturnType<typeof outlinePosition>,
) {
	if (!position) return;
	const outline = reader.querySelector(".book-outline");
	outline?.querySelectorAll("details").forEach((fold, index) => {
		if (index < position.open.length) fold.open = position.open[index];
	});
	if (position.href && outline) {
		Array.from(outline.querySelectorAll("a"))
			.find((link) => link.getAttribute("href") === position.href)
			?.focus({ preventScroll: true });
	}
}
