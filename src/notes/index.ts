import noteManifest, {
	noteBodyLoaders,
	noteDraftPreviews,
} from "virtual:notes-manifest";
import type { NoteBody } from "../note-markdown";

const WIKI_FILE = "./wiki.md";
const INDEX_FILE_SUFFIX = "/_index.md";
const DIRECTORY_LABELS: Record<string, string> = {
	books: "书籍",
	cpp: "C++",
	math: "数学",
	philosophy: "哲学",
	robotics: "机器人",
	ros2: "ROS 2",
};

interface NoteMetadata {
	file: string;
	title: string;
	date: string;
	order?: number;
	sidebarAfter?: string;
	sidebarGroups?: (typeof noteManifest)[number]["sidebarGroups"];
}

export type NoteContent = NoteMetadata & NoteBody;

export interface NestedFileNode {
	title: string;
	date: string;
	order?: number;
	file: string;
	filename: string;
}

export interface NestedTreeNode {
	key: string;
	title: string;
	noteCount: number;
	children: (NestedTreeNode | NestedFileNode)[];
	isDir: true;
	isGroup?: true;
	indexFile?: string;
	sidebarAfter?: string;
}

export interface SearchResult {
	title: string;
	date: string;
	file: string;
	category: string;
}

export interface NoteSuggestion {
	title: string;
	file: string;
}

export interface NoteLinkTarget {
	file: string;
	anchor: string | null;
	isWiki: boolean;
}

interface DirectoryBuilder {
	key: string;
	title: string;
	dirs: Record<string, DirectoryBuilder>;
	files: NestedFileNode[];
}

interface NotesIndex {
	sidebarTree: NestedTreeNode[];
	notesByFile: Record<string, NoteMetadata>;
	directoryTitles: Record<string, string>;
	ancestorKeysByFile: Record<string, string[]>;
	readingOrder: Record<string, string[]>;
	visibleFiles: string[];
	isEmpty: boolean;
}

