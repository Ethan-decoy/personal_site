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

function isTag<Tag extends string>(
	node: Child | undefined,
	...tags: Tag[]
): node is Element & { tagName: Tag } {
	return node?.type === "element" && tags.some((tag) => tag === node.tagName);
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

export const bookOutlineLabels = {
	zh: {
		parts: "全书分篇",
		part: "分篇",
		planned: "编排中",
		loadFailed: "目录加载失败",
		retry: "重试",
		sectionCount: (count: number) => count + " 节",
	},
	en: {
		parts: "Book parts",
		part: "Part",
		planned: "Planned",
		loadFailed: "Couldn’t load this section",
		retry: "Retry",
		sectionCount: (count: number) =>
			count + (count === 1 ? " section" : " sections"),
	},
};

type Labels = (typeof bookOutlineLabels)["zh"];

type DirectoryTarget = { file: string; count?: string };
type ResolveDirectory = (href: string) => DirectoryTarget | undefined;

function chapterSizes(book: NestedTreeNode) {
	const sizes = new Map<string, number>();
	function visit(directory: NestedTreeNode) {
		if (directory.indexFile && directory !== book) {
			sizes.set(
				directory.indexFile,
				directory.children.filter((child) => "file" in child || child.indexFile)
					.length,
			);
		}
		for (const child of directory.children)
			if ("children" in child) visit(child);
	}
	visit(book);
	return sizes;
}

function withClass(node: Element, className: string): Element {
	return {
		...node,
		properties: {
			...node.properties,
			className: [
				...(Array.isArray(node.properties.className)
					? node.properties.className
					: []),
				className,
			],
		},
	};
}

function isTextSpace(node: Child) {
	return node.type === "text" && !node.value.trim();
}

function directoryTarget(
	fromFile: string,
	resolveLink: ResolveLink,
	href: string,
) {
	const target = resolveLink(href);
	const folder = fromFile.slice(0, -"_index.md".length);
	return target &&
		!target.isWiki &&
		!target.anchor &&
		target.file !== fromFile &&
		target.file.startsWith(folder) &&
		target.file.endsWith("/_index.md")
		? target.file
		: undefined;
}

function directoryFold(
	title: Child[],
	contents: Child[],
	{
		target,
		id,
		planned,
	}: {
		target?: DirectoryTarget;
		id?: Element["properties"]["id"];
		planned?: string;
	} = {},
): Element {
	const summary = element("summary", [
		element("span", title, "book-directory-title"),
		...(target?.count
			? [element("span", [text(target.count)], "book-section-count")]
			: []),
		...(planned ? [element("span", [text(" · " + planned)], "sr-only")] : []),
	]);
	if (typeof id === "string") summary.properties.id = id;
	const body = target
		? contents
		: [element("div", contents, "book-directory-content")];
	const fold = element("details", [summary, ...body], "book-directory");
	if (target) fold.properties.dataBookDirectory = target.file;
	if (planned) fold.properties.dataBookPlanned = true;
	return fold;
}

function leadingLink(node: Element): Element | undefined {
	const first = node.children.find((child) => !isTextSpace(child));
	return isTag(first, "a") && typeof first.properties.href === "string"
		? first
		: undefined;
}

function rowLead(node: Element) {
	const first = node.children.find((child) => !isTextSpace(child));
	return node.tagName === "li" && isTag(first, "p") ? first : node;
}

function numberedOutlineEntry(node: Child) {
	if (!isTag(node, "li")) return false;
	const first = rowLead(node).children.find((child) => !isTextSpace(child));
	return (
		isTag(first, "span") &&
		typeof first.properties.id === "string" &&
		/^\d+(?:\.\d+)+$/.test(first.properties.id)
	);
}

/** Build branches from directory links and nested outline lists. Article links stay readable. */
function directoryRows(
	node: Child,
	resolve: ResolveDirectory,
	outlineList = false,
): Child {
	if (isTag(node, "ul", "ol")) {
		const list = outlineList ? withClass(node, "book-entries") : node;
		return {
			...list,
			children: list.children.map((child) =>
				directoryRows(child, resolve, outlineList),
			),
		};
	}
	if (!isTag(node, "li", "p")) return node;
	const lead = rowLead(node);
	const link = leadingLink(lead);
	const href = link?.properties.href;
	const target = typeof href === "string" ? resolve(href) : undefined;
	const afterTitle = lead.children.filter((child) => child !== link);
	const blockStart = afterTitle.findIndex((child) =>
		isTag(child, "ul", "ol", "div", "p", "details", "pre", "blockquote"),
	);
	const annotation =
		blockStart === -1 ? afterTitle : afterTitle.slice(0, blockStart);
	const hasAnnotation = annotation.some((child) => !isTextSpace(child));
	const tail =
		lead === node
			? blockStart === -1
				? []
				: afterTitle.slice(blockStart)
			: node.children.filter((child) => child !== lead);
	const inlineBranch =
		outlineList &&
		!link &&
		hasAnnotation &&
		node.tagName === "li" &&
		tail.some((child) => isTag(child, "ul", "ol"));
	if (!target && !inlineBranch) {
		if (node.tagName !== "li") return node;
		const entry =
			link && hasAnnotation
				? withClass(node, "book-entry-annotated")
				: outlineList && !link
					? withClass(node, "book-entry-static")
					: node;
		return {
			...entry,
			children: entry.children.map((child) =>
				isTag(child, "ul", "ol")
					? directoryRows(child, resolve, outlineList)
					: child,
			),
		};
	}
	const fold = directoryFold(
		link?.children ?? annotation,
		[
			...(link && hasAnnotation
				? [element("p", annotation, "book-directory-caption")]
				: []),
			...tail.map((child) => directoryRows(child, resolve, outlineList)),
		],
		{ target, id: lead.tagName === "p" ? lead.properties.id : undefined },
	);
	if (node.tagName === "p") return fold;
	return { ...node, children: [fold] };
}

function foldDirectorySupplements(
	content: Child[],
	file: string,
	resolveLink: ResolveLink,
) {
	const { lead, sections } = splitAtHeadings(content, "h2");
	if (
		!sections.length ||
		!lead.some(
			(node) =>
				isTag(node, "ul", "ol") &&
				Array.isArray(node.properties.className) &&
				node.properties.className.includes("book-entries"),
		)
	)
		return content;

	const jumps = new Map<string, Element>();
	for (const node of lead) {
		if (!isTag(node, "p") || node.properties.id) continue;
		const link = leadingLink(node);
		const href = link?.properties.href;
		if (
			typeof href !== "string" ||
			!href.startsWith("#") ||
			!node.children.every((child) => child === link || isTextSpace(child))
		)
			continue;
		const target = resolveLink(href);
		if (target?.file === file && target.anchor) jumps.set(target.anchor, node);
	}
	if (!jumps.size) return content;

	const replaced = new Set<Child>();
	const sectionsWithSupplements = sections.flatMap(({ heading, body }) => {
		const id = heading.properties.id;
		const jump = typeof id === "string" ? jumps.get(id) : undefined;
		if (
			!jump ||
			!body.length ||
			noteTextContent(jump).trim() !== noteTextContent(heading).trim()
		)
			return [heading, ...body];
		replaced.add(jump);
		const summary = element("summary", heading.children);
		summary.properties.id = id;
		return [
			element(
				"details",
				[summary, element("div", body, "book-supplement-content")],
				"book-supplement",
			),
		];
	});
	return [
		...lead.filter((node) => !replaced.has(node)),
		...sectionsWithSupplements,
	];
}

export function buildBookDirectory(
	tree: NoteDocument,
	file: string,
	resolveLink: ResolveLink,
): NoteDocument {
	const blocks = tree.children.filter(
		(node): node is Child => node.type !== "doctype" && !isTextSpace(node),
	);
	const title = blocks[0];
	if (isTag(title, "h1")) blocks[0] = withClass(title, "sr-only");
	const inheritedDirectory = (href: string) => {
		const target = directoryTarget(file, resolveLink, href);
		return target ? { file: target } : undefined;
	};
	const content = blocks.flatMap((node) => {
		if (
			isTag(node, "p") &&
			/^返回|^back\b/i.test(noteTextContent(node).trim())
		) {
			const href = leadingLink(node)?.properties.href;
			const target = typeof href === "string" ? resolveLink(href) : null;
			if (
				target?.file.endsWith("/_index.md") &&
				!target.anchor &&
				target.file !== file &&
				file.startsWith(target.file.slice(0, -"_index.md".length))
			)
				return [];
		}
		const outlineList =
			isTag(node, "ul", "ol") &&
			(node.children.some(numberedOutlineEntry) ||
				Boolean(
					firstLink(node, (href) => {
						const target = resolveLink(href);
						return Boolean(target && !target.isWiki && target.file !== file);
					}),
				));
		return [directoryRows(node, inheritedDirectory, outlineList)];
	});
	return {
		...tree,
		children: foldDirectorySupplements(content, file, resolveLink),
	};
}

export function buildBookOutline(
	tree: NoteDocument,
	book: NestedTreeNode,
	resolveLink: ResolveLink,
	grouped: boolean,
	labels: Labels,
	view: { part?: string } = {},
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
	const plate = "/assets/notes/bookplates/" + book.key + ".webp";
	if (platePaths.has("/public" + plate)) {
		const drawing = element("span", [], "book-outline-plate");
		drawing.properties.ariaHidden = true;
		drawing.properties.style =
			'--book-plate: url("' + import.meta.env.BASE_URL + plate.slice(1) + '")';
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
	function isOutlineList(node: Child) {
		return (
			isTag(node, "ul", "ol") &&
			(node.children.some(numberedOutlineEntry) ||
				Boolean(firstLink(node, leadsToNote)))
		);
	}
	const sizes = chapterSizes(book);
	function resolveDirectory(href: string): DirectoryTarget | undefined {
		if (!book.indexFile) return;
		const file = directoryTarget(book.indexFile, resolveLink, href);
		if (!file) return;
		const count = sizes.get(file);
		return { file, count: count ? labels.sectionCount(count) : undefined };
	}
	function directoryList(node: Child, inline = false): Child {
		return directoryRows(node, resolveDirectory, inline || isOutlineList(node));
	}
	function chapterBody(section: Section): Child[] {
		const { lead, sections: chapters } = splitAtHeadings(section.body, "h3");
		const body = lead.map((node) => directoryList(node));
		for (const chapter of chapters) {
			const link = firstLink(chapter.heading, leadsToNote);
			const href = link?.properties.href;
			const target =
				typeof href === "string" ? resolveDirectory(href) : undefined;
			const contents = chapter.body.map((node) => directoryList(node, !link));
			const id = chapter.heading.properties.id;
			if (link && target) {
				const reference = element("div", contents, "book-section-reference");
				reference.properties.hidden = true;
				const fold = directoryFold(
					chapter.heading.children.flatMap((child) =>
						child === link ? link.children : [child],
					),
					contents.length ? [reference] : [],
					{ target, id },
				);
				if (contents.length) fold.properties.dataBookReference = true;
				body.push(fold);
			} else if (!link && contents.length) {
				const hasPublishedSections = chapter.body.some((node) =>
					firstLink(node, published),
				);
				body.push(
					directoryFold(chapter.heading.children, contents, {
						id,
						planned: hasPublishedSections ? undefined : labels.planned,
					}),
				);
			} else {
				body.push(
					element(
						"div",
						[
							link
								? chapter.heading
								: withClass(chapter.heading, "book-entry-static"),
							...contents,
						],
						"book-chapter",
					),
				);
			}
		}
		return body;
	}

	const { lead, sections } = splitAtHeadings(blocks, "h2");
	const parts = sections.filter(
		(s) =>
			s.body.some(isOutlineList) ||
			s.body.some(
				(node) =>
					isTag(node, "h3") && (grouped || firstLink(node, leadsToNote)),
			),
	);
	const labelsByPart = new Map(
		parts.map((part) => [part, noteTextContent(part.heading).trim()]),
	);
	const partSet = new Set(parts);
	const browsing =
		parts.length > 1 &&
		new Set(labelsByPart.values()).size === parts.length &&
		Array.from(labelsByPart.values()).every(Boolean);
	const content = lead
		.filter((node) => !repeatsParts(node, parts))
		.map((node) => directoryList(node));
	if (!parts.length && !lead.some(isOutlineList) && book.children.length)
		content.unshift(directoryRows(childDirectory(book), resolveDirectory));

	if (browsing) {
		const tabs = element(
			"div",
			parts.map((part) => {
				const label = labelsByPart.get(part) ?? "";
				const heading = withClass(part.heading, "sr-only");
				const panel = element("div", [heading, ...chapterBody(part)]);
				panel.properties.dataNoteTab = label;
				return panel;
			}),
		);
		const firstPart =
			parts.find((part) =>
				part.body.some((node) => firstLink(node, published)),
			) ?? parts[0];
		tabs.properties = {
			dataNoteTabs: labels.parts,
			dataNoteTabsDefault: view.part ?? labelsByPart.get(firstPart),
			dataBookPartPicker: labels.part,
		};
		content.push(tabs);
	}
	for (const section of sections) {
		if (!partSet.has(section)) {
			content.push(section.heading, ...section.body);
		} else if (!browsing) {
			content.push(
				element(
					"section",
					[section.heading, ...chapterBody(section)],
					"book-flat-section",
				),
			);
		}
	}
	return {
		...tree,
		children: [element("section", [header, ...content], "book-outline")],
	};
}

export function hiddenOutlineContent(target: globalThis.Element) {
	const reference = target.closest(
		".book-outline .book-section-reference[hidden]",
	);
	if (reference) return reference;
	let fold = target.closest(".book-outline details:not([open])");
	while (fold) {
		if (!fold.firstElementChild?.contains(target)) return fold;
		fold =
			fold.parentElement?.closest(".book-outline details:not([open])") ?? null;
	}
	return null;
}

export function revealOutlineTarget(target: globalThis.Element) {
	if (!target.closest(".book-outline")) return;
	const reference = target.closest<HTMLElement>(".book-section-reference");
	if (reference) reference.hidden = false;
	let fold = target.closest("details");
	while (fold) {
		fold.open = true;
		fold = fold.parentElement?.closest("details") ?? null;
	}
}

function outlineFolds(outline: globalThis.Element) {
	const keys = new Map<HTMLDetailsElement, string>();
	const ordinals = new Map<string, number>();
	return Array.from(outline.querySelectorAll("details"), (fold) => {
		const parent = fold.parentElement?.closest("details");
		const scope = (parent && keys.get(parent)) || "";
		const index = ordinals.get(scope) ?? 0;
		const key = scope + "/" + index;
		ordinals.set(scope, index + 1);
		keys.set(fold, key);
		return { fold, key };
	});
}

export type BookOutlinePosition = {
	part?: string;
	open?: string[];
	references?: boolean[];
	href?: string | null;
};

export function outlinePosition(
	reader: HTMLElement | null,
): BookOutlinePosition | undefined {
	const outline = reader?.querySelector(".book-outline");
	if (!outline) return;
	const focused = document.activeElement;
	return {
		part: outline.querySelector<HTMLElement>(".book-part-panel:not([hidden])")
			?.dataset.noteTabPanel,
		open: outlineFolds(outline)
			.filter(({ fold }) => fold.open)
			.map(({ key }) => key),
		references: Array.from(
			outline.querySelectorAll<HTMLElement>(".book-section-reference"),
			(slot) => !slot.hidden,
		),
		href:
			focused instanceof HTMLAnchorElement && outline.contains(focused)
				? focused.getAttribute("href")
				: null,
	};
}

export function restoreOutlinePosition(
	reader: HTMLElement,
	position: BookOutlinePosition | undefined,
) {
	if (!position) return;
	const outline = reader.querySelector(".book-outline");
	if (!outline) return;
	const opened = new Set(position.open);
	for (const { fold, key } of outlineFolds(outline))
		fold.open = opened.has(key);
	outline
		.querySelectorAll<HTMLElement>(".book-section-reference")
		.forEach((slot, index) => {
			const visible = position.references?.[index];
			if (visible !== undefined) slot.hidden = !visible;
		});
	if (position.href) {
		Array.from(outline.querySelectorAll("a"))
			.find(
				(link) =>
					link.getAttribute("href") === position.href &&
					link.getClientRects().length,
			)
			?.focus({ preventScroll: true });
	}
}
