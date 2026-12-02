import assert from "node:assert/strict";

function elements(node, tag) {
	return [
		...(node.type === "element" && node.tagName === tag ? [node] : []),
		...(node.children ?? []).flatMap((child) => elements(child, tag)),
	];
}

export async function checkBookOutlines(vite, notes) {
	const [
		{ buildBookDirectory, buildBookOutline, bookOutlineLabels },
		{ prepareNoteDocument },
	] = await Promise.all([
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
		const folders = new Set(
			elements(outline, "details").map(
				(node) => node.properties.dataBookDirectory,
			),
		);
		for (const original of elements(note.documentTree, "a")) {
			const href = original.properties.href;
			if (!href.startsWith("#"))
				assert(
					hrefs.includes(href) ||
						folders.has(notes.resolveNoteHref(href, note.file)?.file),
					`${note.file} lost ${href}`,
				);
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
			'- [<span id="1.2.1">1.2.1</span> 试写节](_drafts/section.md)\n- 待写节',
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
	const chapter = elements(main, "details").find(
		(fold) => fold.properties.dataBookDirectory === chapterFile,
	);
	assert.equal(chapter.children[0].tagName, "summary");
	assert.equal(chapter.children[0].children.at(-1).children[0].value, "1 节");
	assert.equal(elements(chapter.children[0], "a").length, 0);
	const reference = elements(main, "div").find((e) =>
		e.properties.className?.includes("book-section-reference"),
	);
	assert.equal(reference.properties.hidden, true);
	assert(elements(reference, "span").some((s) => s.properties.id === "1.1.1"));
	const plannedChapter = elements(main, "div").find((e) =>
		e.properties.className?.includes("book-planned"),
	);
	assert(plannedChapter, "planned chapter shows its sections directly");
	assert(
		elements(plannedChapter, "span").some((s) => s.properties.id === "1.2"),
	);
	assert.deepEqual(
		elements(plannedChapter, "a").map((a) => a.properties.href),
		["_drafts/section.md"],
	);
	assert.equal(elements(plannedChapter, "summary").length, 0);
	assert.equal(
		elements(branch, "details").length,
		0,
		"a subgroup with published articles is readable",
	);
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
		(href) =>
			href.startsWith("#")
				? { file: chapterFile, anchor: decodeURI(href.slice(1)), isWiki: false }
				: (notes.resolveNoteHref(href, chapterFile) ?? {
						file:
							href === "../_index.md"
								? book.indexFile
								: "./example/chapter/" + href,
						anchor: null,
						isWiki: false,
					}),
	);
	const folds = elements(chapterContents, "details");
	assert.deepEqual(
		folds.map((e) => e.properties.dataBookDirectory).filter(Boolean),
		[
			"./example/chapter/subsection/_index.md",
			"./example/chapter/appendix/_index.md",
		],
	);
	const supplement = folds.at(-1);
	assert(supplement.properties.className.includes("book-supplement"));
	assert.equal(supplement.children[0].tagName, "summary");
	assert.equal(supplement.children[0].properties.id, "考查要求");
	assert.equal(elements(supplement, "li").length, 1);
	assert(
		elements(chapterContents, "h2").some(
			(heading) => heading.properties.id === "说明",
		),
	);
	assert(
		elements(chapterContents, "h1")[0].properties.className.includes("sr-only"),
	);
	assert.equal(
		elements(chapterContents, "p").some((p) => elements(p, "ul").length),
		false,
	);
	assert.deepEqual(
		elements(chapterContents, "a").map((link) =>
			decodeURI(link.properties.href),
		),
		["leaf.md", "section.md", "#已刊章"],
	);
	console.log(
		"PASS book outlines preserve parts, nested directories, readable leaves, draft anchors and supplements",
	);
}
