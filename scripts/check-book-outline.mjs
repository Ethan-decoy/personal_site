import assert from "node:assert/strict";
import { dirname } from "node:path/posix";

function elements(node, tag) {
	return [
		...(node.type === "element" && node.tagName === tag ? [node] : []),
		...(node.children ?? []).flatMap((child) => elements(child, tag)),
	];
}

function indexLinkErrors(note, resolveNoteHref) {
	const errors = [];
	const source = `src/notes/${note.file.slice(2)}`;
	for (const { properties: { href } } of elements(note.documentTree, "a")) {
		if (typeof href !== "string") continue;
		const [path] = href.split(/[?#]/, 1);
		if (!path || /^(?:[a-z][a-z\d+.-]*:|[/\\])/i.test(path)) continue;
		const isDirectory = /[/\\]$/.test(path);
		if (!isDirectory && !/\.md$/i.test(path)) continue;

		const target = resolveNoteHref(href, note.file);
		if (isDirectory && !target?.file.endsWith("/_index.md")) {
			const detail = target ? `resolved to ${target.file}` : "directory index not found";
			errors.push(`${source}: directory link "${href}" must resolve to _index.md (${detail})`);
		} else if (!target) {
			errors.push(`${source}: unresolved Markdown link "${href}"`);
		}
	}
	return errors;
}

// Only the first directory list is the chapter itinerary. Later lists can be
// recommendations, and nested lists belong to further reading.
function listedSections(blocks, source, directory, resolve) {
	for (const block of blocks) {
		if (block.tagName !== "ul" && block.tagName !== "ol") continue;
		const files = [];
		for (const item of block.children) {
			if (item.tagName !== "li") continue;
			const first = item.children.find((node) => node.type !== "text" || node.value.trim());
			const link = first?.tagName === "p" ? first.children[0] : first;
			if (link?.tagName !== "a") continue;
			const target = resolve(link.properties.href, source);
			if (!target || target.anchor || target.file.endsWith("/_index.md")) continue;
			if (dirname(target.file) === directory) files.push(target.file);
		}
		if (files.length) return files;
	}
	return [];
}

function checkOrder(file, actual, expected) {
	const difference = expected.findIndex((target, i) => target !== actual[i]);
	if (difference < 0 && actual.length === expected.length) return;
	const at = difference < 0 ? expected.length : difference;
	throw new Error([
		`src/notes/${file.slice(2)}: reading order differs at section ${at + 1}.`,
		`Expected ${expected[at] ?? "end of list"}, found ${actual[at] ?? "end of list"}.`,
		"Check the chapter list, outline and article order (docs/notes-integration.md).",
	].join(" "));
}

async function checkChapterLists(book, outline, notes) {
	if (!outline.sidebarGroups) return;
	const order = notes.bookReadingOrder(book).map(({ file }) => file);
	const blocks = outline.documentTree.children;
	for (const [index, block] of blocks.entries()) {
		if (block.tagName !== "h3") continue;
		const href = elements(block, "a")[0]?.properties.href;
		const file = href && notes.resolveNoteHref(href, outline.file)?.file;
		if (!file?.endsWith("/_index.md")) continue;
		const directory = dirname(file);
		const expected = order.filter((path) => dirname(path) === directory);
		let end = index + 1;
		while (end < blocks.length && !["h2", "h3"].includes(blocks[end].tagName)) end++;
		const repeated = listedSections(
			blocks.slice(index + 1, end), outline.file, directory, notes.resolveNoteHref,
		);
		const chapter = await notes.loadNote(file);
		const entries = listedSections(chapter.documentTree.children, file, directory, notes.resolveNoteHref);
		if (entries.length || repeated.length) checkOrder(file, entries, expected);
		if (repeated.length) checkOrder(outline.file, repeated, expected);
	}
}

export async function checkBookOutlines(vite, notes) {
	const [{ buildBookDirectory, buildBookOutline, bookOutlineLabels }, { prepareNoteDocument }] =
		await Promise.all([
			vite.ssrLoadModule("/src/book-outline.ts"),
			vite.ssrLoadModule("/scripts/notes-highlighting.ts"),
		]);
	const labels = bookOutlineLabels.zh;
	const indexFiles = Object.keys(notes.notesIndex.notesByFile).filter((file) =>
		file.endsWith("/_index.md"),
	);
	const indexIssues = [];
	for (const file of indexFiles) {
		const note = await notes.loadNote(file);
		assert(note, `Could not load public index ${file}`);
		indexIssues.push(...indexLinkErrors(note, notes.resolveNoteHref));
	}
	if (indexIssues.length) throw new Error(indexIssues.join("\n"));
	console.log("PASS relative note and chapter links resolve in public indexes");

	const linkExample = {
		file: "./example/_index.md",
		documentTree: prepareNoteDocument([
			"- [章目录](chapter/)",
			"- [章索引](chapter/_index.md)",
			"- [正文锚点](chapter/section.md#example)",
			"- [本页](#overview)",
			"- [站外资料](https://example.org/)",
			"- [站点资源](/assets/guide.md)",
			"- [缺少章索引](missing/)",
			"- [目录路径落到正文](leaf/)",
			"- [缺少正文](chapter/missing.md)",
		].join("\n")),
	};
	const linkDestinations = new Map([
		["chapter/", "./example/chapter/_index.md"],
		["chapter/_index.md", "./example/chapter/_index.md"],
		["chapter/section.md#example", "./example/chapter/section.md"],
		["leaf/", "./example/leaf.md"],
	]);
	assert.deepEqual(indexLinkErrors(linkExample, (href) => {
		const file = linkDestinations.get(href);
		return file ? { file } : null;
	}), [
		'src/notes/example/_index.md: directory link "missing/" must resolve to _index.md (directory index not found)',
		'src/notes/example/_index.md: directory link "leaf/" must resolve to _index.md (resolved to ./example/leaf.md)',
		'src/notes/example/_index.md: unresolved Markdown link "chapter/missing.md"',
	]);

	for (const book of notes.getSidebarTree().filter((book) => book.indexFile)) {
		const note = await notes.loadNote(book.indexFile);
		await checkChapterLists(book, note, notes);
		const outline = buildBookOutline(
			note.documentTree,
			book,
			(href) => notes.resolveNoteHref(href, note.file),
			Boolean(note.sidebarGroups),
			labels,
		);
		assert.equal(elements(outline, "header").length, 1, note.file);
		assert.equal(
			elements(outline, "header")[0].children[0].children[0].tagName,
			"h1",
			note.file,
		);
		const layouts = elements(outline, "div").filter((node) => node.properties.dataBookPartLayout);
		const source = note.documentTree.children.filter((node) =>
			node.type !== "doctype" && (node.type !== "text" || node.value.trim()),
		);
		const titleOffset = source[0]?.tagName === "h1" ? 1 : 0;
		const hasContent = book.children.length > 0 || source.length > titleOffset;
		assert.equal(layouts.length, hasContent ? 1 : 0, note.file);
		if (hasContent) {
			assert(["chapters", "list"].includes(layouts[0].properties.dataBookPartLayout), note.file);
		} else {
			assert.deepEqual(outline.children[0].children.map((node) => node.tagName), ["header"], note.file);
		}
		const hrefs = elements(outline, "a").map((a) => a.properties.href);
		const folders = new Set(
			[
				...elements(outline, "details").map((node) => node.properties.dataBookDirectory),
				...elements(outline, "div").map((node) => node.properties.dataBookPartDirectory),
			],
		);
		for (const original of elements(note.documentTree, "a")) {
			const href = original.properties.href;
			if (!href.startsWith("#"))
				assert(
					hrefs.includes(href) || folders.has(notes.resolveNoteHref(href, note.file)?.file),
					`${note.file} lost ${href}`,
				);
		}
	}

	const itinerary = prepareNoteDocument([
		"- [A](a.md)",
		"  - [Extra](extra.md)",
		"- Planned",
		"- [B](b.md)",
		"",
		"## Recommended",
		"- [B](b.md)",
	].join("\n"));
	const sections = listedSections(itinerary.children, "./test/_index.md", "./test", (href) => ({
		file: `./test/${href}`,
	}));
	assert.deepEqual(sections, ["./test/a.md", "./test/b.md"]);
	for (const wrong of [[...sections].reverse(), sections.slice(1), [...sections, sections[1]]])
		assert.throws(() => checkOrder("./test/_index.md", wrong, sections), /reading order differs/);
	console.log("PASS published chapter lists agree with the sidebar and adjacent notes");

	const book = {
		key: "example",
		title: "书名",
		indexFile: "./example/_index.md",
		children: [
			{ title: "乙篇", file: "./example/b.md" },
			{ title: "甲篇", file: "./example/a.md" },
		],
	};
	const resolve = (href) => ({
		file: `./example/${href}`,
		anchor: null,
	});
	const anthology = buildBookOutline(
		prepareNoteDocument("# 书名\n\n导语"),
		book,
		resolve,
		false,
		labels,
	);
	assert.deepEqual(
		elements(anthology, "a").map((a) => a.properties.href),
		["/example/b.md", "/example/a.md"],
	);
	const anthologyLayout = elements(anthology, "div").find((node) => node.properties.dataBookPartLayout);
	assert.equal(anthologyLayout.properties.dataBookPartLayout, "list");
	assert.deepEqual(anthologyLayout.children.map((panel) => panel.properties.dataNoteTab), ["篇目"]);
	const source = [
			"# 书名",
			"## 第一篇",
			"### [已刊章](chapter/_index.md)",
			'- [<span id="1.1.1">1.1.1</span> 已刊节](chapter/section.md)',
			'### <span id="1.2">1.2</span> 后续章',
			[
				'- [<span id="1.2.1">1.2.1</span> 试写节](_drafts/section.md)',
				'- <span id="1.2.2">1.2.2</span> 待写节',
				'  - <span id="1.2.2.1">1.2.2.1</span> 延伸阅读',
			].join("\n"),
			"## 兴趣分支",
			"### 单元",
			"- [正文](b.md)",
			"## 来源与许可",
			"正文说明和[来源](https://example.org/)。",
		].join("\n\n");
	const tree = prepareNoteDocument(source);
	const chapterFile = "./example/chapter/_index.md";
	const fixture = {
		...book,
		children: [
			{
				key: "example/chapter",
				indexFile: chapterFile,
				title: "已刊章",
				children: [{ file: "./example/chapter/section.md", title: "已刊节" }],
			},
		],
	};
	const outline = buildBookOutline(tree, fixture, resolve, true, labels);
	const tabs = elements(outline, "div").find(
		(e) => e.properties.dataBookPartPicker,
	);
	assert.equal(tabs.properties.dataBookPartLayout, "chapters");
	assert.equal(tabs.properties.dataNoteTabsDefault, "第一篇");
	assert.deepEqual(
		tabs.children.map((part) => part.properties.dataNoteTab),
		["第一篇", "兴趣分支"],
	);
	const [main, branch] = tabs.children;
	const { parseOutlineGroups } = await vite.ssrLoadModule("/scripts/notes-manifest-plugin.ts");
	for (const title of ["导读", "引言"]) {
		const file = "./example/intro.md";
		const heading = `## [${title}](intro.md)`;
		const manuscript = source.replace("## 第一篇", `${heading}\n\n## 第一篇`);
		const [entry] = parseOutlineGroups(manuscript, book.indexFile);
		assert.equal(entry.article, file);
		const prefaced = buildBookOutline(
			prepareNoteDocument(manuscript),
			{ ...fixture, children: [{ title, file }, ...fixture.children] },
			resolve, true, labels,
		);
		const catalog = elements(prefaced, "div").find((node) => node.properties.dataBookPartPicker);
		assert.equal(catalog.properties.dataNoteTabsDefault, "第一篇");
		const [intro, part] = catalog.children;
		assert(intro.properties.className.includes("book-part-links"));
		assert.equal(intro.properties.dataNoteTab, undefined);
		assert.equal(part.properties.dataNoteTab, "第一篇");
		assert.equal(elements(intro, "details").length, 0);
		assert.deepEqual(elements(intro, "a").map((a) => a.properties.href), ["intro.md"]);
		assert(elements(part, "details").some((node) => node.properties.dataBookDirectory === chapterFile));
	}
	for (const invalid of [
		"## [普通正文](intro.md)",
		"## [引言](chapter/_index.md)",
		"## [导读](../intro.md)",
		"## [导读](_drafts%2Fintro.md)",
		"## 第一篇\n\n## [引言](intro.md)",
		"## [引言](intro.md)\n\n### 不应再分章",
	]) assert.throws(() => parseOutlineGroups(invalid, book.indexFile), /introduction/);
	console.log("PASS only introductory articles link to the reader before the part tabs");

	const linkedOutline = buildBookOutline(
		prepareNoteDocument("# 书名\n\n- [基础篇](chapter/_index.md)"),
		fixture,
		resolve,
		false,
		labels,
	);
	const linkedTabs = elements(linkedOutline, "div").find((part) => part.properties.dataBookPartPicker);
	assert.deepEqual(linkedTabs.children.map((panel) => panel.properties.dataNoteTab), ["基础篇"]);
	assert(elements(linkedTabs, "div").some((panel) => panel.properties.dataBookPartDirectory === chapterFile));
	const singleOutline = buildBookOutline(
		prepareNoteDocument(
			"# 书名\n\n## 基础篇\n\n### [一章](chapter/_index.md)\n\n- [一节](chapter/section.md)",
		),
		fixture,
		resolve,
		false,
		labels,
	);
	const singleTabs = elements(singleOutline, "div").find((part) => part.properties.dataBookPartPicker);
	assert.deepEqual(singleTabs.children.map((panel) => panel.properties.dataNoteTab), ["基础篇"]);
	assert(elements(singleTabs, "div").some((node) => node.properties.className?.includes("book-section-browser")));
	for (const catalog of [linkedTabs, singleTabs]) {
		const [heading] = elements(catalog, "h2");
		assert(heading.properties.className.includes("book-part-title"));
		assert(!heading.properties.className.includes("sr-only"));
	}

	const browser = main.children.find((e) =>
		e.properties?.className?.includes("book-section-browser"),
	);
	const chapter = browser.children.find(
		(fold) => fold.properties.dataBookDirectory === chapterFile,
	);
	assert.equal(chapter.children[0].tagName, "summary");
	assert.deepEqual(
		chapter.children[0].children.map((child) => child.properties.className),
		[["book-directory-title"]],
	);
	assert.equal(elements(chapter.children[0], "a").length, 0);
	const reference = elements(main, "div").find((e) =>
		e.properties.className?.includes("book-section-reference"),
	);
	assert.equal(reference.properties.hidden, true);
	assert(elements(reference, "span").some((s) => s.properties.id === "1.1.1"));
	const plannedChapter = browser.children.find((e) => e.properties?.dataBookPlanned);
	assert.equal(plannedChapter.tagName, "details");
	assert(plannedChapter.properties.className.includes("book-directory"));
	assert(chapter.properties.className.includes("book-section-choice"));
	assert(chapter.properties.name);
	assert.equal(chapter.properties.name, plannedChapter.properties.name);
	assert.equal(plannedChapter.properties.dataBookDirectory, undefined);
	assert.equal(plannedChapter.children[0].tagName, "summary");
	assert(elements(plannedChapter.children[0], "span").some((s) => s.properties.id === "1.2"));
	assert.deepEqual(
		elements(plannedChapter, "a").map((a) => a.properties.href),
		["_drafts/section.md"],
	);
	const nestedPlan = elements(plannedChapter, "details").find((item) => item !== plannedChapter);
	assert.equal(nestedPlan.children[0].tagName, "summary");
	assert.equal(nestedPlan.properties.name, undefined);
	assert(elements(nestedPlan.children[0], "span").some((s) => s.properties.id === "1.2.2"));
	assert(elements(nestedPlan.children[1], "span").some((s) => s.properties.id === "1.2.2.1"));
	assert.equal(elements(nestedPlan, "a").length, 0);
	const mixedChapter = elements(branch, "details")[0];
	assert.equal(mixedChapter.properties.dataBookPlanned, undefined);
	assert.equal(elements(mixedChapter, "a")[0].properties.href, "b.md");

	const publishedSection = '<span id="1.2.2.1">1.2.2.1</span> 延伸阅读';
	const updatedOutline = buildBookOutline(
		prepareNoteDocument(source.replace(publishedSection, `[${publishedSection}](a.md)`)),
		fixture,
		resolve,
		true,
		labels,
	);
	const updatedChapter = elements(updatedOutline, "details").find((fold) =>
		elements(fold.children[0], "span").some((span) => span.properties.id === "1.2"),
	);
	assert.equal(updatedChapter.properties.dataBookPlanned, undefined);
	const updatedSection = elements(updatedChapter, "details").find((fold) => fold !== updatedChapter);
	assert.equal(elements(updatedSection, "a")[0].properties.href, "a.md");

	const standalonePlan = buildBookDirectory(
		prepareNoteDocument(
			'# 待写章\n\n- <span id="1.2.1">1.2.1</span> 节\n  - <span id="1.2.1.1">1.2.1.1</span> 延伸阅读',
		),
		chapterFile,
		() => null,
	);
	const [standaloneSection] = elements(standalonePlan, "details");
	assert(elements(standaloneSection.children[0], "span").some((s) => s.properties.id === "1.2.1"));
	assert(elements(standaloneSection.children[1], "span").some((s) => s.properties.id === "1.2.1.1"));
	const chapterWithExtension = buildBookDirectory(
		prepareNoteDocument(
			[
				'# 已刊章',
				'',
				'4. [<span id="1.1.1">1.1.1</span> 已刊节](section.md)',
				'   - <span id="1.1.1.1">1.1.1.1</span> 延伸阅读',
				'5. [另一节](b.md)',
			].join("\n"),
		),
		chapterFile,
		resolve,
	);
	const [entry] = elements(chapterWithExtension, "li");
	const [entryLead, entryExtension] = entry.children;
	assert.equal(elements(entryLead, "a")[0].properties.href, "section.md");
	assert(elements(entryLead, "span").some((span) => span.properties.id === "1.1.1"));
	assert(entryExtension.properties.className.includes("book-entry-extension"));
	assert.equal(elements(entryExtension, "a").length, 0);
	assert(elements(entryExtension, "span").some((span) => span.properties.id === "1.1.1.1"));
	assert(elements(chapterWithExtension, "span").some((span) =>
		span.properties.className?.includes("book-title-number") && span.children[0]?.value === "5.",
	));
	assert.equal(
		elements(outline, "a").at(-1).properties.href,
		"https://example.org/",
	);
	const chapterContents = buildBookDirectory(
		prepareNoteDocument(
			[
				"# 已刊章",
				"导语已经刊载。",
				"[考查要求](#考查要求)",
				"- [分节](subsection/_index.md) · 补充说明\n  - [篇目](leaf.md)\n- [独立正文](section.md)",
				"[附录](appendix/_index.md)",
				"[返回章目录](../_index.md)",
				"## 考查要求",
				"- 理解本节所用的概念。",
				"## 说明",
				"[回到导语](#已刊章)",
			].join("\n\n"),
		),
		chapterFile,
		(href) => href.startsWith("#")
			? { file: chapterFile, anchor: decodeURI(href.slice(1)) }
			: notes.resolveNoteHref(href, chapterFile) ?? {
				file: href === "../_index.md" ? book.indexFile : `./example/chapter/${href}`,
				anchor: null,
			},
	);
	const folds = elements(chapterContents, "details");
	assert.deepEqual(
		folds.map((e) => e.properties.dataBookDirectory).filter(Boolean),
		["./example/chapter/subsection/_index.md", "./example/chapter/appendix/_index.md"],
	);
	const supplement = folds.at(-1);
	assert(supplement.properties.className.includes("book-supplement"));
	assert.equal(supplement.children[0].tagName, "summary");
	assert.equal(supplement.children[0].properties.id, "考查要求");
	assert.equal(elements(supplement, "li").length, 1);
	assert(elements(chapterContents, "h2").some((heading) => heading.properties.id === "说明"));
	assert(elements(chapterContents, "h1")[0].properties.className.includes("sr-only"));
	assert.equal(elements(chapterContents, "p").some((p) => elements(p, "ul").length), false);
	assert.deepEqual(
		elements(chapterContents, "a").map((link) => decodeURI(link.properties.href)),
		["leaf.md", "section.md", "#已刊章"],
	);
	const linkedPart = buildBookDirectory(
		prepareNoteDocument("# 基础篇\n\n原书导语。\n\n- [一章](unit/_index.md)"),
		chapterFile,
		(href) => ({ file: `./example/chapter/${href}`, anchor: null }),
		labels.extension,
		{ guide: labels.guide, sectionGroup: "book-sections-test" },
	);
	const partBrowser = elements(linkedPart, "div").find((node) =>
		node.properties.className?.includes("book-section-browser"),
	);
	assert.equal(elements(partBrowser, "details")[0].properties.name, "book-sections-test");
	assert(elements(linkedPart, "details").some((node) => node.properties.className?.includes("book-supplement")));
	console.log(
		"PASS book outlines share planned and published chapter structure, retaining links, anchors and supplements",
	);
}
