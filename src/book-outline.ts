import { markBookOutlineTarget } from "./book-outline-feedback";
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
		parts: "章目",
		part: "章目",
		entries: "篇目",
		planned: "编排中",
		extension: "延伸阅读",
		guide: "导读",
		loadFailed: "目录加载失败",
		retry: "重试",
	},
	en: {
		parts: "Contents",
		part: "Part",
		entries: "Entries",
		planned: "Planned",
		extension: "Further reading",
		guide: "Overview",
		loadFailed: "Couldn’t load this section",
		retry: "Retry",
	},
};

type Labels = (typeof bookOutlineLabels)["zh"];

function partPanel(label: string, content: Child[]): Element {
	const panel = element("div", content);
	panel.properties.dataNoteTab = label;
	return panel;
}

type ResolveDirectory = (href: string) => string | undefined;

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

function hasClass(node: Child, name: string): boolean {
	return node.type === "element" &&
		Array.isArray(node.properties.className) &&
		node.properties.className.includes(name);
}

function outlineTitle(children: Child[], ordinal?: number): Child[] {
	const index = children.findIndex((child) => !isTextSpace(child));
	const first = children[index];
	if (!first) return children;

	let number: Element;
	let title: Child[];
	const prefix = first.type === "text" && /^(\d+(?:\.\d+)+)\s+/.exec(first.value);
	if (isTag(first, "span") && /^\d+(?:\.\d+)+$/.test(noteTextContent(first))) {
		number = withClass(first, "book-title-number");
		title = children.slice(index + 1);
	} else if (first.type === "text" && prefix) {
		number = element("span", [text(prefix[1])], "book-title-number");
		title = [text(first.value.slice(prefix[0].length)), ...children.slice(index + 1)];
	} else if (ordinal !== undefined) {
		number = element("span", [text(String(ordinal) + ".")], "book-title-number");
		title = children;
	} else {
		return children;
	}
	return [element("span", [
		number,
		text(" "),
		element("span", title, "book-title-text"),
	], "book-title-columns")];
}

function directoryTarget(
	fromFile: string,
	resolveLink: ResolveLink,
	href: string,
) {
	const target = resolveLink(href);
	const folder = fromFile.slice(0, -"_index.md".length);
	return target &&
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
		ordinal,
	}: {
		target?: string;
		id?: Element["properties"]["id"];
		planned?: string;
		ordinal?: number;
	} = {},
): Element {
	const summary = element("summary", [
		element("span", outlineTitle(title, ordinal), "book-directory-title"),
		...(planned ? [element("span", [text(" · " + planned)], "sr-only")] : []),
	]);
	if (typeof id === "string") summary.properties.id = id;
	const body = target ? contents : [element("div", contents, "book-directory-content")];
	const fold = element("details", [summary, ...body], "book-directory");
	if (target) fold.properties.dataBookDirectory = target;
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
	return isTag(first, "span") && typeof first.properties.id === "string" &&
		/^\d+(?:\.\d+)+$/.test(first.properties.id);
}

