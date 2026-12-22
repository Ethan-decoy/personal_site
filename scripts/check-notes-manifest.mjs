import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import {
	copyFile,
	mkdir,
	mkdtemp,
	readFile,
	realpath,
	rm,
	writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { createServer } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));
const quietServer = { middlewareMode: true, watch: null, ws: false };
const bootstrap = await createServer({
	root,
	server: quietServer,
	appType: "custom",
	logLevel: "silent",
});
let notesManifestPlugin;
let noteTextContent;
try {
	({ notesManifestPlugin } = await bootstrap.ssrLoadModule(
		"/scripts/notes-manifest-plugin.ts",
	));
	({ noteTextContent } = await bootstrap.ssrLoadModule("/src/note-markdown.ts"));
} finally {
	await bootstrap.close();
}

const buildDirectory = path.join(root, "dist");
await mkdir(buildDirectory, { recursive: true });
const temporaryRoot = await realpath(buildDirectory);
const fixturePrefix = "personal-site-notes-manifest-";
const fixture = await mkdtemp(path.join(temporaryRoot, fixturePrefix));
const notesRoot = path.join(fixture, "src/notes");
const first = {
	file: "./existing/first.md",
	title: "已有笔记",
	body: "Existing article body.",
};
const overview = {
	file: "./existing/_index.md",
	title: "已有笔记分类",
	body: "Reference terms for the directory overview.",
};
const second = {
	file: "./new-category/新 笔记.md",
	title: "新增笔记",
	body: "New article body.",
	code: "const marker = 1;",
};
const draft = {
	file: "./existing/_drafts/private.md",
	title: "私有草稿",
	body: "Private draft body.",
};
const hidden = {
	file: "./existing/.hidden.md",
	title: "隐藏笔记",
	body: "Hidden article body.",
};
const updates = new EventEmitter();
let server;

function markdownBody({ title, body, code }) {
	return [
		`# ${title}`,
		body,
		...(code ? [`\`\`\`js\n${code}\n\`\`\``] : []),
	].join("\n\n");
}

async function writeNote(note) {
	const { file, title, fields = [] } = note;
	const absolutePath = path.join(notesRoot, file);
	await mkdir(path.dirname(absolutePath), { recursive: true });
	const frontmatter = ["---", `title: ${title}`, "date: 2026-11-13", ...fields, "---"].join("\n");
	await writeFile(absolutePath, `${frontmatter}\n\n${markdownBody(note)}\n`);
	return absolutePath;
}

async function writeManuscriptTemplates() {
	const source = await readFile(path.join(root, "docs/note-templates.md"), "utf8");
	const { children } = unified().use(remarkParse).parse(source);
	const roles = ["outline", "chapter", "article", "draft"];
	const samples = {};
	for (const block of children) {
		if (block.type !== "code" || !block.meta?.startsWith("note=")) continue;
		const marker = /^note=(\w+) file=src\/notes\/((?:[\w-]+\/)+[\w-]+\.md)$/.exec(block.meta);
		assert(block.lang === "markdown" && marker, `Invalid manuscript fence: ${block.meta}`);
		const [, role, relative] = marker;
		assert(roles.includes(role), `Unknown manuscript role: ${role}`);
		assert(!samples[role], `Duplicate manuscript role: ${role}`);
		samples[role] = { file: `./${relative}`, raw: block.value };
	}
	for (const role of roles) {
		assert(samples[role], `Missing manuscript example: ${role}`);
		const { file, raw } = samples[role];
		const absolutePath = path.join(notesRoot, file);
		await mkdir(path.dirname(absolutePath), { recursive: true });
		await writeFile(absolutePath, `${raw}\n`, { flag: "wx" });
	}
	return samples;
}

function* elements(node) {
	if (node.type === "element") yield node;
	for (const child of node.children ?? []) yield* elements(child);
}

// The complete example uses three levels. Other books may follow their source edition.
function checkManuscriptTitles(pages) {
	function checkTopic(topic) {
		assert.match(topic, /^\S/u, "Expected a topic without leading space");
		assert.doesNotMatch(topic, /^(?:第\s*[一二三四五六七八九十百零〇\d]+\s*[卷篇章节]|\d+(?:\.\d+)*\s)/u);
	}

	for (const page of Object.values(pages)) {
		const blocks = page.documentTree.children;
		const heading = blocks.find((node) => node.tagName === "h1");
		assert(heading, `Missing heading in ${page.file}`);
		assert.equal(noteTextContent(heading), page.title, `Title mismatch in ${page.file}`);
		if (page === pages.outline) {
			checkTopic(page.title);
			continue;
		}
		for (const node of blocks) {
			if (node.tagName === "h2" || node.tagName === "h3") checkTopic(noteTextContent(node));
		}
	}

	const counters = [];
	for (const node of elements(pages.outline.documentTree)) {
		const level = ["h2", "h3", "li"].indexOf(node.tagName);
		if (level < 0) continue;
		assert(level <= counters.length, "Missing parent in the manuscript outline");
		counters[level] = (counters[level] ?? 0) + 1;
		counters.length = level + 1;
		const number = counters.join(".");
		const title = noteTextContent(node).trim();
		const anchor = [...elements(node)].find((child) => child.tagName === "span");
		assert.equal(anchor?.properties.id, number, `Incorrect outline anchor for ${title}`);
		assert.equal(noteTextContent(anchor), number, `Incorrect outline number for ${title}`);
		assert(title.startsWith(`${number} `), `Missing number before ${title}`);
		checkTopic(title.slice(number.length + 1));
	}
}

