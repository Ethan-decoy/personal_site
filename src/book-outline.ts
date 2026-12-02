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

export const bookOutlineLabels = {
	zh: {
		parts: "全书分篇",
		part: "分篇",
		planned: "编排中",
		sections: "小节",
		back: "返回本篇",
		sectionCount: (count: number) => count + " 节",
	},
	en: {
		parts: "Book parts",
		part: "Part",
		planned: "Planned",
		sections: "Sections",
		back: "Back to part",
		sectionCount: (count: number) =>
			count + (count === 1 ? " section" : " sections"),
	},
};

type Labels = (typeof bookOutlineLabels)["zh"];

type OutlineChapter = {
	documentTree: NoteDocument;
	title: string;
	part: string;
	resolveHref: ResolveLink;
};

type OutlineView = {
	part?: string;
	chapter?: OutlineChapter;
};

function mapElements(node: Child, map: (node: Element) => Element): Child {
	if (node.type !== "element") return node;
	return map({
		...node,
		children: node.children.map((child) => mapElements(child, map)),
	});
}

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

function bookLink(file: string, anchor?: string | null) {
	const path = file
		.replace(/^\.\//, "/")
		.split("/")
		.map(encodeURIComponent)
		.join("/");
	return anchor ? path + "#" + encodeURIComponent(anchor) : path;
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

function inBookChapter(
	chapter: OutlineChapter,
	bookFile: string,
	labels: Labels,
): Element {
	const back = element("a", [text(labels.back)]);
	back.properties = {
		...back.properties,
		href: bookLink(bookFile),
		dataBookReturn: true,
	};
	const content: Child[] = [back];
	let title = false;
	let sections = false;
	for (const original of chapter.documentTree.children) {
		if (original.type === "doctype") continue;
		let node = mapElements(original, (child) => {
			const href = child.properties.href;
			const target =
				child.tagName === "a" && typeof href === "string"
					? chapter.resolveHref(href)
					: null;
			return target
				? {
						...child,
						properties: {
							...child.properties,
							href: bookLink(target.file, target.anchor),
						},
					}
				: child;
		});
		if (!title && isTag(node, "h1")) {
			node = withClass({ ...node, tagName: "h2" }, "book-chapter-heading");
			title = true;
		}
		if (
			isTag(node, "ol", "ul") &&
			firstLink(original, (href) => {
				const target = chapter.resolveHref(href);
				return Boolean(target && !target.isWiki && !href.startsWith("#"));
			})
		) {
			if (!sections) {
				content.push(
					element("h3", [text(labels.sections)], "book-sections-heading"),
				);
				sections = true;
			}
			node = withClass(node, "book-section-entries");
		}
		content.push(node);
	}
	if (!title)
		content.splice(
			1,
			0,
			element("h2", [text(chapter.title)], "book-chapter-heading"),
		);
	return element("div", content, "book-chapter-overview");
}

export function buildBookOutline(
	tree: NoteDocument,
	book: NestedTreeNode,
	resolveLink: ResolveLink,
	grouped: boolean,
	labels: Labels,
	view: OutlineView = {},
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
	function isReadingList(node: Child) {
		return isTag(node, "ul", "ol") && Boolean(firstLink(node, leadsToNote));
	}
	const sizes = chapterSizes(book);
	function chapterLink(node: Element): Element {
		const href = node.properties.href;
		if (node.tagName !== "a" || typeof href !== "string") return node;
		const file = noteDestination(href);
		const count = file ? sizes.get(file) : undefined;
		if (count === undefined) return node;
		return {
			...node,
			properties: { ...node.properties, dataBookChapter: true },
			children: count
				? [
						...node.children,
						element(
							"span",
							[text(labels.sectionCount(count))],
							"book-section-count",
						),
					]
				: node.children,
		};
	}
	function directoryList(node: Child, linkChapters = false): Child {
		if (!isTag(node, "ul", "ol") || !isReadingList(node)) return node;
		const list = withClass(node, "book-entries");
		return linkChapters ? mapElements(list, chapterLink) : list;
	}
	function chapterBody(section: Section, browsing: boolean): Child[] {
		const { lead, sections: chapters } = splitAtHeadings(section.body, "h3");
		const body = lead.map((node) => directoryList(node, browsing));
		let planned: Element | undefined;
		for (const chapter of chapters) {
			const contents = chapter.body.map((node) => directoryList(node));
			const link = firstLink(chapter.heading, leadsToNote);
			const file =
				typeof link?.properties.href === "string"
					? noteDestination(link.properties.href)
					: undefined;
			if (browsing && file && sizes.has(file)) {
				const reference = element("div", contents, "book-section-reference");
				reference.properties.hidden = true;
				body.push(
					element(
						"div",
						[
							mapElements(chapter.heading, chapterLink),
							...(contents.length ? [reference] : []),
						],
						"book-chapter",
					),
				);
				planned = undefined;
			} else if (
				link ||
				chapter.body.some((node) => firstLink(node, published))
			) {
				body.push(
					element("div", [chapter.heading, ...contents], "book-chapter"),
				);
				planned = undefined;
			} else {
				if (!planned) {
					planned = element(
						"div",
						[element("p", [text(labels.planned)], "book-plan-label")],
						"book-planned-list",
					);
					body.push(planned);
				}
				planned.children.push(
					contents.length
						? element(
								"details",
								[element("summary", [chapter.heading]), ...contents],
								"book-planned",
							)
						: element("div", [chapter.heading], "book-planned"),
				);
			}
		}
		return body;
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
	if (!parts.length && !lead.some(isReadingList) && book.children.length)
		content.unshift(childDirectory(book));

	if (browsing) {
		const tabs = element(
			"div",
			parts.map((part) => {
				const label = labelsByPart.get(part) ?? "";
				const heading = withClass(part.heading, "sr-only");
				const chapter = view.chapter?.part === label ? view.chapter : undefined;
				const panel = element("div", [
					heading,
					...(chapter && book.indexFile
						? [inBookChapter(chapter, book.indexFile, labels)]
						: chapterBody(part, true)),
				]);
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
					[section.heading, ...chapterBody(section, false)],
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
	return target.closest(
		".book-outline :is(details:not([open]), .book-section-reference[hidden])",
	);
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

export type BookOutlinePosition = {
	part?: string;
	focusPart?: boolean;
	open?: boolean[];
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
		open: Array.from(outline.querySelectorAll("details"), (fold) => fold.open),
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
	outline.querySelectorAll("details").forEach((fold, index) => {
		const open = position.open?.[index];
		if (open !== undefined) fold.open = open;
	});
	outline
		.querySelectorAll<HTMLElement>(".book-section-reference")
		.forEach((slot, index) => {
			const visible = position.references?.[index];
			if (visible !== undefined) slot.hidden = !visible;
		});
	if (position.focusPart) {
		const tab = outline.querySelector<HTMLElement>(
			'.book-part-list [aria-selected="true"]',
		);
		const picker = outline.querySelector<HTMLElement>(
			".book-part-select select",
		);
		(tab?.getClientRects().length ? tab : picker)?.focus({
			preventScroll: true,
		});
	} else if (position.href) {
		Array.from(outline.querySelectorAll("a"))
			.find(
				(link) =>
					link.getAttribute("href") === position.href &&
					link.getClientRects().length,
			)
			?.focus({ preventScroll: true });
	}
}