/** Build directory branches and keep linked articles separate from their further reading. */
function directoryRows(
	node: Child,
	resolve: ResolveDirectory,
	extensionLabel: string,
	outlineList = false,
	ordinal?: number,
): Child {
	if (isTag(node, "ul", "ol")) {
		const list = outlineList ? withClass(node, "book-entries") : node;
		const numbered = outlineList && node.tagName === "ol";
		const step = node.properties.reversed ? -1 : 1;
		let next = Number(node.properties.start ?? (
			step === 1 ? 1 : node.children.filter((child) => isTag(child, "li")).length
		));
		return {
			...list,
			children: list.children.map((child) => {
				if (!numbered || !isTag(child, "li"))
					return directoryRows(child, resolve, extensionLabel, outlineList);
				const number = Number(child.properties.value ?? next);
				next = number + step;
				return directoryRows(child, resolve, extensionLabel, outlineList, number);
			}),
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
	const annotation = blockStart === -1 ? afterTitle : afterTitle.slice(0, blockStart);
	const hasAnnotation = annotation.some((child) => !isTextSpace(child));
	const tail = lead === node
		? blockStart === -1 ? [] : afterTitle.slice(blockStart)
		: node.children.filter((child) => child !== lead);
	const nestedOutline = outlineList &&
		node.tagName === "li" && tail.some((child) => isTag(child, "ul", "ol"));
	const inlineBranch = nestedOutline && !link && hasAnnotation;
	const nestedRows = (rows: Child[]) =>
		rows.map((child) => directoryRows(child, resolve, extensionLabel, outlineList));
	const articleLink = link && outlineList
		? { ...link, children: outlineTitle(link.children, ordinal) }
		: link;
	if (!target && nestedOutline && articleLink) {
		const label = [articleLink, ...annotation];
		const line = lead === node
			? element("div", label, "book-entry-lead")
			: withClass({ ...lead, children: label }, "book-entry-lead");
		const summary = element("summary", []);
		summary.properties.ariaLabel = `${extensionLabel} · ${noteTextContent(articleLink).trim()}`;
		const extension = withClass(
			element("details", [
				summary,
				element("div", nestedRows(tail), "book-directory-content"),
			], "book-directory"),
			"book-entry-extension",
		);
		return { ...withClass(node, "book-entry-with-extension"), children: [line, extension] };
	}
	if (!target && !inlineBranch) {
		if (node.tagName !== "li") return node;
		const entry = link && hasAnnotation
			? withClass(node, "book-entry-annotated")
			: outlineList && !link
				? withClass(node, "book-entry-static")
				: node;
		const renderChild = (child: Child) =>
			child === link && articleLink
				? articleLink
				: isTag(child, "ul", "ol")
					? directoryRows(child, resolve, extensionLabel, outlineList)
					: child;
		const children = outlineList && !link && lead === node
			? [...outlineTitle(annotation, ordinal), ...tail.map(renderChild)]
			: entry.children.map((child) =>
				child === lead
					? { ...lead, children: outlineList && !link
						? outlineTitle(lead.children, ordinal)
						: lead.children.map(renderChild) }
					: renderChild(child),
			);
		return {
			...entry,
			children,
		};
	}
	const fold = directoryFold(link?.children ?? annotation, [
		...(link && hasAnnotation
			? [element("p", annotation, "book-directory-caption")]
			: []),
		...nestedRows(tail),
	], { target, id: lead.tagName === "p" ? lead.properties.id : undefined, ordinal });
	if (node.tagName === "p") return fold;
	return { ...node, children: [fold] };
}

function foldDirectorySupplements(content: Child[], file: string, resolveLink: ResolveLink) {
	const { lead, sections } = splitAtHeadings(content, "h2");
	if (!sections.length || !lead.some((node) =>
		isTag(node, "ul", "ol") && Array.isArray(node.properties.className) &&
		node.properties.className.includes("book-entries"),
	)) return content;

	const jumps = new Map<string, Element>();
	for (const node of lead) {
		if (!isTag(node, "p") || node.properties.id) continue;
		const link = leadingLink(node);
		const href = link?.properties.href;
		if (typeof href !== "string" || !href.startsWith("#") ||
			!node.children.every((child) => child === link || isTextSpace(child))) continue;
		const target = resolveLink(href);
		if (target?.file === file && target.anchor) jumps.set(target.anchor, node);
	}
	if (!jumps.size) return content;

	const replaced = new Set<Child>();
	const sectionsWithSupplements = sections.flatMap(({ heading, body }) => {
		const id = heading.properties.id;
		const jump = typeof id === "string" ? jumps.get(id) : undefined;
		if (!jump || !body.length || noteTextContent(jump).trim() !== noteTextContent(heading).trim())
			return [heading, ...body];
		replaced.add(jump);
		const summary = element("summary", heading.children);
		summary.properties.id = id;
		return [element("details", [
			summary,
			element("div", body, "book-supplement-content"),
		], "book-supplement")];
	});
	return [...lead.filter((node) => !replaced.has(node)), ...sectionsWithSupplements];
}

export function buildBookDirectory(
	tree: NoteDocument,
	file: string,
	resolveLink: ResolveLink,
	extensionLabel = bookOutlineLabels.zh.extension,
	presentation?: { guide: string; sectionGroup?: string },
): NoteDocument {
	const blocks = tree.children.filter(
		(node): node is Child => node.type !== "doctype" && !isTextSpace(node),
	);
	const title = blocks[0];
	if (isTag(title, "h1")) blocks[0] = withClass(title, "sr-only");
	const inheritedDirectory = (href: string) =>
		directoryTarget(file, resolveLink, href);
	const content = blocks.flatMap((node) => {
		if (isTag(node, "p") && /^返回|^back\b/i.test(noteTextContent(node).trim())) {
			const href = leadingLink(node)?.properties.href;
			const target = typeof href === "string" ? resolveLink(href) : null;
			if (
				target?.file.endsWith("/_index.md") &&
				!target.anchor &&
				target.file !== file &&
				file.startsWith(target.file.slice(0, -"_index.md".length))
			) return [];
		}
		const outlineList = isTag(node, "ul", "ol") &&
			(node.children.some(numberedOutlineEntry) || Boolean(firstLink(node, (href) => {
				const target = resolveLink(href);
				return Boolean(target && target.file !== file);
			})));
		return [directoryRows(node, inheritedDirectory, extensionLabel, outlineList)];
	});
	const directory = foldDirectorySupplements(content, file, resolveLink);
	if (!presentation) return { ...tree, children: directory };

	const entries = directory.filter((node) =>
		isTag(node, "ol", "ul") && hasClass(node, "book-entries") &&
		node.children.some((item) =>
			isTag(item, "li") && (
				leadingLink(rowLead(item)) ||
				item.children.some((child) => hasClass(child, "book-directory"))
			),
		),
	);
	if (!entries.length) return { ...tree, children: directory };

	const catalog = presentation.sectionGroup
		? chapterSectionBrowser(entries, presentation.sectionGroup)
		: entries;
	const preceding = entries.length === 1 ? directory[directory.indexOf(entries[0]) - 1] : undefined;
	const catalogHeading = isTag(preceding, "h2") ? preceding : undefined;
	const notes = directory.filter((node) =>
		!isTag(node, "h1") && node !== catalogHeading && !entries.includes(node),
	);
	return {
		...tree,
		children: [
			...directory.filter((node) => isTag(node, "h1")),
			...(catalogHeading ? [withClass(catalogHeading, "sr-only")] : []),
			...catalog,
			...(notes.length ? [element("details", [
				element("summary", [text(presentation.guide)]),
				element("div", notes, "book-supplement-content"),
			], "book-supplement")] : []),
		],
	};
}

/** Name only the selectable rows of this chapter, leaving nested disclosures independent. */
function chapterSectionBrowser(body: Child[], name: string): Child[] {
	let choices = 0;
	function choice(node: Child): Child {
		if (!isTag(node, "details") || !hasClass(node, "book-directory")) return node;
		const section = withClass(node, "book-section-choice");
		section.properties.name = name;
		choices++;
		return section;
	}

	const blocks = body.map((block) => {
		if (isTag(block, "ol", "ul") && hasClass(block, "book-entries")) {
			const list = withClass(block, "book-section-entries");
			list.properties.role = "list";
			let rows = 0;
			list.children = block.children.map((item) => {
				if (!isTag(item, "li")) return item;
				rows++;
				return {
					...item,
					properties: { ...item.properties, role: "listitem" },
					children: item.children.map(choice),
				};
			});
			return { node: list, rows, entry: rows > 0 };
		}
		return {
			node: choice(block),
			rows: 1,
			entry: hasClass(block, "book-directory") || hasClass(block, "book-chapter"),
		};
	});
	if (!choices) return body;
	const first = blocks.findIndex(({ entry }) => entry);
	let last = blocks.length;
	while (last > first && !blocks[last - 1].entry) last--;
	const entries = blocks.slice(first, last);
	const browser = element("div", entries.map(({ node }) => node), "book-section-browser");
	browser.properties.style = `--book-section-rows: ${entries.reduce((rows, entry) => rows + entry.rows, 0)}`;
	const lead = body.slice(0, first);
	const supplements = lead.filter((node) => isTag(node, "details"));
	return [
		...lead.filter((node) => !isTag(node, "details")),
		browser,
		...supplements.map((node) => hasClass(node, "book-supplement") ? node : withClass(node, "book-supplement")),
		...body.slice(last),
	];
}

/** Promote a list of direct chapter indexes into the same panels as headings in a single manuscript. */
function linkedPartPanels(list: Child, directFiles: Set<string>, group: string) {
	if (!isTag(list, "ol", "ul")) return;
	const panels: Element[] = [];
	const seen = new Set<string>();
	const items = list.children.filter((item) => !isTextSpace(item));
	for (const item of items) {
		if (!isTag(item, "li")) return;
		const [fold, ...rest] = item.children.filter((child) => !isTextSpace(child));
		if (rest.length || !isTag(fold, "details") || fold.children.length !== 1) return;
		const file = fold.properties.dataBookDirectory;
		const summary = fold.children[0];
		if (typeof file !== "string" || !directFiles.has(file) || !isTag(summary, "summary")) return;
		const label = noteTextContent(summary).trim().replace(/^(\d+)\.\s+/, "$1 ");
		if (!label || seen.has(label)) return;
		seen.add(label);
		const heading = withClass(
			{ ...summary, tagName: "h2" },
			items.length === 1 ? "book-part-title" : "sr-only",
		);
		const directory = element("div", []);
		directory.properties.dataBookPartDirectory = file;
		directory.properties.dataBookSectionGroup = `${group}-${panels.length}`;
		panels.push(partPanel(label, [heading, directory]));
	}
	return panels.length ? panels : undefined;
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
	const hasContent = blocks.length > 0 || book.children.length > 0;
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
		drawing.properties.dataBookPlate = book.key;
		drawing.properties.style =
			'--book-plate: url("' + import.meta.env.BASE_URL + plate.slice(1) + '")';
		header.children.push(drawing);
	}
	if (!hasContent) {
		return { ...tree, children: [element("section", [header], "book-outline")] };
	}

	function noteDestination(href: string) {
		if (href.startsWith("#")) return;
		const target = resolveLink(href);
		if (target && target.file !== book.indexFile)
			return target.file;
	}
	const leadsToNote = (href: string) => Boolean(noteDestination(href));
	const published = (href: string) => {
		const file = noteDestination(href);
		return Boolean(file && !file.includes("/_drafts/"));
	};
	function isOutlineList(node: Child) {
		return isTag(node, "ul", "ol") &&
			(node.children.some(numberedOutlineEntry) || Boolean(firstLink(node, leadsToNote)));
	}
	function resolveDirectory(href: string) {
		return book.indexFile
			? directoryTarget(book.indexFile, resolveLink, href)
			: undefined;
	}
	function directoryList(node: Child, inline = false): Child {
		return directoryRows(node, resolveDirectory, labels.extension, inline || isOutlineList(node));
	}
	function chapterBody(section: Section): Child[] {
		const { lead, sections: chapters } = splitAtHeadings(section.body, "h3");
		const body = lead.map((node) => directoryList(node));
		for (const chapter of chapters) {
			const link = firstLink(chapter.heading, leadsToNote);
			const href = link?.properties.href;
			const target = typeof href === "string" ? resolveDirectory(href) : undefined;
			const contents = chapter.body.map((node) => directoryList(node, !link));
			const id = chapter.heading.properties.id;
			if (link && target) {
				const reference = element("div", contents, "book-section-reference");
				reference.properties.hidden = true;
				const fold = directoryFold(
					chapter.heading.children.flatMap((child) => child === link ? link.children : [child]),
					contents.length ? [reference] : [],
					{ target, id },
				);
				if (contents.length) fold.properties.dataBookReference = true;
				body.push(fold);
			} else if (!link && contents.length) {
				const hasPublishedSections = chapter.body.some((node) => firstLink(node, published));
				body.push(directoryFold(chapter.heading.children, contents, {
					id,
					planned: hasPublishedSections ? undefined : labels.planned,
				}));
			} else {
				body.push(
					element("div", [
						link ? chapter.heading : withClass(chapter.heading, "book-entry-static"),
						...contents,
					], "book-chapter"),
				);
			}
		}
		return body;
	}

	const { lead, sections } = splitAtHeadings(blocks, "h2");
	// Introductory articles are reader links. Only parts with chapters get tabs.
	const introductions: Element[] = [];
	while (grouped && sections.length) {
		const { heading, body } = sections[0];
		const [link] = heading.children;
		if (body.length || !isTag(link, "a") || typeof link.properties.href !== "string") break;
		const file = noteDestination(link.properties.href);
		if (!book.children.some((child) => "file" in child && child.file === file)) break;
		introductions.push({
			...link,
			properties: { ...link.properties, id: heading.properties.id },
		});
		sections.shift();
	}
	const links = introductions.length ? element("div", introductions, "book-part-links") : undefined;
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
	const sectionGroup = `book-sections-${book.key}`;
	const singlePartBody = !links && parts.length === 1
		? chapterSectionBrowser(chapterBody(parts[0]), `${sectionGroup}-0`)
		: undefined;
	const browsing =
		(parts.length > 1 || (links && parts.length === 1) ||
			singlePartBody?.some((node) => hasClass(node, "book-section-browser"))) &&
		new Set(labelsByPart.values()).size === parts.length &&
		Array.from(labelsByPart.values()).every(Boolean);
	const content = lead
		.filter((node) => !repeatsParts(node, parts))
		.map((node) => directoryList(node));
	if (links && !browsing) content.push(links);
	if (!parts.length && !links && !lead.some(isOutlineList) && book.children.length)
		content.unshift(directoryRows(childDirectory(book), resolveDirectory, labels.extension));

	let panels: Element[] | undefined;
	let defaultPart: string | undefined;
	let catalogIndex = content.length;
	let replacedBlocks = 0;

	if (!parts.length) {
		const directFiles = new Set(
			book.children.flatMap((child) =>
				"children" in child && child.indexFile ? [child.indexFile] : [],
			),
		);
		for (const [index, node] of content.entries()) {
			const linkedPanels = linkedPartPanels(node, directFiles, sectionGroup);
			if (!linkedPanels) continue;
			panels = linkedPanels;
			catalogIndex = index;
			replacedBlocks = 1;
			break;
		}
	}

	if (browsing) {
		panels = parts.map((part, index) => {
			const heading = withClass(
				part.heading,
				singlePartBody ? "book-part-title" : "sr-only",
			);
			const body = singlePartBody ?? chapterSectionBrowser(chapterBody(part), `${sectionGroup}-${index}`);
			return partPanel(labelsByPart.get(part) ?? "", [heading, ...body]);
		});
		if (links) panels.unshift(links);
		const firstPart =
			parts.find((part) =>
				part.body.some((node) => firstLink(node, published)),
			) ?? parts[0];
		defaultPart = labelsByPart.get(firstPart);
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
	const layout = panels ? "chapters" : "list";
	const catalog = element("div", panels ?? [partPanel(labels.entries, content)]);
	catalog.properties = {
		dataNoteTabs: layout === "chapters" ? labels.parts : labels.entries,
		dataNoteTabsDefault: view.part ?? defaultPart,
		dataBookPartPicker: labels.part,
		dataBookPartLayout: layout,
	};
	const body = layout === "chapters"
		? [
			...content.slice(0, catalogIndex),
			catalog,
			...content.slice(catalogIndex + replacedBlocks),
		]
		: [catalog];
	return {
		...tree,
		children: [element("section", [header, ...body], "book-outline")],
	};
}

export function hiddenOutlineContent(target: globalThis.Element) {
	const reference = target.closest(".book-outline .book-section-reference[hidden]");
	if (reference) return reference;
	let fold = target.closest(".book-outline details:not([open])");
	while (fold) {
		if (!fold.firstElementChild?.contains(target)) return fold;
		fold = fold.parentElement?.closest(".book-outline details:not([open])") ?? null;
	}
	return null;
}

function setOutlineFoldOpenImmediately(fold: HTMLDetailsElement, open: boolean) {
	fold.setAttribute("data-note-revealing", "");
	fold.open = open;
	requestAnimationFrame(() => fold.removeAttribute("data-note-revealing"));
}

export function revealOutlineTarget(target: globalThis.Element) {
	const outline = target.closest(".book-outline");
	if (!outline) return;
	const reference = target.closest<HTMLElement>(".book-section-reference");
	if (reference) reference.hidden = false;
	let fold = target.closest("details");
	while (fold) {
		setOutlineFoldOpenImmediately(fold, true);
		fold = fold.parentElement?.closest("details") ?? null;
	}
	markBookOutlineTarget(outline, target);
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
		open: outlineFolds(outline).filter(({ fold }) => fold.open).map(({ key }) => key),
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
	for (const { fold, key } of outlineFolds(outline)) {
		const open = opened.has(key);
		if (fold.open !== open) setOutlineFoldOpenImmediately(fold, open);
	}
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
