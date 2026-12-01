import assert from "node:assert/strict";

function elements(node, tag) {
	return [
		...(node.type === "element" && node.tagName === tag ? [node] : []),
		...(node.children ?? []).flatMap((child) => elements(child, tag)),
	];
}

export async function checkBookOutlines(vite, notes) {
	const [{ buildBookOutline }, { prepareNoteDocument }] = await Promise.all([
		vite.ssrLoadModule("/src/book-outline.ts"),
		vite.ssrLoadModule("/scripts/notes-highlighting.ts"),
	]);
	for (const book of notes.getSidebarTree().filter((book) => book.indexFile)) {
		const note = await notes.loadNote(book.indexFile);
		const outline = buildBookOutline(
			note.documentTree,
			book,
			(href) => notes.resolveNoteHref(href, note.file),
			Boolean(note.sidebarGroups),
			"后续章节编排",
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
		"后续章节编排",
	);
	assert.deepEqual(
		elements(anthology, "a").map((a) => a.properties.href),
		["/example/b.md", "/example/a.md"],
	);
	const tree = prepareNoteDocument(
		[
			"# 书名",
			"## 第一篇",
			"### [已刊章](a.md)",
			"- [已刊节](b.md)",
			'### <span id="1.2">1.2</span> 后续章',
			"- 待写节",
			"## 兴趣分支",
			"### 单元",
			"- [正文](b.md)",
			"## 来源与许可",
			"正文说明和[来源](https://example.org/)。",
		].join("\n\n"),
	);
	const outline = buildBookOutline(tree, book, resolve, true, "后续章节编排");
	const parts = elements(outline, "details").filter((e) =>
		e.properties.className?.includes("book-part"),
	);
	assert.equal(parts.length, 2);
	assert.deepEqual(
		parts.map((p) => Boolean(p.properties.open)),
		[true, false],
	);
	assert(elements(parts[0], "span").some((s) => s.properties.id === "1.2"));
	assert(
		elements(parts[0], "summary").some(
			(s) => s.children[0].value === "后续章节编排",
		),
	);
	assert.equal(
		elements(parts[1], "details").length,
		1,
		"a subgroup with published articles is readable",
	);
	assert.equal(
		elements(outline, "a").at(-1).properties.href,
		"https://example.org/",
	);
	console.log(
		"PASS book outlines preserve authored entries, plans, supplements and collection order",
	);
}
