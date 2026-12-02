import assert from "node:assert/strict";

function elements(node, tag) {
	return [
		...(node.type === "element" && node.tagName === tag ? [node] : []),
		...(node.children ?? []).flatMap((child) => elements(child, tag)),
	];
}

export async function checkBookOutlines(vite, notes) {
	const [{ buildBookOutline, bookOutlineLabels }, { prepareNoteDocument }] =
		await Promise.all([
			vite.ssrLoadModule("/src/book-outline.ts"),
			vite.ssrLoadModule("/scripts/notes-highlighting.ts"),
		]);
	const labels = bookOutlineLabels.zh;
	for (const book of notes.getSidebarTree().filter((book) => book.indexFile)) {
		const note = await notes.loadNote(book.indexFile);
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
		const hrefs = elements(outline, "a").map((a) => a.properties.href);
		for (const original of elements(note.documentTree, "a")) {
			const href = original.properties.href;
			if (!href.startsWith("#"))
				assert(hrefs.includes(href), `${note.file} lost ${href}`);
		}
	}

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
		file: "./example/" + href,
		anchor: null,
		isWiki: false,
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
	const tree = prepareNoteDocument(
		[
			"# 书名",
			"## 第一篇",
			"### [已刊章](chapter/_index.md)",
			'- [<span id="1.1.1">1.1.1</span> 已刊节](chapter/section.md)',
			'### <span id="1.2">1.2</span> 后续章',
			"- 待写节",
			"## 兴趣分支",
			"### 单元",
			"- [正文](b.md)",
			"## 来源与许可",
			"正文说明和[来源](https://example.org/)。",
		].join("\n\n"),
	);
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
	assert.equal(tabs.properties.dataNoteTabsDefault, "第一篇");
	assert.deepEqual(
		tabs.children.map((part) => part.properties.dataNoteTab),
		["第一篇", "兴趣分支"],
	);
	const [main, branch] = tabs.children;
	const chapter = elements(main, "a").find(
		(link) => link.properties.dataBookChapter,
	);
	assert.equal(chapter.children.at(-1).children[0].value, "1 节");
	const reference = elements(main, "div").find((e) =>
		e.properties.className?.includes("book-section-reference"),
	);
	assert.equal(reference.properties.hidden, true);
	assert(elements(reference, "span").some((s) => s.properties.id === "1.1.1"));
	assert(
		elements(main, "summary").some((e) =>
			elements(e, "span").some((s) => s.properties.id === "1.2"),
		),
	);
	assert.equal(
		elements(branch, "details").length,
		0,
		"a subgroup with published articles is readable",
	);
	assert.equal(
		elements(outline, "a").at(-1).properties.href,
		"https://example.org/",
	);
	const chapterView = buildBookOutline(tree, fixture, resolve, true, labels, {
		part: "第一篇",
		chapter: {
			title: "已刊章",
			part: "第一篇",
			documentTree: prepareNoteDocument(
				"# 已刊章\n\n导语\n\n- [已刊节](section.md)",
			),
			resolveHref: (href) => ({
				file: "./example/chapter/" + href,
				anchor: null,
				isWiki: false,
			}),
		},
	});
	const view = elements(chapterView, "div").find((e) =>
		e.properties.className?.includes("book-chapter-overview"),
	);
	assert.equal(elements(view, "h2")[0].children[0].value, "已刊章");
	assert.equal(elements(view, "h3")[0].children[0].value, "小节");
	assert.deepEqual(
		elements(view, "a").map((link) => link.properties.href),
		["/example/_index.md", "/example/chapter/section.md"],
	);
	console.log(
		"PASS book outlines preserve parts, chapter paths, draft anchors, supplements and collection order",
	);
}
