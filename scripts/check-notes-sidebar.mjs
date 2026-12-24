import { readFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { checkBookOutlines } from "./check-book-outline.mjs";

const vite = await createServer({
	server: { middlewareMode: true },
	appType: "custom",
	logLevel: "silent",
});

function directories(nodes) {
	return nodes.flatMap((node) => [
		node,
		...directories(node.children.filter((child) => "key" in child)),
	]);
}

function files(nodes) {
	return nodes.flatMap((node) => [
		...node.children.filter((child) => !("key" in child)),
		...files(node.children.filter((child) => "key" in child)),
	]);
}

function sidebarNotePaths(node, ancestors = []) {
	const path = [...ancestors, node];
	return [
		...(node.indexFile ? [{ file: node.indexFile, path }] : []),
		...node.children.flatMap((child) =>
			"key" in child
				? sidebarNotePaths(child, path)
				: [{ file: child.file, path }],
		),
	];
}

function effectiveFileOrder(file) {
	const filenamePrefix = /^(\d+)-/.exec(file.file.split("/").at(-1) ?? "");
	return (
		file.order ??
		(filenamePrefix
			? Number.parseInt(filenamePrefix[1], 10)
			: Number.POSITIVE_INFINITY)
	);
}

try {
	const [sidebarCss, notesPageSource, notesHomeCss, notesHomeSource] = await Promise.all([
		readFile(new URL("../src/index.css", import.meta.url), "utf8"),
		readFile(new URL("../src/pages/notes.tsx", import.meta.url), "utf8"),
		readFile(new URL("../src/pages/notes-home.css", import.meta.url), "utf8"),
		readFile(new URL("../src/pages/notes-home.tsx", import.meta.url), "utf8"),
	]);
	const loadStarted = performance.now();
	const notes = await vite.ssrLoadModule("/src/notes/index.ts");
	const indexLoadMs = performance.now() - loadStarted;
	const [
		{ default: NotesPage, SidebarCatalog },
		{ getTheme },
		sidebarState,
		{ default: NotesHome, NotesSearch },
		{ I18nProvider },
		{ NavBar },
		{ getActiveSectionAnchor, getPageScrollProgress },
	] = await Promise.all([
		vite.ssrLoadModule("/src/pages/notes.tsx"),
		vite.ssrLoadModule("/src/themes.ts"),
		vite.ssrLoadModule("/src/notes/sidebar-state.ts"),
		vite.ssrLoadModule("/src/pages/notes-home.tsx"),
		vite.ssrLoadModule("/src/i18n/index.tsx"),
		vite.ssrLoadModule("/src/components.tsx"),
		vite.ssrLoadModule("/src/pages/notes-section-tools.tsx"),
	]);
	const tree = notes.getSidebarTree();
	await checkBookOutlines(vite, notes);
	const { default: loadSearchIndex } = await vite.ssrLoadModule(
		"virtual:notes-search-index",
	);
	const searchEntries = await loadSearchIndex();
	const noteSources = new Map(
		await Promise.all(
			Object.keys(notes.notesIndex.notesByFile).map(async (file) => [
				file,
				await readFile(
					new URL(`../src/notes/${file.slice(2)}`, import.meta.url),
					"utf8",
				),
			]),
		),
	);
	const expectedSearchBodies = new Map(
		[...noteSources].map(([file, source]) => [
			file,
			source.replace(/\r\n/g, "\n").trim().toLowerCase(),
		]),
	);
	const allDirectories = directories(tree);
	const allFiles = files(tree);
	const publicDirectoryIndexes = Object.keys(
		notes.notesIndex.notesByFile,
	).filter((file) => file.endsWith("/_index.md"));
	const reachableDirectoryIndexes = new Set(
		allDirectories.map((node) => node.indexFile),
	);
	const sampleFile = allFiles[0];
	const loadedSample = sampleFile
		? await notes.loadNote(sampleFile.file)
		: null;
	const sampleSearchResults = sampleFile
		? await notes.searchNotes(sampleFile.title)
		: [];
	const indexedDirectory = allDirectories.find(
		(node) => node.indexFile && node.children.length > 0,
	);

	if (!indexedDirectory) {
		throw new Error(
			"Fixture requires a non-empty directory with an index file",
		);
	}

	const initiallyExpanded = new Set([indexedDirectory.key]);
	const afterDirectoryRowClick = sidebarState.toggleExpandedKey(
		initiallyExpanded,
		indexedDirectory.key,
	);

	const fileInAnotherBranch = allFiles.find(
		(file) => !file.file.includes(`${indexedDirectory.key}/`),
	);
	const afterOpeningFile = fileInAnotherBranch
		? sidebarState.revealFileInExpandedKeys(
				initiallyExpanded,
				fileInAnotherBranch.file,
			)
		: new Set();
	const renderStarted = performance.now();
	const initialHtml = renderToStaticMarkup(
		React.createElement(NotesPage, {
			theme: getTheme("ocean", "light"),
			mode: "light",
			location: null,
			onLocationChange: () => {},
		}),
	);
	const homeTopicKeys = Array.from(
		initialHtml.matchAll(/aria-controls="books-topic-([^"]+)-panel"/g),
		([, key]) => key,
	);
	const collapsedTopic = /aria-expanded="false" aria-controls="books-topic-[^"]+-panel"/g;
	const expandedTopic = /aria-expanded="true" aria-controls="books-topic-[^"]+-panel"/g;
	const allTopicsOpenHtml = renderToStaticMarkup(
		React.createElement(NotesHome, {
			theme: getTheme("ocean", "light"),
			books: tree,
			expandedTopics: new Set(homeTopicKeys),
			query: "",
			results: [],
			searchLoading: false,
			searchFailed: false,
			pendingFile: null,
			noteLoadFailed: false,
		}),
	);
	const searchQuery = sampleFile?.title ?? "C++";
	const catalogProps = {
		theme: getTheme("ocean", "light"),
		expandedKeys: new Set(),
		selectedFile: null,
		onToggle: () => {},
		onOpen: () => {},
		onPrefetch: () => {},
	};
	const sharedSearchProps = {
		theme: catalogProps.theme,
		books: tree,
		query: searchQuery,
		searchFocused: true,
		results: sampleSearchResults,
		searchLoading: false,
		searchFailed: false,
		pendingFile: null,
		onQueryChange: () => {},
		onSearchFocusedChange: () => {},
		onOpen: () => {},
		onPrefetch: () => {},
		onRetry: () => {},
	};
	const searchCatalogHtml = renderToStaticMarkup(
		React.createElement(NotesSearch, sharedSearchProps),
	);
	const navProps = { theme: catalogProps.theme, onNavigate: () => {} };
	const notesNavHtml = renderToStaticMarkup(
		React.createElement(NavBar, { ...navProps, active: "notes" }),
	);
	const homeNavHtml = renderToStaticMarkup(
		React.createElement(NavBar, { ...navProps, active: "home" }),
	);
	const failedSearchHtml = renderToStaticMarkup(
		React.createElement(
			I18nProvider,
			null,
			React.createElement(NotesSearch, {
				...sharedSearchProps,
				searchFailed: true,
				results: [],
			}),
		),
	);
	const closedCatalogHtml = renderToStaticMarkup(
		React.createElement(SidebarCatalog, catalogProps),
	);
	const manyMatches = Array.from({ length: 12 }, (_, index) => ({
		file: `./search-fixture/${index}.md`,
		title: `搜索结果 ${index + 1}`,
		date: "",
		category: "测试",
	}));
	const manyMatchesHtml = renderToStaticMarkup(
		React.createElement(NotesSearch, {
			...sharedSearchProps,
			results: manyMatches,
		}),
	);
	const searchResultSurfaceCount = (
		searchCatalogHtml.match(/data-notes-search-results=/g) ?? []
	).length;
	const sampleSearchResultOccurrences = sampleFile
		? searchCatalogHtml.split(`data-notes-search-result="${sampleFile.file}"`)
				.length - 1
		: 0;
	const searchResultUsesNativeFocus = !notesHomeSource.includes("onMouseDown");
	const initialRenderMs = performance.now() - renderStarted;
	const rawFallbackDirectories = allDirectories.filter((node) => {
		const segment = node.key.split("/").at(-1);
		return !node.indexFile && node.title === segment;
	});
	const numberedSiblingOrderMismatches = allDirectories.flatMap((directory) => {
		const numberedFiles = directory.children.filter(
			(child) =>
				!("key" in child) && /^\d+-/.test(child.file.split("/").at(-1) ?? ""),
		);
		const expectedFiles = [...numberedFiles].sort(
			(left, right) => effectiveFileOrder(left) - effectiveFileOrder(right),
		);
		const actualOrder = numberedFiles.map((file) => file.file);
		const expectedOrder = expectedFiles.map((file) => file.file);
		return actualOrder.every((file, index) => file === expectedOrder[index])
			? []
			: [{ directory: directory.key, actualOrder, expectedOrder }];
	});
	const appendixDirectories = allDirectories.filter((directory) =>
		directory.key.endsWith("/deep-dives"),
	);
	const cppFurtherReadingNumber = /^(?:[1-9]\d*\.){3}[1-9]\d* /;
	const expectedAppendixTitle = (directory) =>
		directory.key.startsWith("cpp/") ? "延伸阅读" : "附章";
	const declaredAppendices = new Map();
	for (const [file, source] of noteSources) {
		if (!file.endsWith("/_index.md")) continue;
		const isCpp = file.startsWith("./cpp/");
		const links = isCpp
			? /^[ \t]*[-*+] +\[(?<title>[^\]\n]+)\]\((?<href>[^)\n]+)\)/gm
			: /(?:附章[：:]\s*\[[^\]]+\]|\[附章[：:][^\]]+\])\((?<href>[^)]+)\)/g;
		for (const { groups } of source.matchAll(links)) {
			if (
				isCpp &&
				(groups.href.startsWith("#") || !cppFurtherReadingNumber.test(groups.title))
			) {
				continue;
			}
			const target = notes.resolveNoteHref(groups.href, file);
			declaredAppendices.set(target?.file ?? groups.href, file);
		}
	}
	for (const [file, metadata] of Object.entries(notes.notesIndex.notesByFile)) {
		const titlePattern = file.startsWith("./cpp/")
			? cppFurtherReadingNumber
			: /^附章[：:]/;
		if (titlePattern.test(metadata.title) && !declaredAppendices.has(file)) {
			declaredAppendices.set(file, file);
		}
	}
	const sidebarPathsByFile = new Map(
		tree
			.flatMap((node) => sidebarNotePaths(node))
			.map(({ file, path }) => [file, path]),
	);
	const declaredAppendixPlacementMismatches = [...declaredAppendices].flatMap(
		([file, declaredIn]) => {
			const path = sidebarPathsByFile.get(file) ?? [];
			const appendix = path.at(-1);
			return appendix?.key.endsWith("/deep-dives") &&
				appendix.title === expectedAppendixTitle(appendix)
				? []
				: [{ file, declaredIn, actualAncestors: path.map((node) => node.key) }];
		},
	);
	const appendixTitleMismatches = appendixDirectories
		.filter((directory) => directory.title !== expectedAppendixTitle(directory))
		.map((directory) => ({
			directory: directory.key,
			actualTitle: directory.title,
		}));
	const appendixPlacementMismatches = appendixDirectories.flatMap(
		(appendixDirectory) => {
			const directory = appendixDirectory.key;
			const afterFile = appendixDirectory.sidebarAfter;
			const parentKey = directory.split("/").slice(0, -1).join("/");
			const parent = allDirectories.find((node) => node.key === parentKey);
			if (!afterFile) {
				return [{ directory, reason: "missing sidebarAfter" }];
			}
			if (!parent) {
				return [{ directory, afterFile, reason: "missing parent" }];
			}

			const appendixIndex = parent.children.indexOf(appendixDirectory);
			const targetIndex = parent.children.findIndex(
				(child) => !("key" in child) && child.file === afterFile,
			);
			return appendixIndex === targetIndex + 1 && targetIndex >= 0
				? []
				: [
						{
							directory,
							afterFile,
							appendixIndex,
							targetIndex,
							actualOrder: parent.children.map((child) =>
								"key" in child ? child.key : child.file,
							),
						},
					];
		},
	);
	const appendixRenderPositions = appendixDirectories.map((directory) => {
		const parentKey = directory.key.split("/").slice(0, -1).join("/");
		const parent = allDirectories.find((node) => node.key === parentKey);
		const target = parent?.children.find(
			(child) => !("key" in child) && child.file === directory.sidebarAfter,
		);
		const html = renderToStaticMarkup(
			React.createElement(SidebarCatalog, {
				...catalogProps,
				searchQuery: "",
				searchFocused: false,
				suggestions: [],
				searchResults: [],
				expandedKeys: notes.expandedKeysForFile(parent?.indexFile ?? ""),
			}),
		);
		const directoryPosition = html.indexOf(
			renderToStaticMarkup(directory.title),
		);
		return {
			directory: directory.key,
			targetPosition: target
				? html.indexOf(renderToStaticMarkup(target.title))
				: -1,
			directoryPosition,
			indentPosition: html.lastIndexOf(
				'style="margin-left:16px"',
				directoryPosition,
			),
		};
	});
	const appendixRenderOrderMismatches = appendixRenderPositions.filter(
		({ targetPosition, directoryPosition }) =>
			targetPosition < 0 || targetPosition >= directoryPosition,
	);
	const appendixRenderIndentMismatches = appendixRenderPositions.filter(
		({ targetPosition, indentPosition, directoryPosition }) =>
			!(targetPosition < indentPosition && indentPosition < directoryPosition),
	);
	const cppRoot = tree.find((node) => node.key === "cpp");
	const cppIndex = await notes.loadNote("./cpp/_index.md");
	if (!cppRoot || !cppIndex) throw new Error("Missing public C++ index");
	const cppIntro = allDirectories.find((node) => node.key === "cpp/01-introduction");
	const cppIntroSource = noteSources.get(cppIntro?.indexFile) ?? "";
	const introFilenames = ["01-birth-of-cpp.md", "02-cpp-in-the-real-world.md"];
	const cppPrivatePrefixes = ["./cpp/_drafts/", "./cpp/_guidelines/", "./_shelved/cpp/"];
	const isPrivateCppFile = (file) =>
		cppPrivatePrefixes.some((prefix) => file.startsWith(prefix));
	const privateCppPages = [
		["./cpp/_guidelines/book-structure.md", "_guidelines/book-structure.md"],
		["./_shelved/cpp/_index.md", "../_shelved/cpp/_index.md"],
	];
	const privateCppNotes = await Promise.all(
		privateCppPages.map(([file]) => notes.loadNote(file)),
	);
	const { parseOutlineGroups, parseSidebarGroups } = await vite.ssrLoadModule(
		"/scripts/notes-manifest-plugin.ts",
	);
	const outlineGroups = parseOutlineGroups(
		[
			"- [Next part](#2)",
			'## <span id="1">1</span> First part',
			"### Planned chapter",
			"### [Published chapter](01-published/_index.md)",
			"- [Published article](01-published/article.md)",
			"## 2 Planned part",
			"### Another planned chapter",
			"## 3 Next published part",
			"### [Later chapter](03-later/_index.md)",
		].join("\n"),
		"./cpp/_index.md",
	);
	const encodedOutline = parseOutlineGroups(
		[
			"## 数据基础",
			"### [平均数](01-平均数/_index.md)",
			"### [分组数据](./02-分组%20数据/_index.md)",
			"### [字面百分号](03-%2520/_index.md)",
		].join("\n"),
		"./demo/_index.md",
	);
	const parsedGroups = parseSidebarGroups(
		"## First part\n2. [Second](02-second/_index.md)\n1. [First](01-first/_index.md)\n## Next part\n- [Third](03-%20/_index.md)",
		"./cpp/_index.md",
	);
	const nestedGroups = parseSidebarGroups(
		"## Main\n### First\n- [A](01-a/_index.md)\n### Next\n- [B](02-b/_index.md)\n## Examples\n- [Projects](03-projects/_index.md)",
		"./cpp/_index.md",
	);
	const invalidGroupFixtures = [
		[
			"duplicate chapter",
			"## Part\n- [A](01-a/_index.md)\n- [A again](01-a/_index.md)",
		],
		[
			"duplicate heading",
			"## Part\n- [A](01-a/_index.md)\n## Part\n- [B](02-b/_index.md)",
		],
		["parent escape", "## Part\n- [Other](../_index.md)"],
		["nested directory", "## Part\n- [Deep](01-a/deep-dives/_index.md)"],
		["missing heading", "- [A](01-a/_index.md)"],
		["empty group", "## Empty\n## Part\n- [A](01-a/_index.md)"],
		["orphan subgroup", "### Part\n- [A](01-a/_index.md)"],
		[
			"duplicate subgroup",
			"## Main\n### Part\n- [A](01-a/_index.md)\n### Part\n- [B](02-b/_index.md)",
		],
		[
			"duplicate directory across subgroups",
			"## Main\n### First\n- [A](01-a/_index.md)\n### Next\n- [A](01-a/_index.md)",
		],
		["empty subgroup", "## Main\n### Empty\n### Next\n- [A](01-a/_index.md)"],
		[
			"mixed directories and subgroups",
			"## Main\n- [A](01-a/_index.md)\n### Part\n- [B](02-b/_index.md)",
		],
		["unsupported heading depth", "## Main\n#### Part\n- [A](01-a/_index.md)"],
		...[
			["encoded parent", "%2E%2E"],
			["encoded slash", "01-a%2Fsub"],
			["encoded backslash", "01-a%5Csub"],
			["encoded private directory", "%5Fdrafts"],
		].map(([name, directory]) => [
			name,
			`## Part\n### [Chapter](${directory}/_index.md)`,
			parseOutlineGroups,
		]),
	];
	const invalidGroupChecks = invalidGroupFixtures.map(
		([name, body, parse = parseSidebarGroups]) => {
			let rejected = false;
			try {
				parse(body, "./cpp/_index.md");
			} catch {
				rejected = true;
			}
			return { name: `sidebar grouping rejects ${name}`, pass: rejected };
		},
	);
	const groupedCatalogHtml = renderToStaticMarkup(
		React.createElement(SidebarCatalog, {
			...catalogProps,
			book: cppRoot,
		}),
	);
	const scopedCatalogFile = sampleFile?.file;
	const scopedCatalogBook = sidebarPathsByFile.get(scopedCatalogFile)?.[0];
	const scopedCatalogHtml = renderToStaticMarkup(
		React.createElement(SidebarCatalog, {
			...catalogProps,
			book: scopedCatalogBook,
			selectedFile: scopedCatalogFile,
			expandedKeys: notes.expandedKeysForFile(scopedCatalogFile ?? ""),
		}),
	);
	const readerLayouts = Array.from(
		sidebarCss.matchAll(
			/@media \(min-width: (\d+)rem\) \{((?:[^{}]|\{[^{}]*\})*)\}/g,
		),
	);
	const catalogLayout = readerLayouts.find(([, , rules]) =>
		rules.includes(".notes-catalog-trigger"),
	);
	const outlineLayout = readerLayouts.find(([, , rules]) =>
		rules.includes(".notes-section-trigger"),
	);
	const sectionHeadings = [
		["definition", -180],
		["decision", 315],
		["models", 760],
	].map(([id, top]) => ({ id, getBoundingClientRect: () => ({ top }) }));

	const checks = [
		{
			name: "every public directory overview is reachable, including categories without articles",
			pass: publicDirectoryIndexes.every((file) =>
				reachableDirectoryIndexes.has(file),
			),
		},
		{
			name: "the C++ catalog opens the reviewed introduction and its sections in order",
			pass:
				cppRoot.indexFile === cppIndex.file &&
				cppIndex.content.includes("](01-introduction/_index.md)") &&
				cppRoot.children.some((group) => group.isGroup && group.children.includes(cppIntro)) &&
				introFilenames.every((filename, index) =>
					cppIntro?.children[index]?.filename === filename &&
					cppIntroSource.includes(`](${filename})`),
				),
		},
		{
			name: "private C++ drafts, guidelines and archives stay out of the catalog, search, loading and links",
			pass:
				Object.keys(notes.notesIndex.notesByFile).every((file) => !isPrivateCppFile(file)) &&
				searchEntries.every(({ file }) => !isPrivateCppFile(file)) &&
				privateCppNotes.every((note) => note === null) &&
				privateCppPages.every(([, href]) => notes.resolveNoteHref(href, cppIndex.file) === null),
		},
		{
			name: "a full outline groups published chapter headings and skips planned chapters and reading links",
			pass:
				JSON.stringify(outlineGroups) === JSON.stringify([
					{ title: "1 First part", directories: ["cpp/01-published"] },
					{ title: "3 Next published part", directories: ["cpp/03-later"] },
				]),
		},
		{
			name: "outline chapter paths decode Unicode, spaces and literal percent escapes exactly once",
			pass:
				JSON.stringify(encodedOutline) ===
				JSON.stringify([
					{
						title: "数据基础",
						directories: ["demo/01-平均数", "demo/02-分组 数据", "demo/03-%20"],
					},
				]),
		},
		{
			name: "heading groups preserve raw directory names and link order",
			pass:
				JSON.stringify(parsedGroups) ===
				JSON.stringify([
					{
						title: "First part",
						directories: ["cpp/02-second", "cpp/01-first"],
					},
					{ title: "Next part", directories: ["cpp/03-%20"] },
				]),
		},
		{
			name: "sidebar grouping preserves mode, part and direct-directory levels",
			pass:
				JSON.stringify(nestedGroups) ===
				JSON.stringify([
					{
						title: "Main",
						directories: [],
						groups: [
							{ title: "First", directories: ["cpp/01-a"] },
							{ title: "Next", directories: ["cpp/02-b"] },
						],
					},
					{
						title: "Examples",
						directories: ["cpp/03-projects"],
					},
				]),
		},
		{
			name: "opening a grouped catalog mounts part rows while chapters remain collapsed",
			pass: cppRoot.children.every((part) =>
				part.isGroup &&
				groupedCatalogHtml.includes(`>${renderToStaticMarkup(part.title)}<`) &&
				part.children.every((chapter) =>
					!groupedCatalogHtml.includes(`>${renderToStaticMarkup(chapter.title)}<`),
				),
			),
		},
		...invalidGroupChecks,
		{
			name: "the initial catalog contains metadata instead of note bodies",
			pass:
				!sampleFile ||
				!("content" in notes.notesIndex.notesByFile[sampleFile.file]),
		},
		{
			name: "a note body remains available through the lazy loader",
			pass:
				!sampleFile ||
				(loadedSample?.file === sampleFile.file &&
					typeof loadedSample.content === "string"),
		},
		{
			name: "search chunks preserve every public note body exactly once",
			pass:
				searchEntries.length === expectedSearchBodies.size &&
				new Set(searchEntries.map((entry) => entry.file)).size ===
					expectedSearchBodies.size &&
				searchEntries.every(
					(entry) => expectedSearchBodies.get(entry.file) === entry.body,
				),
		},
		{
			name: "the deferred full-text index preserves title search",
			pass:
				!sampleFile ||
				sampleSearchResults.some((result) => result.file === sampleFile.file),
		},
		{
			name: "the top bar hosts a single search for notes",
			pass:
				notesNavHtml.includes('class="notes-nav-search-slot"') &&
				!homeNavHtml.includes('class="notes-nav-search-slot"') &&
				notesPageSource.includes("createPortal(") &&
				(searchCatalogHtml.match(/type="search"/g) ?? []).length === 1 &&
				searchCatalogHtml.includes('aria-label="搜索书名、篇名或正文"') &&
				searchCatalogHtml.includes(`data-notes-search-result="${sampleFile?.file}"`) &&
				!closedCatalogHtml.includes('type="search"'),
		},
		{
			name: "an index download failure keeps a retry control instead of claiming no matches",
			pass:
				/暂时无法读取全文索引|The full-text index is unavailable/.test(
					failedSearchHtml,
				) &&
				/>(重试|Retry)<\/button>/.test(failedSearchHtml) &&
				!/没有找到匹配的书或笔记|No matching books or notes/.test(
					failedSearchHtml,
				),
		},
		{
			name: "an expanded indexed directory stays collapsed after one row click",
			pass: !afterDirectoryRowClick.has(indexedDirectory.key),
		},
		{
			name: "opening a note preserves unrelated branches opened by the reader",
			pass: !fileInAnotherBranch || afterOpeningFile.has(indexedDirectory.key),
		},
		{
			name: "collapsed branches do not mount their leaf rows on initial render",
			pass:
				!fileInAnotherBranch ||
				!closedCatalogHtml.includes(fileInAnotherBranch.title),
		},
		{
			name: "the notes landing page starts with all topics collapsed",
			pass:
				!initialHtml.includes('type="search"') &&
				homeTopicKeys.length > 0 &&
				(initialHtml.match(collapsedTopic) ?? []).length ===
					homeTopicKeys.length &&
				initialHtml.includes('class="books-topics"') &&
				!initialHtml.includes('id="notes-book-catalog"'),
		},
		{
			name: "all public books are reachable in the concurrently expanded topics",
			pass:
				(allTopicsOpenHtml.match(expandedTopic) ?? []).length ===
					homeTopicKeys.length &&
				(allTopicsOpenHtml.match(/class="book-entry"/g) ?? []).length >=
					tree.length &&
				tree.every((book) =>
					allTopicsOpenHtml.includes(
						`aria-label="打开《${renderToStaticMarkup(book.title)}》"`,
					),
				),
		},
		{
			name: "reading uses one catalog scoped to the current book at every width",
			pass:
				(notesPageSource.match(/<SidebarCatalog\b/g) ?? []).length === 1 &&
				notesPageSource.includes("book={currentBook}") &&
				Boolean(scopedCatalogFile) &&
				scopedCatalogHtml.includes('aria-current="page"') &&
				scopedCatalogHtml.includes(renderToStaticMarkup(notes.notesIndex.notesByFile[scopedCatalogFile]?.title)) &&
				tree.every((root) =>
					root === scopedCatalogBook || !scopedCatalogHtml.includes(`>${renderToStaticMarkup(root.title)}<`),
				),
		},
		{
			name: "the reading ring follows fractional page scroll within a section",
			pass:
				getPageScrollProgress(0, 8000) === 0 &&
				getPageScrollProgress(1000, 8000) === 12.5 &&
				getPageScrollProgress(1001, 8000) === 12.5125 &&
				getPageScrollProgress(4000, 8000) === 50 &&
				getPageScrollProgress(8000, 8000) === 100,
		},
		{
			name: "the reading ring stays in range on short pages and during overscroll",
			pass:
				getPageScrollProgress(0, 0) === 0 &&
				getPageScrollProgress(-12, 8000) === 0 &&
				getPageScrollProgress(8012, 8000) === 100,
		},
		{
			name: "the section outline follows a visible subsection in the upper third",
			pass:
				getActiveSectionAnchor(sectionHeadings, {
					viewportHeight: 990,
					readingLine: 173,
				}) === "decision",
		},
		{
			name: "the reading layout reserves columns for its catalog and outline",
			pass:
				/\.notes-reader-start\s*\{[^}]*grid-column:\s*1\b/.test(catalogLayout?.[2] ?? "") &&
				/\.notes-reader-article\s*\{[^}]*grid-column:\s*2\b/.test(catalogLayout?.[2] ?? "") &&
				/\.notes-reader-end\s*\{[^}]*grid-column:\s*3\b/.test(outlineLayout?.[2] ?? ""),
		},
		{
			name: "compact controls yield to the corresponding rail at the same breakpoint",
			pass:
				Number(catalogLayout?.[1]) < Number(outlineLayout?.[1]) &&
				/\.notes-catalog-trigger\s*\{\s*display:\s*none/.test(catalogLayout?.[2] ?? "") &&
				/\.notes-book-catalog\.notes-reader-panel\s*\{[^}]*display:\s*flex/.test(catalogLayout?.[2] ?? "") &&
				/\.notes-section-trigger\s*\{\s*display:\s*none/.test(outlineLayout?.[2] ?? "") &&
				/\.notes-section-outline\.notes-reader-panel\s*\{[^}]*display:\s*block/.test(outlineLayout?.[2] ?? ""),
		},
		{
			name: "the catalog starts collapsed instead of opening an arbitrary first category",
			pass: notes.getInitialExpandedKeys().size === 0,
		},
		{
			name: "private underscore directories stay out of the public catalog",
			pass: allDirectories.every((node) =>
				node.key.split("/").every((segment) => !segment.startsWith("_")),
			),
		},
		{
			name: "directories without index pages receive readable fallback labels",
			pass: rawFallbackDirectories.length === 0,
		},
		{
			name: "numbered sibling notes follow their effective order sequence",
			pass: numberedSiblingOrderMismatches.length === 0,
		},
		{
			name: "articles declared as appendices belong to an appendix sidebar group",
			pass: declaredAppendixPlacementMismatches.length === 0,
		},
		{
			name: "appendix directories follow their related chapter articles",
			pass: appendixPlacementMismatches.length === 0,
		},
		{
			name: "appendix directories use the concise sidebar title",
			pass: appendixTitleMismatches.length === 0,
		},
		{
			name: "rendered appendix groups preserve the mixed sidebar order",
			pass: appendixRenderOrderMismatches.length === 0,
		},
		{
			name: "rendered appendix groups are indented beneath related articles",
			pass: appendixRenderIndentMismatches.length === 0,
		},
		{
			name: "expanded branches are not clipped by a fixed height ceiling",
			pass: !scopedCatalogHtml.includes("max-height:800px"),
		},
		{
			name: "the notes entry animation has no artificial 150ms wait",
			pass: !initialHtml.includes("animation-delay:150ms"),
		},
		{
			name: "branch feedback animates real content height without a fixed ceiling",
			pass:
				sidebarCss.includes("grid-template-rows: 0fr") &&
				sidebarCss.includes("grid-template-rows: 1fr") &&
				!sidebarCss.includes("max-height: 800px"),
		},
		{
			name: "closing branches unmount after their transition",
			pass:
				notesPageSource.includes(
					'event.propertyName !== "grid-template-rows"',
				) && notesPageSource.includes("setMounted(false)"),
		},
		{
			name: "branch feedback respects reduced-motion preferences",
			pass:
				sidebarCss.includes("@media (prefers-reduced-motion: reduce)") &&
				sidebarCss.includes(".notes-sidebar-chevron"),
		},
		{
			name: "the top bar search follows the global theme transition",
			pass: /\.notes-search-toggle,\s*\.books-search::before,\s*\.books-search input\s*\{[^}]*background-color 300ms ease-out/.test(notesHomeCss),
		},
		{
			name: "search expands from a compact icon when space is limited",
			pass:
				notesHomeSource.includes("mount.clientWidth < 16 * rem") &&
				notesHomeSource.includes('className="notes-search-toggle"') &&
				/\.notes-nav-search\[data-compact="true"\] \.notes-search-panel\s*\{[^}]*position:\s*absolute;[^}]*inset-block-start:\s*calc\(100% \+ \.25rem\)/.test(notesHomeCss),
		},
		{
			name: "one search query mounts exactly one result surface",
			pass: searchResultSurfaceCount === 1,
		},
		{
			name: "every search match is available when more than eight notes match",
			pass: manyMatches.every(({ file }) =>
				manyMatchesHtml.includes(`data-notes-search-result="${file}"`),
			),
		},
		{
			name: "overlapping title and full-text matches mount one result row",
			pass: !sampleFile || sampleSearchResultOccurrences === 1,
		},
		{
			name: "selecting a search result allows the input to lose native focus",
			pass:
				sampleSearchResultOccurrences === 1 &&
				searchResultUsesNativeFocus,
		},
	];

	console.log(
		JSON.stringify(
			{
				fixture: {
					indexedDirectory: indexedDirectory.key,
					indexFile: indexedDirectory.indexFile,
					otherFile: fileInAnotherBranch?.file,
				},
				catalog: {
					topLevelDirectories: tree.length,
					cppPublicArticles: cppRoot.noteCount,
					directories: allDirectories.length,
					files: allFiles.length,
					indexLoadMs: Number(indexLoadMs.toFixed(1)),
					initialRenderMs: Number(initialRenderMs.toFixed(1)),
					initialHtmlBytes: Buffer.byteLength(initialHtml),
					searchResultSurfaceCount,
					sampleSearchResultOccurrences,
					searchResultButtonFound: sampleSearchResultOccurrences > 0,
					searchResultUsesNativeFocus,
					topLevel: tree.map((node) => ({
						key: node.key,
						title: node.title,
						noteCount: node.noteCount,
					})),
				},
				layout: {
					catalogBreakpointRem: Number(catalogLayout?.[1]),
					outlineBreakpointRem: Number(outlineLayout?.[1]),
				},
				numberedSiblingOrderMismatches,
				declaredAppendices: declaredAppendices.size,
				declaredAppendixPlacementMismatches,
				appendixTitleMismatches,
				appendixPlacementMismatches,
				appendixRender: {
					directories: appendixRenderPositions.length,
					orderMismatches: appendixRenderOrderMismatches,
					indentMismatches: appendixRenderIndentMismatches,
				},
			},
			null,
			2,
		),
	);

	for (const check of checks) {
		console.log(`${check.pass ? "PASS" : "FAIL"} ${check.name}`);
	}

	if (checks.some((check) => !check.pass)) process.exitCode = 1;
} finally {
	await vite.close();
}