function fallbackTitle(file: string): string {
	const parts = file.replace(/^\.\//, "").replace(/\.md$/, "").split("/");
	return parts[parts.length - 1] || "Untitled";
}

function fileName(file: string): string {
	return file.replace(/^.*\//, "");
}

function isIndexFile(file: string): boolean {
	return file.endsWith(INDEX_FILE_SUFFIX);
}

function normalizeFileKey(file: string): string {
	const normalized = file.replace(/\\/g, "/").replace(/^\/+/, "");
	return normalized.startsWith("./") ? normalized : `./${normalized}`;
}

function fallbackDirectoryTitle(segment: string): string {
	if (DIRECTORY_LABELS[segment.toLowerCase()]) {
		return DIRECTORY_LABELS[segment.toLowerCase()];
	}

	return segment
		.replace(/[-_]+/g, " ")
		.replace(/\b[a-z]/g, (character) => character.toUpperCase());
}

function directoryKeyForIndexFile(file: string): string {
	return file.replace(/^\.\//, "").replace(/\/_index\.md$/, "");
}

function directoryKeyForFile(file: string): string {
	const parts = normalizeFileKey(file).replace(/^\.\//, "").split("/");
	return parts.length > 1 ? parts.slice(0, -1).join("/") : "";
}

function resolveSidebarAfter(
	indexFile: string,
	relativeTarget: string,
): string {
	const target = relativeTarget.trim().replace(/\\/g, "/");
	if (
		!target ||
		target.startsWith("/") ||
		/^[a-z][a-z\d+.-]*:/i.test(target) ||
		/[?#]/.test(target)
	) {
		throw new Error(
			`Invalid sidebarAfter "${relativeTarget}" in "${indexFile}": expected a relative Markdown path`,
		);
	}

	const segments = directoryKeyForFile(indexFile).split("/").filter(Boolean);
	for (const segment of target.split("/")) {
		if (!segment || segment === ".") continue;
		if (segment === "..") {
			if (segments.length === 0) {
				throw new Error(
					`Invalid sidebarAfter "${relativeTarget}" in "${indexFile}": target escapes src/notes`,
				);
			}
			segments.pop();
			continue;
		}
		segments.push(segment);
	}

	const resolved = normalizeFileKey(segments.join("/"));
	if (!resolved.endsWith(".md")) {
		throw new Error(
			`Invalid sidebarAfter "${relativeTarget}" in "${indexFile}": target must be a Markdown file`,
		);
	}
	return resolved;
}

function extractPrefix(file: string): number {
	const m = fileName(file).match(/^(\d+)/);
	return m ? Number.parseInt(m[1], 10) : Number.POSITIVE_INFINITY;
}

function compareFiles(a: NestedFileNode, b: NestedFileNode): number {
	const aOrder = a.order ?? extractPrefix(a.file);
	const bOrder = b.order ?? extractPrefix(b.file);
	if (aOrder !== bOrder) return aOrder - bOrder;
	if (a.date && b.date) return b.date.localeCompare(a.date);
	return a.title.localeCompare(b.title);
}

const directoryCollator = new Intl.Collator("en", {
	numeric: true,
	sensitivity: "base",
});

function compareDirectories(a: NestedTreeNode, b: NestedTreeNode): number {
	const aParts = a.key.split("/");
	const bParts = b.key.split("/");
	const aSegment = aParts[aParts.length - 1] ?? a.key;
	const bSegment = bParts[bParts.length - 1] ?? b.key;
	return directoryCollator.compare(aSegment, bSegment);
}

function mergeSidebarChildren(
	directoryKey: string,
	dirChildren: NestedTreeNode[],
	fileChildren: NestedFileNode[],
): (NestedTreeNode | NestedFileNode)[] {
	const unpositionedDirectories: NestedTreeNode[] = [];
	const directoriesAfterFile = new Map<string, NestedTreeNode[]>();

	for (const directory of dirChildren) {
		if (!directory.sidebarAfter) {
			unpositionedDirectories.push(directory);
			continue;
		}
		if (!fileChildren.some((file) => file.file === directory.sidebarAfter)) {
			throw new Error(
				`Invalid sidebarAfter in "${directory.indexFile ?? directory.key}": "${directory.sidebarAfter}" is not a direct article of "${directoryKey}"`,
			);
		}
		const positioned = directoriesAfterFile.get(directory.sidebarAfter) ?? [];
		positioned.push(directory);
		directoriesAfterFile.set(directory.sidebarAfter, positioned);
	}

	const children: (NestedTreeNode | NestedFileNode)[] = [
		...unpositionedDirectories,
	];
	for (const file of fileChildren) {
		children.push(file);
		children.push(...(directoriesAfterFile.get(file.file) ?? []));
	}
	return children;
}

function groupSidebarDirectories(
	directoryKey: string,
	groups: NonNullable<NoteMetadata["sidebarGroups"]>,
	directories: NestedTreeNode[],
): NestedTreeNode[] {
	const remaining = new Map(
		directories.map((directory) => [directory.key, directory]),
	);
	function toGroup(group: (typeof groups)[number]): NestedTreeNode {
		const children = group.groups?.length
			? group.groups.map(toGroup)
			: group.directories.map((key) => {
					const directory = remaining.get(key);
					if (!directory?.indexFile || directory.sidebarAfter) {
						throw new Error(
							`Invalid sidebar group in ${directoryKey}: ${key} must be an unassigned direct child directory with an index`,
						);
					}
					remaining.delete(key);
					return directory;
				});
		return {
			key: `${directoryKey}/@group-${children[0].key.slice(directoryKey.length + 1)}`,
			title: group.title,
			noteCount: children.reduce((total, child) => total + child.noteCount, 0),
			children,
			isDir: true,
			isGroup: true,
		};
	}
	const grouped = groups.map(toGroup);
	if (remaining.size) {
		throw new Error(
			`Ungrouped sidebar directories in ${directoryKey}: ${[...remaining.keys()].join(", ")}`,
		);
	}
	return grouped;
}

function buildNotesIndex(): NotesIndex {
	const notesByFile: Record<string, NoteMetadata> = {};
	const directoryIndexes: Record<string, string> = {};
	const directoryTitles: Record<string, string> = {};
	const visibleFiles: string[] = [];
	const root: DirectoryBuilder = { key: "", title: "", dirs: {}, files: [] };

	for (const manifestRecord of noteManifest) {
		const file = normalizeFileKey(manifestRecord.file);
		const title = manifestRecord.title || fallbackTitle(file);
		notesByFile[file] = {
			file,
			title,
			date: manifestRecord.date,
			order: manifestRecord.order,
			sidebarAfter: manifestRecord.sidebarAfter,
			sidebarGroups: manifestRecord.sidebarGroups,
		};

		if (file === WIKI_FILE) continue;

		const parts = file.replace(/^\.\//, "").split("/");
		let current = root;
		for (let i = 0; i < parts.length - 1; i++) {
			const key = parts.slice(0, i + 1).join("/");
			if (!current.dirs[key]) {
				current.dirs[key] = {
					key,
					title: fallbackDirectoryTitle(parts[i]),
					dirs: {},
					files: [],
				};
			}
			current = current.dirs[key];
		}
		if (isIndexFile(file)) {
			directoryIndexes[directoryKeyForIndexFile(file)] = file;
			continue;
		}

		visibleFiles.push(file);
		current.files.push({
			title,
			date: manifestRecord.date,
			order: manifestRecord.order,
			file,
			filename: fileName(file),
		});
	}

	function toTreeNode(builder: DirectoryBuilder): NestedTreeNode {
		const indexFile = directoryIndexes[builder.key];
		const dirChildren = Object.values(builder.dirs)
			.map(toTreeNode)
			.sort(compareDirectories);
		const fileChildren = [...builder.files].sort(compareFiles);
		const indexMetadata = indexFile ? notesByFile[indexFile] : undefined;
		const title = indexMetadata?.title ?? builder.title;
		const sidebarAfter =
			indexFile && indexMetadata?.sidebarAfter
				? resolveSidebarAfter(indexFile, indexMetadata.sidebarAfter)
				: undefined;
		if (indexMetadata?.sidebarGroups && fileChildren.length) {
			throw new Error(
				`Grouped sidebar index ${indexFile} must contain only child directories`,
			);
		}
		const children = indexMetadata?.sidebarGroups
			? groupSidebarDirectories(
					builder.key,
					indexMetadata.sidebarGroups,
					dirChildren,
				)
			: mergeSidebarChildren(builder.key, dirChildren, fileChildren);

		return {
			key: builder.key,
			title,
			noteCount:
				fileChildren.length +
				dirChildren.reduce((total, child) => total + child.noteCount, 0),
			children,
			isDir: true,
			indexFile,
			sidebarAfter,
		};
	}

	const sidebarTree = Object.values(root.dirs)
		.map(toTreeNode)
		.sort(compareDirectories);

	const ancestorKeysByFile: Record<string, string[]> = {};
	const readingOrder: Record<string, string[]> = {};
	function indexPage(file: string, keys: string[]) {
		ancestorKeysByFile[file] = keys;
		(readingOrder[keys[0]] ??= []).push(file);
	}
	function indexSidebarPaths(nodes: NestedTreeNode[], ancestors: string[]) {
		for (const node of nodes) {
			const keys = [...ancestors, node.key];
			directoryTitles[node.key] = node.title;
			if (node.indexFile) indexPage(node.indexFile, keys);
			for (const child of node.children) {
				if (isDirectoryNode(child)) indexSidebarPaths([child], keys);
				else indexPage(child.file, keys);
			}
		}
	}
	indexSidebarPaths(sidebarTree, []);

	return {
		sidebarTree,
		notesByFile,
		directoryTitles,
		ancestorKeysByFile,
		readingOrder,
		visibleFiles,
		isEmpty: visibleFiles.length === 0 && sidebarTree.length === 0,
	};
}

export const notesIndex = buildNotesIndex();

export function getSidebarTree(): NestedTreeNode[] {
	return notesIndex.sidebarTree;
}

export function getNoteNavigation(file: string) {
	const keys = notesIndex.ancestorKeysByFile[file] ?? [];
	const order = notesIndex.readingOrder[keys[0]] ?? [];
	const position = order.indexOf(file);
	const trail = keys.flatMap((key) => {
		const index = notesIndex.notesByFile[`./${key}/_index.md`];
		return index?.file === file
			? []
			: [{ key, title: notesIndex.directoryTitles[key], file: index?.file }];
	});
	return {
		trail,
		previous:
			position > 0 ? notesIndex.notesByFile[order[position - 1]] : undefined,
		next:
			position >= 0 ? notesIndex.notesByFile[order[position + 1]] : undefined,
	};
}

export function isNotesEmpty(): boolean {
	return notesIndex.isEmpty;
}

export function getInitialExpandedKeys(): Set<string> {
	return new Set();
}

const noteContentCache = new Map<
	string,
	{ promise: Promise<NoteContent>; loaded?: NoteContent }
>();

function noteMetadata(file: string): NoteMetadata | undefined {
	return notesIndex.notesByFile[file] ?? noteDraftPreviews[file];
}

export function loadNote(file: string): Promise<NoteContent | null> {
	const normalizedFile = normalizeFileKey(file);
	const cached = noteContentCache.get(normalizedFile);
	if (cached) return cached.promise;

	const metadata = noteMetadata(normalizedFile);
	const loadBody = noteBodyLoaders[normalizedFile];
	if (!metadata || !loadBody) return Promise.resolve(null);

	const entry: { promise: Promise<NoteContent>; loaded?: NoteContent } = {
		promise: loadBody()
			.then((body) => {
				entry.loaded = { ...metadata, ...body };
				return entry.loaded;
			})
			.catch((error) => {
				noteContentCache.delete(normalizedFile);
				throw error;
			}),
	};
	noteContentCache.set(normalizedFile, entry);
	return entry.promise;
}

export function getLoadedNote(file: string): NoteContent | undefined {
	return noteContentCache.get(normalizeFileKey(file))?.loaded;
}

export function expandedKeysForFile(file: string): Set<string> {
	return new Set(notesIndex.ancestorKeysByFile[normalizeFileKey(file)] ?? []);
}

export function isDirectoryNode(
	node: NestedTreeNode | NestedFileNode,
): node is NestedTreeNode {
	return "key" in node;
}

let searchBodyIndexPromise: Promise<Map<string, string>> | null = null;

function loadSearchBodyIndex(): Promise<Map<string, string>> {
	searchBodyIndexPromise ??= import("virtual:notes-search-index")
		.then(({ default: loadIndex }) => loadIndex())
		.then(
			(entries) =>
				new Map(
					entries.map((entry) => [normalizeFileKey(entry.file), entry.body]),
				),
		)
		.catch((error) => {
			searchBodyIndexPromise = null;
			throw error;
		});
	return searchBodyIndexPromise;
}

export async function searchNotes(query: string): Promise<SearchResult[]> {
	if (!query.trim()) return [];
	const q = query.toLowerCase().trim();
	const results: SearchResult[] = [];
	const searchBodyIndex = await loadSearchBodyIndex();

	for (const file of notesIndex.visibleFiles) {
		const note = notesIndex.notesByFile[file];
		const titleMatch = note.title.toLowerCase().includes(q);
		const bodyMatch = searchBodyIndex.get(file)?.includes(q) ?? false;

		if (titleMatch || bodyMatch) {
			const category =
				notesIndex.ancestorKeysByFile[file]
					?.map((key) => notesIndex.directoryTitles[key])
					.join(" › ") || "其他";
			results.push({
				title: note.title,
				date: note.date,
				file,
				category,
			});
		}
	}

	results.sort((a, b) => {
		const aTitle = a.title.toLowerCase().includes(q);
		const bTitle = b.title.toLowerCase().includes(q);
		if (aTitle && !bTitle) return -1;
		if (!aTitle && bTitle) return 1;
		return a.title.localeCompare(b.title);
	});

	return results;
}

export function getSuggestions(query: string): NoteSuggestion[] {
	if (!query.trim()) return [];
	const q = query.toLowerCase().trim();
	const suggestions: NoteSuggestion[] = [];

	for (const file of notesIndex.visibleFiles) {
		const note = notesIndex.notesByFile[file];
		const title = note.title.toLowerCase();
		let qi = 0;
		for (let ti = 0; ti < title.length && qi < q.length; ti++) {
			if (title[ti] === q[qi]) qi++;
		}
		if (qi === q.length) {
			suggestions.push({ title: note.title, file });
		}
	}

	return suggestions.slice(0, 10);
}

function safeDecode(value: string): string {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

function normalizePathParts(parts: string[]): string[] {
	const normalized: string[] = [];
	for (const part of parts) {
		if (!part || part === ".") continue;
		if (part === "..") {
			normalized.pop();
			continue;
		}
		normalized.push(part);
	}
	return normalized;
}

function pathCandidatesFromParts(
	parts: string[],
	directoryFirst: boolean,
): string[] {
	const joined = parts.join("/");
	if (!joined) return [];
	if (joined.endsWith(".md")) return [`./${joined}`];

	const fileCandidate = `./${joined}.md`;
	const indexCandidate = `./${joined}/_index.md`;
	return directoryFirst
		? [indexCandidate, fileCandidate]
		: [fileCandidate, indexCandidate];
}

function resolvePathCandidates(path: string, fromFile: string): string[] {
	const decodedPath = safeDecode(path).replace(/\\/g, "/");
	const baseParts = decodedPath.startsWith("/")
		? []
		: directoryKeyForFile(fromFile).split("/").filter(Boolean);
	const rawParts = decodedPath.replace(/^\/+/, "").split("/");
	const parts = normalizePathParts([...baseParts, ...rawParts]);
	return pathCandidatesFromParts(parts, decodedPath.endsWith("/"));
}

function resolveRootPathCandidates(path: string): string[] {
	const decodedPath = safeDecode(path).replace(/\\/g, "/").replace(/^\/+/, "");
	const parts = normalizePathParts(decodedPath.split("/"));
	return pathCandidatesFromParts(parts, decodedPath.endsWith("/"));
}

function findFirstNoteFile(candidates: string[]): string | null {
	for (const candidate of candidates) {
		const file = normalizeFileKey(candidate);
		if (noteMetadata(file)) return file;
	}
	return null;
}

export function resolveNoteHref(
	href: string,
	fromFile: string,
): NoteLinkTarget | null {
	if (!href) return null;
	if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith("//")) return null;

	const [pathPart, ...anchorParts] = href.split("#");
	const anchor =
		anchorParts.length > 0 ? safeDecode(anchorParts.join("#")) : null;
	let file = pathPart
		? findFirstNoteFile(resolvePathCandidates(pathPart, fromFile))
		: normalizeFileKey(fromFile);

	if (pathPart && !file) {
		file = findFirstNoteFile(resolveRootPathCandidates(pathPart));
	}

	if (!file || !noteMetadata(file)) return null;

	return {
		file,
		anchor,
		isWiki: file === WIKI_FILE,
	};
}