try {
	await writeNote(first);
	await writeNote(overview);
	await writeNote(draft);
	await writeNote(hidden);
	await copyFile(
		path.join(root, "src/notes/index.ts"),
		path.join(notesRoot, "index.ts"),
	);
	server = await createServer({
		root: fixture,
		configFile: false,
		plugins: [
			notesManifestPlugin(),
			{
				name: "observe-note-update",
				enforce: "post",
				handleHotUpdate() {
					updates.emit("handled");
				},
			},
		],
		server: quietServer,
		appType: "custom",
		logLevel: "silent",
	});

	function readNotes() {
		return server.ssrLoadModule("/src/notes/index.ts");
	}

	async function assertPublicNotes(notes, expected) {
		const files = expected.map(({ file }) => file).sort();
		const catalog = notes
			.getSidebarTree()
			.flatMap(({ indexFile, children }) =>
				[indexFile, ...children.map(({ file }) => file)].filter(Boolean),
			);
		assert.deepEqual(catalog.sort(), files, "The sidebar lists the expected notes");

		const { default: loadSearchIndex } = await server.ssrLoadModule(
			"virtual:notes-search-index",
		);
		const searchFiles = (await loadSearchIndex()).map(({ file }) => file).sort();
		assert.deepEqual(searchFiles, files, "The search index uses the public note list");

		for (const entry of expected) {
			const { file, title, body, code } = entry;
			const note = await notes.loadNote(file);
			assert.equal(note?.title, title);
			assert.equal(note?.content, markdownBody(entry));
			const highlights = note?.codeHighlights;
			const highlightKey = code ? `js\0${code}` : undefined;
			assert.deepEqual(
				Object.keys(highlights ?? {}),
				highlightKey ? [highlightKey] : [],
			);
			if (highlightKey) assert.match(highlights[highlightKey], /--shiki-dark:/);
			const matches = await notes.searchNotes(body);
			assert.deepEqual(matches.map((match) => match.file), [file]);
		}
	}

	const initial = await readNotes();
	await assertPublicNotes(initial, [first, overview]);
	assert((await initial.searchNotes(overview.title)).some(({ file }) => file === overview.file));
	console.log("PASS directory overviews are searchable by title and full text");
	assert.equal(await initial.loadNote(draft.file), null);
	assert.equal(await initial.loadNote(hidden.file), null);
	console.log("PASS private and hidden notes stay out of the catalog, loader, and search");

	let reloadedNotes;
	const send = server.ws.send.bind(server.ws);
	server.ws.send = (payload, ...args) => {
		if (payload.type === "full-reload") reloadedNotes = readNotes();
		return send(payload, ...args);
	};

	const addedPath = await writeNote(second);
	server.watcher.emit("add", addedPath);
	assert(reloadedNotes, "Adding a note reloads the client");
	await assertPublicNotes(await reloadedNotes, [first, overview, second]);
	console.log("PASS adding a note updates the catalog, body, and search before reload");

	const revised = {
		...second,
		title: "修订后的笔记",
		body: "Revised article body.",
		code: "const marker = 2;",
	};
	await writeNote(revised);
	const updated = once(updates, "handled", {
		signal: AbortSignal.timeout(5_000),
	});
	server.watcher.emit("change", addedPath);
	await updated;
	const changed = await readNotes();
	await assertPublicNotes(changed, [first, overview, revised]);
	assert.deepEqual(await changed.searchNotes(second.body), []);
	console.log("PASS editing a note updates its title, body, highlighting, and search");

	reloadedNotes = undefined;
	await rm(addedPath);
	server.watcher.emit("unlink", addedPath);
	assert(reloadedNotes, "Removing a note reloads the client");
	const removed = await reloadedNotes;
	await assertPublicNotes(removed, [first, overview]);
	assert.equal(await removed.loadNote(second.file), null);
	assert.deepEqual(await removed.searchNotes(revised.body), []);
	console.log("PASS deleting a note removes it from the catalog, loader, and search");

	const preview = {
		file: "./preview-book/_drafts/first-program.md",
		title: "1.2.1 第一个程序",
		body: "Gold sample for development preview.",
	};
	const outlineLine = '- <span id="1.2.1">1.2.1</span> 第一个程序';
	const previewOutline = {
		file: "./preview-book/_index.md",
		title: "开发预览测试",
		body: outlineLine,
	};
	const outlinePath = await writeNote(previewOutline);
	reloadedNotes = undefined;
	server.watcher.emit("add", outlinePath);
	const plainOutline = await (await reloadedNotes).loadNote(previewOutline.file);
	assert(plainOutline.content.includes(outlineLine));

	const previewPath = await writeNote({ ...preview, fields: ["previewAt: 1.2.1"] });
	reloadedNotes = undefined;
	server.watcher.emit("add", previewPath);
	assert(reloadedNotes, "Adding a draft preview reloads the development outline");
	const withPreview = await reloadedNotes;
	const previewHref = "_drafts/first-program.md";
	const linkedOutline = await withPreview.loadNote(previewOutline.file);
	assert(linkedOutline.content.includes(`](${previewHref})`));
	assert.equal(withPreview.resolveNoteHref(previewHref, previewOutline.file)?.file, preview.file);
	assert.equal((await withPreview.loadNote(preview.file))?.content, markdownBody(preview));
	assert.equal(withPreview.notesIndex.notesByFile[preview.file], undefined);
	assert.deepEqual(await withPreview.searchNotes(preview.body), []);
	assert.equal(await withPreview.loadNote(draft.file), null);

	await rm(previewPath);
	reloadedNotes = undefined;
	server.watcher.emit("unlink", previewPath);
	const withoutPreview = await reloadedNotes;
	const restoredOutline = await withoutPreview.loadNote(previewOutline.file);
	assert(restoredOutline.content.includes(outlineLine));
	assert.equal(await withoutPreview.loadNote(preview.file), null);
	console.log("PASS development outline opens an opted-in draft while the public catalog and search exclude it");

	const groupedIndex = "./grouped/_index.md";
	const chapter = "./grouped/02-second";
	const appendixIndex = `${chapter}/deep-dives/_index.md`;
	const appendixArticle = `${chapter}/deep-dives/example.md`;
	const introduction = "./prefaced/intro.md";
	const openingSection = "./prefaced/basic/first.md";
	const [groupedIndexPath] = await Promise.all([
		{
			file: groupedIndex,
			title: "分组书稿",
			fields: ["sidebarGroups: headings"],
			body: "## 示例篇\n\n- [第二章](02-second/_index.md)\n- [第一章](01-first/_index.md)",
		},
		{ file: "./grouped/01-first/_index.md", title: "第一章", body: "First chapter." },
		{ file: `${chapter}/_index.md`, title: "第二章", body: "Second chapter." },
		{ file: `${chapter}/01-first.md`, title: "第一节", body: "First section." },
		{ file: `${chapter}/02-second.md`, title: "第二节", body: "Second section." },
		{
			file: appendixIndex,
			title: "附章",
			fields: ["sidebarAfter: ../01-first.md"],
			body: "Appendix overview.",
		},
		{ file: appendixArticle, title: "附章：示例", body: "Grouped appendix example." },
		{
			file: "./prefaced/_index.md",
			title: "带引言的书稿",
			fields: ["sidebarGroups: outline"],
			body: "## [引言](intro.md)\n\n## 第一篇\n\n### [第一章](basic/_index.md)",
		},
		{ file: introduction, title: "引言", body: "An introductory article." },
		{ file: "./prefaced/basic/_index.md", title: "第一章", body: "First chapter." },
		{ file: openingSection, title: "第一节", body: "Opening section." },
	].map(writeNote));
	reloadedNotes = undefined;
	server.watcher.emit("add", groupedIndexPath);
	const groupedNotes = await reloadedNotes;
	const groupedBook = groupedNotes.getSidebarTree().find((book) => book.key === "grouped");
	assert.equal(groupedBook.indexFile, groupedIndex);
	assert.equal(groupedBook.children.length, 1);
	const [part] = groupedBook.children;
	assert.equal(part.title, "示例篇");
	assert.equal(part.isGroup, true);
	assert.equal(part.indexFile, undefined);
	assert.equal(part.noteCount, 3);
	assert.equal(groupedBook.noteCount, part.noteCount);
	assert.deepEqual(part.children.map(({ key }) => key), ["grouped/02-second", "grouped/01-first"]);
	const [secondChapter] = part.children;
	assert.deepEqual(
		secondChapter.children.map((node) => node.file ?? node.indexFile),
		[`${chapter}/01-first.md`, appendixIndex, `${chapter}/02-second.md`],
	);
	assert.deepEqual([...groupedNotes.expandedKeysForFile(appendixArticle)], [
		groupedBook.key, part.key, secondChapter.key, `${secondChapter.key}/deep-dives`,
	]);
	assert.equal(groupedNotes.resolveNoteHref("02-second/_index.md", groupedIndex)?.file, secondChapter.indexFile);
	assert.equal(groupedNotes.resolveNoteHref("deep-dives/example.md", secondChapter.indexFile)?.file, appendixArticle);
	assert.equal((await groupedNotes.loadNote(appendixArticle))?.file, appendixArticle);
	assert.equal("content" in groupedNotes.notesIndex.notesByFile[appendixArticle], false);
	const appendixMatch = (await groupedNotes.searchNotes("Grouped appendix example."))[0];
	assert.equal(appendixMatch?.file, appendixArticle);
	assert.equal(appendixMatch?.category, "分组书稿 › 示例篇 › 第二章 › 附章");
	console.log("PASS grouped outlines keep chapter order, appendix position, lazy loading and search paths");

	const prefaced = groupedNotes.getSidebarTree().find((book) => book.key === "prefaced");
	assert.equal(prefaced.children[0].file, introduction);
	assert.equal(prefaced.children[1].isGroup, true);
	assert.equal(prefaced.noteCount, 2);
	assert.deepEqual([...groupedNotes.expandedKeysForFile(introduction)], [prefaced.key]);
	assert.equal(groupedNotes.getAdjacentNotes(prefaced, introduction).next.file, openingSection);
	assert.equal(groupedNotes.getAdjacentNotes(prefaced, openingSection).previous.file, introduction);
	assert.equal((await groupedNotes.searchNotes("An introductory article."))[0].category, prefaced.title);
	console.log("PASS an introductory article precedes the first part in the sidebar, reading order and search path");

	const samples = await writeManuscriptTemplates();
	reloadedNotes = undefined;
	server.watcher.emit("add", path.join(notesRoot, samples.outline.file));
	const templates = await reloadedNotes;
	const { default: loadSearchIndex } = await server.ssrLoadModule("virtual:notes-search-index");
	const indexed = new Set((await loadSearchIndex()).map(({ file }) => file));
	const pages = {};
	for (const [role, { file }] of Object.entries(samples)) {
		const page = await templates.loadNote(file);
		assert.equal(page?.file, file, `Cannot load template ${file}`);
		const published = role !== "draft";
		assert.equal(Boolean(templates.notesIndex.notesByFile[file]), published, file);
		assert.equal(indexed.has(file), published, file);
		const results = await templates.searchNotes(page.title);
		assert.equal(results.some((hit) => hit.file === file), published, file);
		pages[role] = page;
	}
	const { outline, chapter: chapterIndex, article, draft: trial } = pages;
	checkManuscriptTitles(pages);
	const book = templates.getSidebarTree().find((node) => node.indexFile === outline.file);
	assert.equal(book?.noteCount, 1);
	assert.equal(book.children.length, 1);
	const [group] = book.children;
	assert.equal(group.isGroup, true);
	assert.equal(group.children[0]?.indexFile, chapterIndex.file);
	assert.equal(group.children[0].children[0]?.file, article.file);

	function expectLink(from, to) {
		for (const node of elements(from.documentTree)) {
			if (node.tagName !== "a") continue;
			const href = node.properties.href;
			const target = templates.resolveNoteHref(href, from.file);
			if (target?.file !== to.file) continue;
			if (from === outline || from === chapterIndex) {
				assert.equal(noteTextContent(node), to.title, `Link title mismatch for ${to.file}`);
			}
			if (to === trial) assert(!samples.outline.raw.includes(href), "Only development links the draft");
			return target;
		}
		assert.fail(`Missing template link from ${from.file} to ${to.file}`);
	}
	expectLink(outline, chapterIndex);
	expectLink(outline, article);
	expectLink(chapterIndex, article);
	expectLink(outline, trial);
	const { anchor } = expectLink(trial, article);
	assert(anchor && [...elements(article.documentTree)].some((node) => node.properties.id === anchor),
		`Missing draft link target in ${article.file}#${anchor}`);
	console.log("PASS manuscript templates keep outline numbers, titles and development-only draft links consistent");
} finally {
	await server?.close();
	const resolvedFixture = await realpath(fixture);
	assert.equal(path.dirname(resolvedFixture), temporaryRoot);
	assert(path.basename(resolvedFixture).startsWith(fixturePrefix));
	await rm(resolvedFixture, { recursive: true, force: true });
}
