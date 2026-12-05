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

function findElement(node, predicate) {
	if (Array.isArray(node)) {
		for (const child of node) {
			const match = findElement(child, predicate);
			if (match) return match;
		}
		return null;
	}
	if (!React.isValidElement(node)) return null;
	if (predicate(node)) return node;
	return findElement(node.props.children, predicate);
}

function usesGlobalThemeTransition(element) {
	const classes = new Set(
		String(element?.props.className ?? "")
			.split(/\s+/)
			.filter(Boolean),
	);
	return (
		classes.has("motion-safe:transition-colors") &&
		classes.has("motion-safe:duration-300") &&
		classes.has("motion-safe:ease-out") &&
		!classes.has("transition-all") &&
		!classes.has("duration-200")
	);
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
	const [sidebarCss, notesPageSource, layoutCss] = await Promise.all([
		readFile(new URL("../src/index.css", import.meta.url), "utf8"),
		readFile(new URL("../src/pages/notes.tsx", import.meta.url), "utf8"),
		readFile(
			new URL("../src/pages/notes-reading.css", import.meta.url),
			"utf8",
		),
	]);
	const loadStarted = performance.now();
	const notes = await vite.ssrLoadModule("/src/notes/index.ts");
	const indexLoadMs = performance.now() - loadStarted;
	const [{ default: NotesPage, SidebarCatalog }, { getTheme }, sidebarState] =
		await Promise.all([
			vite.ssrLoadModule("/src/pages/notes.tsx"),
			vite.ssrLoadModule("/src/themes.ts"),
			vite.ssrLoadModule("/src/notes/sidebar-state.ts"),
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
			onNavigate: () => {},
		}),
	);
	const searchQuery = sampleFile?.title ?? "C++";
	const searchCatalogProps = {
		theme: getTheme("ocean", "light"),
		searchQuery,
		searchFocused: true,
		suggestions: notes.getSuggestions(searchQuery),
		searchResults: sampleSearchResults,
		searchLoading: false,
		expandedKeys: new Set(),
		selectedFile: null,
		onSearchQueryChange: () => {},
		onSearchFocusedChange: () => {},
		onToggle: () => {},
		onOpen: () => {},
		onPrefetch: () => {},
	};
	const searchCatalogHtml = renderToStaticMarkup(
		React.createElement(SidebarCatalog, searchCatalogProps),
	);
	const manyMatches = Array.from({ length: 12 }, (_, index) => ({
		file: `./search-fixture/${index}.md`,
		title: `搜索结果 ${index + 1}`,
		date: "",
		category: "测试",
	}));
	const manyMatchesHtml = renderToStaticMarkup(
		React.createElement(SidebarCatalog, {
			...searchCatalogProps,
			suggestions: [],
			searchResults: manyMatches,
		}),
	);
	const searchCatalogTree = SidebarCatalog(searchCatalogProps);
	const searchHeader = findElement(
		searchCatalogTree,
		(element) => element.props["data-notes-search-header"] === "true",
	);
	const searchInput = findElement(
		searchCatalogTree,
		(element) => element.props["aria-label"] === "搜索笔记",
	);
	const searchResultButton = findElement(
		searchCatalogTree,
		(element) => element.props["data-notes-search-result"] === sampleFile?.file,
	);
	let searchResultMouseDownPrevented = false;
	searchResultButton?.props.onMouseDown?.({
		preventDefault: () => {
			searchResultMouseDownPrevented = true;
		},
	});
	const searchResultSurfaceCount = (
		searchCatalogHtml.match(/data-notes-search-results=/g) ?? []
	).length;
	const sampleSearchResultOccurrences = sampleFile
		? searchCatalogHtml.split(`data-notes-search-result="${sampleFile.file}"`)
				.length - 1
		: 0;
	const initialRenderMs = performance.now() - renderStarted;
	const mountedCatalogs = (
		initialHtml.match(/data-notes-search-header=/g) ?? []
	).length;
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
	const appendixRenderDirectory = appendixDirectories.find((directory) =>
		sidebarPathsByFile.get(directory.indexFile)?.some((node) => node.isGroup),
	);
	const appendixPath =
		sidebarPathsByFile.get(appendixRenderDirectory?.indexFile) ?? [];
	const appendixSubject = appendixPath[0];
	const appendixRenderParent = appendixPath.at(-2);
	const appendixRenderPositions = appendixDirectories.map((directory) => {
		const parentKey = directory.key.split("/").slice(0, -1).join("/");
		const parent = allDirectories.find((node) => node.key === parentKey);
		const target = parent?.children.find(
			(child) => !("key" in child) && child.file === directory.sidebarAfter,
		);
		const html = renderToStaticMarkup(
			React.createElement(SidebarCatalog, {
				...searchCatalogProps,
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
	const cppGroups = cppRoot?.children.filter((node) => "key" in node) ?? [];
	const cppChapters = cppGroups.flatMap((group) => group.children);
	const expectedChapterKeys = Object.keys(notes.notesIndex.notesByFile)
		.filter((file) => /^\.\/cpp\/\d+-[^/]+\/_index\.md$/.test(file))
		.map((file) => file.slice(2, -"/_index.md".length))
		.sort();
	const cppIndex = await notes.loadNote("./cpp/_index.md");
	if (!cppRoot || !cppIndex) throw new Error("Missing public C++ index");
	const cppIntro = allDirectories.find((node) => node.key === "cpp/01-introduction");
	const cppIntroSource = noteSources.get(cppIntro?.indexFile) ?? "";
	const introFilenames = ["01-birth-of-cpp.md", "02-cpp-in-the-real-world.md"];
	const cppPrivatePrefixes = ["./cpp/_drafts/", "./_shelved/cpp/"];
	const isPrivateCppFile = (file) =>
		cppPrivatePrefixes.some((prefix) => file.startsWith(prefix));
	const privateCppPages = [
		["./cpp/_drafts/book-outline.md", "_drafts/book-outline.md"],
		["./_shelved/cpp/_index.md", "../_shelved/cpp/_index.md"],
	];
	const privateCppNotes = await Promise.all(
		privateCppPages.map(([file]) => notes.loadNote(file)),
	);
	const overviewGroupTitles = [...cppIndex.content.matchAll(/^## (.+)$/gm)].map(
		(match) => match[1],
	);
	const cppGroupCatalogHtml = renderToStaticMarkup(
		React.createElement(SidebarCatalog, {
			...searchCatalogProps,
			searchQuery: "",
			searchFocused: false,
			suggestions: [],
			searchResults: [],
			expandedKeys: new Set(["cpp"]),
		}),
	);
	const appendixArticle = appendixRenderDirectory?.children.find(
		(child) => !("key" in child),
	);
	if (!appendixArticle || !appendixSubject?.indexFile || !appendixRenderParent?.indexFile) {
		throw new Error("Fixture requires a grouped book with a nested appendix");
	}
	const appendixAncestorKeys = appendixPath.map((node) => node.key);
	const appendixExpanded = notes.expandedKeysForFile(appendixArticle.file);
	const chapterIndexExpanded = notes.expandedKeysForFile(
		appendixRenderParent.indexFile,
	);
	const previouslyExpanded = new Set(
		allDirectories
			.filter((node) => node.children.length && !appendixAncestorKeys.includes(node.key))
			.slice(0, 2)
			.map((node) => node.key),
	);
	const revealedAppendix = sidebarState.revealFileInExpandedKeys(
		previouslyExpanded,
		appendixArticle.file,
	);
	const [loadedAppendix, loadedChapterIndex, appendixSearchResults] =
		await Promise.all([
			notes.loadNote(appendixArticle.file),
			notes.loadNote(appendixRenderParent.indexFile),
			notes.searchNotes(appendixArticle.title),
		]);
	const appendixSearchResult = appendixSearchResults.find(
		(result) => result.file === appendixArticle.file,
	);
	const chapterLink = notes.resolveNoteHref(
		`${appendixRenderParent.key.slice(appendixSubject.key.length + 1)}/_index.md`,
		appendixSubject.indexFile,
	);
	const appendixLink = notes.resolveNoteHref(
		`deep-dives/${appendixArticle.filename}`,
		appendixRenderParent.indexFile,
	);
	const { parseSidebarGroups } = await vite.ssrLoadModule(
		"/scripts/notes-manifest-plugin.ts",
	);
	const parsedGroups = parseSidebarGroups(
		"## First part\n2. [Second](02-second/_index.md)\n1. [First](01-first/_index.md)\n## Next part\n- [Third](03-third/_index.md)",
		"./cpp/_index.md",
	);
	const nestedGroups = parseSidebarGroups(
		"## Main\n### First\n- [A](01-a/_index.md)\n### Next\n- [B](02-b/_index.md)\n## Reference\n- [Containers](reference-containers/_index.md)",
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
	];
	const invalidGroupChecks = invalidGroupFixtures.map(([name, body]) => {
		let rejected = false;
		try {
			parseSidebarGroups(body, "./cpp/_index.md");
		} catch {
			rejected = true;
		}
		return { name: `sidebar grouping rejects ${name}`, pass: rejected };
	});
	const pythonRoot = tree.find((node) => node.key === "python");
	const pythonIndex = await notes.loadNote("./python/_index.md");
	if (!pythonRoot || !pythonIndex) {
		throw new Error("Fixture requires a public Python book and overview");
	}
	const pythonGroups = pythonRoot.children.filter((node) => "key" in node);
	const pythonChapters = pythonGroups.flatMap((group) => group.children);
	const pythonOverviewTitles = [
		...pythonIndex.content.matchAll(/^## (.+)$/gm),
	].map((match) => match[1]);
	const pythonDeclaredGroups = parseSidebarGroups(
		pythonIndex.content,
		pythonIndex.file,
	);
	const pythonPhysicalChapterKeys = Object.keys(notes.notesIndex.notesByFile)
		.filter((file) => /^\.\/python\/[^/_][^/]*\/_index\.md$/.test(file))
		.map((file) => file.slice(2, -"/_index.md".length))
		.sort();
	const pythonGroupCatalogHtml = renderToStaticMarkup(
		React.createElement(SidebarCatalog, {
			...searchCatalogProps,
			searchQuery: "",
			searchFocused: false,
			suggestions: [],
			searchResults: [],
			expandedKeys: new Set([pythonRoot.key]),
		}),
	);
	const pythonPaths = sidebarNotePaths(pythonRoot);
	const pythonArticles = pythonPaths.filter(
		({ file }) => !file.endsWith("/_index.md"),
	);
	const pythonLoadedNotes = await Promise.all(
		pythonPaths.map(({ file }) => notes.loadNote(file)),
	);
	const pythonSearchResults = await Promise.all(
		pythonArticles.map(async ({ file }) => {
			const results = await notes.searchNotes(
				notes.notesIndex.notesByFile[file].title,
			);
			return results.find((result) => result.file === file);
		}),
	);
	const pythonPrivatePrefix = "./python/_guidelines/";
	const pythonPrivateFile = `${pythonPrivatePrefix}book-structure.md`;
	const loadedPythonPrivateNote = await notes.loadNote(pythonPrivateFile);
	const desktopQuery = /const desktopLayoutQuery = "([^"]+)"/.exec(
		notesPageSource,
	)?.[1];
	const pageNavigationMatches = tree.every((subject) => {
		const pages = sidebarNotePaths(subject);
		return pages.every(({ file }, index) => {
			const nav = notes.getNoteNavigation(file);
			return (
				nav.previous?.file === pages[index - 1]?.file &&
				nav.next?.file === pages[index + 1]?.file &&
				nav.trail.every(
					(part) =>
						!part.file ||
						(part.file !== file && notes.notesIndex.notesByFile[part.file]),
				)
			);
		});
	});

	const checks = [
		{
			name: "every public directory overview is reachable, including categories without articles",
			pass: publicDirectoryIndexes.every((file) =>
				reachableDirectoryIndexes.has(file),
			),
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
						title: "Reference",
						directories: ["cpp/reference-containers"],
					},
				]),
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
			name: "C++ planning and archived pages stay out of the catalog, search, loading and links",
			pass:
				Object.keys(notes.notesIndex.notesByFile).every((file) => !isPrivateCppFile(file)) &&
				searchEntries.every(({ file }) => !isPrivateCppFile(file)) &&
				privateCppNotes.every((note) => note === null) &&
				privateCppPages.every(([, href]) => notes.resolveNoteHref(href, cppIndex.file) === null),
		},
		{
			name: "C++ parts match the overview headings without separate index pages",
			pass:
				overviewGroupTitles.length > 0 &&
				cppRoot.children.length === overviewGroupTitles.length &&
				cppGroups.length === overviewGroupTitles.length &&
				cppGroups.every(
					(group, index) =>
						group.isGroup === true &&
						!group.indexFile &&
						group.title === overviewGroupTitles[index],
				),
		},
		{
			name: "grouping preserves every physical C++ chapter exactly once in order",
			pass:
				cppChapters.length === expectedChapterKeys.length &&
				cppChapters.every(
					(chapter, index) =>
						chapter.key === expectedChapterKeys[index] &&
						chapter.indexFile === `./${expectedChapterKeys[index]}/_index.md`,
				),
		},
		{
			name: "part counts retain their chapters' public article totals",
			pass:
				cppGroups.every(
					(group) =>
						group.noteCount ===
						group.children.reduce((total, child) => total + child.noteCount, 0),
				) &&
				cppRoot.noteCount ===
					cppGroups.reduce((total, group) => total + group.noteCount, 0),
		},
		{
			name: "opening only C++ mounts part rows while chapters remain collapsed",
			pass:
				cppGroups.every((group) => cppGroupCatalogHtml.includes(group.title)) &&
				cppChapters.every(
					(chapter) => !cppGroupCatalogHtml.includes(chapter.title),
				),
		},
		{
			name: "opening a nested appendix reveals its part and every real ancestor",
			pass:
				appendixExpanded.size === appendixAncestorKeys.length &&
				appendixAncestorKeys.every((key) => appendixExpanded.has(key)),
		},
		{
			name: "opening a chapter overview reveals its containing part",
			pass:
				chapterIndexExpanded.size === appendixAncestorKeys.length - 1 &&
				appendixAncestorKeys
					.slice(0, -1)
					.every((key) => chapterIndexExpanded.has(key)),
		},
		{
			name: "revealing a grouped appendix preserves other manually expanded branches",
			pass:
				previouslyExpanded.size > 0 &&
				[...previouslyExpanded, ...appendixAncestorKeys].every((key) =>
					revealedAppendix.has(key),
				),
		},
		{
			name: "grouped chapter indexes and deep articles keep their lazy-loading paths",
			pass:
				loadedAppendix?.file === appendixArticle.file &&
				typeof loadedAppendix.content === "string" &&
				loadedChapterIndex?.file === appendixRenderParent.indexFile &&
				typeof loadedChapterIndex.content === "string",
		},
		{
			name: "overview and appendix links still resolve through physical chapter paths",
			pass:
				chapterLink?.file === appendixRenderParent.indexFile &&
				appendixLink?.file === appendixArticle.file,
		},
		{
			name: "search results include the part between subject and chapter",
			pass:
				appendixSearchResult?.category ===
				appendixPath.map((node) => node.title).join(" › "),
		},
		{
			name: "sidebar grouping reads heading and link order from Markdown",
			pass:
				JSON.stringify(parsedGroups) ===
				JSON.stringify([
					{
						title: "First part",
						directories: ["cpp/02-second", "cpp/01-first"],
					},
					{ title: "Next part", directories: ["cpp/03-third"] },
				]),
		},
		{
			name: "Python parts match the overview headings without separate index pages",
			pass:
				pythonOverviewTitles.length > 0 &&
				pythonRoot.children.length === pythonOverviewTitles.length &&
				pythonGroups.length === pythonOverviewTitles.length &&
				pythonGroups.every(
					(group, index) =>
						group.isGroup === true &&
						!group.indexFile &&
						group.title === pythonOverviewTitles[index],
				),
		},
		{
			name: "Python grouping preserves each physical chapter once in declared order",
			pass:
				JSON.stringify(pythonChapters.map((chapter) => chapter.key).sort()) ===
					JSON.stringify(pythonPhysicalChapterKeys) &&
				pythonGroups.every(
					(group, index) =>
						JSON.stringify(group.children.map((chapter) => chapter.key)) ===
							JSON.stringify(pythonDeclaredGroups[index]?.directories) &&
						group.children.every(
							(chapter) => chapter.indexFile === `./${chapter.key}/_index.md`,
						),
				),
		},
		{
			name: "Python part counts retain their chapters' public article totals",
			pass:
				pythonArticles.length > 0 &&
				pythonRoot.noteCount === pythonArticles.length &&
				pythonGroups.every(
					(group) =>
						group.noteCount ===
						group.children.reduce(
							(total, chapter) => total + chapter.noteCount,
							0,
						),
				),
		},
		{
			name: "opening only Python mounts part rows while chapters remain collapsed",
			pass:
				pythonGroups.every((group) =>
					pythonGroupCatalogHtml.includes(group.title),
				) &&
				pythonChapters.every(
					(chapter) => !pythonGroupCatalogHtml.includes(chapter.title),
				),
		},
		{
			name: "Python overviews and articles retain metadata-only entries and lazy bodies",
			pass: pythonLoadedNotes.every(
				(note, index) =>
					note?.file === pythonPaths[index].file &&
					typeof note.content === "string" &&
					!("content" in notes.notesIndex.notesByFile[note.file]),
			),
		},
		{
			name: "Python note links resolve through their physical paths",
			pass: pythonPaths.every(
				({ file }) =>
					notes.resolveNoteHref(
						file.slice("./python/".length),
						pythonIndex.file,
					)?.file === file,
			),
		},
		{
			name: "opening Python notes reveals the part and every real ancestor",
			pass: pythonPaths.every(
				({ file, path }) =>
					JSON.stringify([...notes.expandedKeysForFile(file)]) ===
					JSON.stringify(path.map((node) => node.key)),
			),
		},
		{
			name: "revealing Python notes preserves other manually expanded branches",
			pass: pythonPaths.every(({ file, path }) => {
				const revealed = sidebarState.revealFileInExpandedKeys(
					new Set([cppRoot.key]),
					file,
				);
				return [cppRoot.key, ...path.map((node) => node.key)].every((key) =>
					revealed.has(key),
				);
			}),
		},
		{
			name: "Python search categories follow the part and physical chapter path",
			pass: pythonArticles.every(
				({ path }, index) =>
					pythonSearchResults[index]?.category ===
					path.map((node) => node.title).join(" › "),
			),
		},
		{
			name: "Python guidelines stay out of public metadata, search, loading and links",
			pass:
				Object.keys(notes.notesIndex.notesByFile).every(
					(file) => !file.startsWith(pythonPrivatePrefix),
				) &&
				searchEntries.every(
					({ file }) => !file.startsWith(pythonPrivatePrefix),
				) &&
				loadedPythonPrivateNote === null &&
				notes.resolveNoteHref(
					"_guidelines/book-structure.md",
					pythonIndex.file,
				) === null,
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
				!initialHtml.includes(fileInAnotherBranch.title),
		},
		{
			name: "the closed mobile catalog is not mounted beside the desktop catalog",
			pass: mountedCatalogs === 1,
		},
		{
			name: "the catalog and section list have dedicated tracks beside the reading column",
			pass:
				initialHtml.includes('class="notes-catalog-rail"') &&
				layoutCss.includes("minmax(0, 66rem)") &&
				layoutCss.includes(".notes-section-rail"),
		},
		{
			name: "compact navigation switches at the reading grid breakpoint",
			pass:
				Boolean(desktopQuery && layoutCss.includes(`@media ${desktopQuery}`)) &&
				notesPageSource.includes('"notes-compact-nav"'),
		},
		{
			name: "previous and next follow the rendered outline within each subject",
			pass: pageNavigationMatches,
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
			pass:
				declaredAppendices.size > 0 &&
				declaredAppendixPlacementMismatches.length === 0,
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
			pass:
				appendixRenderPositions.length > 0 &&
				appendixRenderOrderMismatches.length === 0,
		},
		{
			name: "rendered appendix groups are indented beneath related articles",
			pass:
				appendixRenderPositions.length > 0 &&
				appendixRenderIndentMismatches.length === 0,
		},
		{
			name: "expanded branches are not clipped by a fixed height ceiling",
			pass: !initialHtml.includes("max-height:800px"),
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
			name: "the sticky search background follows the global theme transition",
			pass: usesGlobalThemeTransition(searchHeader),
		},
		{
			name: "the search field follows the global theme transition",
			pass: usesGlobalThemeTransition(searchInput),
		},
		{
			name: "the shared search header stays pinned above deep catalog branches",
			pass:
				initialHtml.includes('data-notes-search-header="true"') &&
				sidebarCss.includes(".notes-sidebar-search-header") &&
				sidebarCss.includes("position: sticky") &&
				/\.notes-sidebar-search-header\s*\{[^}]*top: 0;/.test(sidebarCss) &&
				layoutCss.includes(".notes-compact-panel"),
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
			pass: Boolean(searchResultButton) && !searchResultMouseDownPrevented,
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
					cppParts: cppGroups.length,
					cppChapters: cppChapters.length,
					directories: allDirectories.length,
					files: allFiles.length,
					indexLoadMs: Number(indexLoadMs.toFixed(1)),
					initialRenderMs: Number(initialRenderMs.toFixed(1)),
					initialHtmlBytes: Buffer.byteLength(initialHtml),
					searchResultSurfaceCount,
					sampleSearchResultOccurrences,
					searchResultButtonFound: Boolean(searchResultButton),
					searchResultMouseDownPrevented,
					mountedCatalogs,
					topLevel: tree.map((node) => ({
						key: node.key,
						title: node.title,
						noteCount: node.noteCount,
					})),
				},
				layout: { desktopQuery, pageNavigationMatches },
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
