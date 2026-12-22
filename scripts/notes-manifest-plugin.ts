import { lstat, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { normalizePath, type Plugin, type ViteDevServer } from "vite";
import { noteTextContent } from "../src/note-markdown";
import {
	prepareNoteBody,
	prepareNoteDocument,
	warmNoteHighlighting,
} from "./notes-highlighting";

const NOTES_DIRECTORY = "src/notes";
const NOTES_MANIFEST_ID = "virtual:notes-manifest";
const NOTES_SEARCH_INDEX_ID = "virtual:notes-search-index";
const RESOLVED_NOTES_MANIFEST_ID = `\0${NOTES_MANIFEST_ID}`;
const RESOLVED_NOTES_SEARCH_INDEX_ID = `\0${NOTES_SEARCH_INDEX_ID}`;
const SEARCH_ASSET_PATH = "__notes-search/";
const NOTE_BODY_QUERY = "?note-body";
const SEARCH_CHUNK_TARGET_BYTES = 256 * 1024;

type NoteManifestRecord = {
	file: string;
	title: string;
	date: string;
	order?: number;
	sidebarAfter?: string;
	sidebarGroups?: SidebarGroup[];
	searchText: string;
	absolutePath: string;
};

type DraftPreview = NoteManifestRecord & {
	outlinePath: string;
	outlineLine: string;
};

type SidebarGroup = {
	title: string;
	directories: string[];
	groups?: SidebarGroup[];
	article?: string;
};

function outlineIntroduction(href: string, title: string, file: string) {
	const name = decodeURIComponent(href.replace(/^\.\//, ""));
	if (
		!/^\.\/[^/]+\/_index\.md$/.test(file) ||
		(title !== "导读" && title !== "引言") ||
		!name.endsWith(".md") ||
		/^[._]|[:/\\?#]/.test(name)
	) {
		throw new Error(
			`Invalid introduction in ${file}: link 导读 or 引言 to a direct article of the book`,
		);
	}
	return `${path.posix.dirname(file)}/${name}`;
}

function sidebarChapterDirectory(
	href: string,
	file: string,
	mode: "outline" | "headings",
): string {
	let directory = /^(?:\.\/)?([^/]+)\/_index\.md$/.exec(href)?.[1];
	// Only the outline parser reads a URL from rendered Markdown. Headings use raw paths.
	if (mode === "outline" && directory?.includes("%")) {
		try {
			directory = decodeURIComponent(directory);
		} catch {
			// Keep malformed escapes literal, as resolveNoteHref does.
		}
	}
	if (
		!directory ||
		directory === "." ||
		directory === ".." ||
		directory.startsWith("_") ||
		/[:/\\?#]/.test(directory)
	) {
		throw new Error(
			`Invalid sidebar group link ${href} in ${file}: use a direct child directory index`,
		);
	}
	return path.posix.join(path.posix.dirname(file), directory);
}

export function parseOutlineGroups(body: string, file: string): SidebarGroup[] {
	const groups: SidebarGroup[] = [];
	for (const node of prepareNoteDocument(body).children) {
		if (node.type !== "element") continue;
		if (node.tagName === "h2") {
			const title = noteTextContent(node);
			const [link] = node.children;
			if (node.children.length === 1 && link?.type === "element" && link.tagName === "a") {
				const article = outlineIntroduction(String(link.properties.href), title, file);
				if (groups.some((part) => !part.article || part.title === title)) {
					throw new Error(`Place each introduction once before the first part in ${file}`);
				}
				groups.push({ title, article, directories: [] });
			} else {
				groups.push({ title, directories: [] });
			}
		} else if (groups.at(-1)?.article) {
			throw new Error(`Keep the introduction body in its own article in ${file}`);
		} else if (node.tagName === "h3") {
			const link = node.children.find(
				(child) => child.type === "element" && child.tagName === "a",
			);
			if (link?.type !== "element") continue;
			const part = groups.at(-1);
			if (!part) throw new Error(`Chapter link without a part heading in ${file}`);
			part.directories.push(
				sidebarChapterDirectory(String(link.properties.href), file, "outline"),
			);
		}
	}
	return groups.filter((part) => part.article || part.directories.length > 0);
}

export function parseSidebarGroups(body: string, file: string): SidebarGroup[] {
	const groups: SidebarGroup[] = [];
	const directories = new Set<string>();
	let currentGroup: SidebarGroup | undefined;
	let fence: string | undefined;
	for (const line of body.split("\n")) {
		const fenceMatch = /^\s*(\x60{3,}|~{3,})/.exec(line);
		if (fenceMatch) {
			if (!fence) fence = fenceMatch[1];
			else if (
				fenceMatch[1][0] === fence[0] &&
				fenceMatch[1].length >= fence.length
			)
				fence = undefined;
			continue;
		}
		if (fence) continue;
		const heading = /^(#{2,6})\s+(.+?)\s*$/.exec(line);
		if (heading) {
			const level = heading[1].length;
			if (level > 3 || (level === 3 && !groups.length)) {
				throw new Error(
					`Invalid sidebar heading in ${file}: use level-two groups with optional level-three subgroups`,
				);
			}
			let siblings = groups;
			if (level === 3) {
				const parent = groups[groups.length - 1];
				parent.groups ??= [];
				siblings = parent.groups;
			}
			if (siblings.some((group) => group.title === heading[2])) {
				throw new Error(`Duplicate sidebar group ${heading[2]} in ${file}`);
			}
			currentGroup = { title: heading[2], directories: [] };
			siblings.push(currentGroup);
			continue;
		}
		const item = /^\s*(?:[-*+]|\d+[.)])\s+\[([^\]]+)\]\(([^)]+)\)\s*$/.exec(
			line,
		);
		if (!item) continue;
		if (!currentGroup) {
			throw new Error(
				`Invalid sidebar group link ${item[2]} in ${file}: use a level-two or level-three heading`,
			);
		}
		const directory = sidebarChapterDirectory(item[2], file, "headings");
		if (directories.has(directory)) {
			throw new Error(
				`Duplicate sidebar group directory ${directory} in ${file}`,
			);
		}
		directories.add(directory);
		currentGroup.directories.push(directory);
	}
	const allGroups = groups.flatMap((group) => [group, ...(group.groups ?? [])]);
	if (
		!groups.length ||
		allGroups.some(
			(group) => !group.directories.length && !group.groups?.length,
		)
	) {
		throw new Error(
			`Invalid sidebar groups in ${file}: each heading needs child directory links or subgroups`,
		);
	}
	if (
		allGroups.some((group) => group.directories.length && group.groups?.length)
	) {
		throw new Error(
			`Invalid sidebar groups in ${file}: a heading cannot mix directory links and subgroups`,
		);
	}
	return groups;
}

function parseNote(
	raw: string,
	file: string,
): Omit<NoteManifestRecord, "absolutePath"> {
	const normalized = raw.replace(/\r\n/g, "\n");
	const match = normalized.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
	const frontmatter = match?.[1] ?? "";
	const fields = Object.fromEntries(
		frontmatter.split("\n").map((line) => {
			const separator = line.indexOf(":");
			return separator === -1
				? [line.trim(), ""]
				: [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
		}),
	);
	const filename = file.replace(/^.*\//, "").replace(/\.md$/, "");
	const order = fields.order === undefined ? undefined : Number(fields.order);
	const sidebarAfter = fields.sidebarAfter?.trim() || undefined;
	if (
		fields.sidebarGroups &&
		(!["headings", "outline"].includes(fields.sidebarGroups) ||
			!file.endsWith("/_index.md"))
	) {
		throw new Error(
			`Invalid sidebarGroups in ${file}: use headings or outline on a directory index`,
		);
	}

	const parseGroups =
		fields.sidebarGroups === "outline" ? parseOutlineGroups : parseSidebarGroups;
	return {
		file,
		title: fields.title || filename,
		date: fields.date || "",
		order: Number.isNaN(order) ? undefined : order,
		sidebarAfter,
		sidebarGroups: fields.sidebarGroups
			? parseGroups(match?.[2] ?? "", file)
			: undefined,
		searchText: normalized.trim(),
	};
}

function isPublicDirectory(name: string): boolean {
	return !name.startsWith("_") && !name.startsWith(".") && name !== "node_modules";
}

function isMarkdownFile(name: string): boolean {
	return !name.startsWith(".") && name.endsWith(".md");
}

async function collectNoteFiles(directory: string): Promise<string[]> {
	const entries = await readdir(directory, { withFileTypes: true });
	const files = await Promise.all(
		entries.map(async (entry) => {
			const absolutePath = path.join(directory, entry.name);
			if (entry.isDirectory()) {
				if (!isPublicDirectory(entry.name)) return [];
				return collectNoteFiles(absolutePath);
			}
			if (!entry.isFile() || !isMarkdownFile(entry.name)) return [];
			return [absolutePath];
		}),
	);
	return files.flat();
}

async function collectNotes(notesRoot: string): Promise<NoteManifestRecord[]> {
	const files = (await collectNoteFiles(notesRoot)).sort((left, right) =>
		left.localeCompare(right),
	);
	return Promise.all(
		files.map(async (absolutePath) => {
			const relativePath = path
				.relative(notesRoot, absolutePath)
				.replaceAll("\\", "/");
			const file = `./${relativePath}`;
			return {
				...parseNote(await readFile(absolutePath, "utf8"), file),
				absolutePath,
			};
		}),
	);
}

function isDraftFile(name: string): boolean {
	return isMarkdownFile(name) && !name.startsWith("_");
}

async function collectDraftPreviews(
	notes: NoteManifestRecord[],
): Promise<DraftPreview[]> {
	const bookIndexes = notes.filter((note) =>
		/^\.\/[^/]+\/_index\.md$/.test(note.file),
	);
	const previews = await Promise.all(
		bookIndexes.map(async (outline) => {
			const directory = path.join(path.dirname(outline.absolutePath), "_drafts");
			const info = await lstat(directory).catch((error) => {
				if (error.code === "ENOENT") return null;
				throw error;
			});
			if (!info?.isDirectory()) return [];
			const entries = await readdir(directory, { withFileTypes: true });
			const drafts: DraftPreview[] = [];
			for (const entry of entries) {
				if (!entry.isFile() || !isDraftFile(entry.name)) continue;
				const absolutePath = path.join(directory, entry.name);
				const raw = await readFile(absolutePath, "utf8");
				const fields = /^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw)?.[1];
				const section = /^previewAt:[ \t]*(\d+(?:\.\d+)+)[ \t]*\r?$/m.exec(
					fields ?? "",
				)?.[1];
				if (!section) continue;
				const file = "./" + path.posix.join(
					path.posix.dirname(outline.file), "_drafts", entry.name,
				);
				const note = parseNote(raw, file);
				if (!note.title.startsWith(section + " ")) continue;
				const outlineLine =
					'- <span id="' + section + '">' + section + "</span>" +
					note.title.slice(section.length);
				drafts.push({ ...note, absolutePath, outlinePath: outline.absolutePath, outlineLine });
			}
			return drafts;
		}),
	);
	return previews.flat();
}

function createSearchChunks(notes: NoteManifestRecord[]): string[] {
	// Keep each note intact; a single large note can exceed the chunk target.
	const chunks: string[] = [];
	let entries: string[] = [];
	let bytes = 2;
	for (const { file, searchText } of notes) {
		const entry = JSON.stringify({ file, body: searchText.toLowerCase() });
		const entryBytes = Buffer.byteLength(entry, "utf8");
		if (entries.length && bytes + 1 + entryBytes > SEARCH_CHUNK_TARGET_BYTES) {
			chunks.push(`[${entries.join(",")}]`);
			entries = [];
			bytes = 2;
		}
		bytes += entryBytes + (entries.length ? 1 : 0);
		entries.push(entry);
	}
	if (entries.length) chunks.push(`[${entries.join(",")}]`);
	return chunks;
}

export function notesManifestPlugin(): Plugin {
	let notesRoot = "";
	let isDevServer = false;
	let searchAssetBase = "";
	let snapshot:
		| Promise<{
				notes: NoteManifestRecord[];
				previews: DraftPreview[];
				chunks: string[];
		  }>
		| undefined;
	function getSnapshot() {
		snapshot ??= collectNotes(notesRoot)
			.then(async (notes) => ({
				notes,
				previews: isDevServer ? await collectDraftPreviews(notes) : [],
				chunks: createSearchChunks(notes),
			}))
			.catch((error) => {
				snapshot = undefined;
				throw error;
			});
		return snapshot;
	}

	function isPublicNotePath(file: string) {
		const relativePath = path.relative(notesRoot, file);
		return (
			!path.isAbsolute(relativePath) &&
			isMarkdownFile(path.basename(relativePath)) &&
			relativePath.split(path.sep).slice(0, -1).every(isPublicDirectory)
		);
	}

	function isDraftPath(file: string) {
		const parts = path.relative(notesRoot, file).split(path.sep);
		return (
			isDevServer &&
			parts.length === 3 &&
			isPublicDirectory(parts[0]) &&
			parts[1] === "_drafts" &&
			isDraftFile(parts[2])
		);
	}

	function invalidateIndexes(server: ViteDevServer, file: string) {
		snapshot = undefined;
		const affected = [RESOLVED_NOTES_MANIFEST_ID, RESOLVED_NOTES_SEARCH_INDEX_ID]
			.map((id) => server.moduleGraph.getModuleById(id))
			.filter((module) => module !== undefined);
		if (isDraftPath(file)) {
			const outline = normalizePath(
				path.join(path.dirname(path.dirname(file)), "_index.md"),
			);
			affected.push(...(server.moduleGraph.getModulesByFile(outline) ?? []));
		}
		for (const module of affected) server.moduleGraph.invalidateModule(module);
		return affected;
	}

	return {
		name: "notes-manifest",
		configResolved(config) {
			notesRoot = path.resolve(config.root, NOTES_DIRECTORY);
			isDevServer = config.command === "serve";
			searchAssetBase = config.base + SEARCH_ASSET_PATH;
		},
		buildStart() {
			snapshot = undefined;
		},
		configureServer(server) {
			server.middlewares.use((request, response, next) => {
				const url = request.url?.split("?", 1)[0] ?? "";
				if (!url.startsWith(searchAssetBase)) return next();
				const chunkName = /^(\d+)\.json$/.exec(url.slice(searchAssetBase.length));
				if (request.method !== "GET" || !chunkName) return next();

				void getSnapshot()
					.then(({ chunks }) => {
						const chunk = chunks[Number(chunkName[1])];
						if (chunk === undefined) {
							response.statusCode = 404;
							response.end();
							return;
						}
						response.setHeader("Content-Type", "application/json; charset=utf-8");
						response.setHeader("Cache-Control", "no-store");
						response.end(chunk);
					})
					.catch(next);
			});

			const refreshStructure = (file: string) => {
				if (!isPublicNotePath(file) && !isDraftPath(file)) return;
				invalidateIndexes(server, file);
				server.ws.send({ type: "full-reload" });
			};
			server.watcher.on("add", refreshStructure);
			server.watcher.on("unlink", refreshStructure);
		},
		resolveId(id) {
			if (id === NOTES_MANIFEST_ID) return RESOLVED_NOTES_MANIFEST_ID;
			if (id === NOTES_SEARCH_INDEX_ID) return RESOLVED_NOTES_SEARCH_INDEX_ID;
		},
		async load(id, options) {
			if (isDevServer && !options?.ssr && id === RESOLVED_NOTES_MANIFEST_ID) {
				void warmNoteHighlighting().catch(() => undefined);
			}
			if (id.endsWith(NOTE_BODY_QUERY)) {
				const file = id.slice(0, -NOTE_BODY_QUERY.length);
				const publicNote = isPublicNotePath(file);
				if (!publicNote && !isDraftPath(file)) return;
				const absolutePath = path.normalize(file);
				const { previews } = isDevServer ? await getSnapshot() : { previews: [] };
				if (!publicNote && !previews.some((note) => note.absolutePath === absolutePath))
					return;
				this.addWatchFile(file);
				const links = new Map<string, string>();
				for (const note of previews) {
					if (note.outlinePath !== absolutePath) continue;
					const name = encodeURIComponent(path.posix.basename(note.file));
					links.set(note.outlineLine, "- [" + note.outlineLine.slice(2) + "](_drafts/" + name + ")");
				}
				let raw = await readFile(file, "utf8");
				if (links.size) {
					raw = raw.replace(/\r\n/g, "\n").split("\n")
						.map((line) => links.get(line) ?? line).join("\n");
				}
				const body = await prepareNoteBody(raw);
				const code = `export default ${JSON.stringify(body)};`;
				// This module is generated data. A fallback source map would inline the
				// serialized tree again without mapping it back to the Markdown.
				return isDevServer && !options?.ssr
					? { code, map: { mappings: "" as const } }
					: code;
			}
			if (
				id !== RESOLVED_NOTES_MANIFEST_ID &&
				id !== RESOLVED_NOTES_SEARCH_INDEX_ID
			) {
				return;
			}

			this.addWatchFile(notesRoot);
			const { notes, previews, chunks } = await getSnapshot();
			for (const note of [...notes, ...previews])
				this.addWatchFile(note.absolutePath);

			if (id === RESOLVED_NOTES_MANIFEST_ID) {
				const manifest = notes.map(
					({ file, title, date, order, sidebarAfter, sidebarGroups }) => ({
						file,
						title,
						date,
						order,
						sidebarAfter,
						sidebarGroups,
					}),
				);
				const previewMetadata = Object.fromEntries(
					previews.map(({ file, title, date, order }) =>
						[file, { file, title, date, order }],
					),
				);
				const loaders = [...notes, ...previews].map(({ file }) => {
					const source = JSON.stringify(
						`/${NOTES_DIRECTORY}/${file.slice(2)}${NOTE_BODY_QUERY}`,
					);
					return `${JSON.stringify(file)}: () => import(${source}).then(({ default: body }) => body)`;
				});
				return `export default ${JSON.stringify(manifest)};
					export const noteDraftPreviews = ${JSON.stringify(previewMetadata)};
					export const noteBodyLoaders = { ${loaders.join(",\n")} };`;
			}

			if (options?.ssr) {
				return `export default async () => [${chunks.join(",")}].flat();`;
			}

			// Fetch data only when searching so a failed request can be retried.
			const sources = chunks.map((source, index) => {
				if (isDevServer) return JSON.stringify(`${searchAssetBase}${index}.json`);
				const asset = this.emitFile({
					type: "asset",
					name: `notes-search-${index}.json`,
					source,
				});
				return `import.meta.ROLLUP_FILE_URL_${asset}`;
			});
			return `export default async function loadSearchIndex() {
				const urls = [${sources.join(",")}];
				const chunks = await Promise.all(urls.map(async (url) => {
					const response = await fetch(url);
					if (!response.ok) throw new Error("Unable to load notes search data: " + response.status);
					return response.json();
				}));
				return chunks.flat();
			}`;
		},
		handleHotUpdate({ file, modules, server }) {
			if (!isPublicNotePath(file) && !isDraftPath(file)) return;
			return [...new Set([...modules, ...invalidateIndexes(server, file)])];
		},
	};
}
