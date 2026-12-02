import {
	type CSSProperties,
	type ReactNode,
	type MemoExoticComponent,
	Suspense,
	lazy,
	memo,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import {
	CodeReferenceProvider,
	findCodeReferenceBlock,
	scrollToCodeReferenceBlock,
} from "../code-reference";
import {
	type BookOutlinePosition,
	bookOutlineLabels,
	buildBookOutline,
	hiddenOutlineContent,
	outlinePosition,
	restoreOutlinePosition,
	revealOutlineTarget,
} from "../book-outline";
import "../book-outline.css";
import { LoadingIndicator, SectionTitle } from "../components";
import { useI18n } from "../i18n";
import { hiddenNoteTabPanel, revealNoteTab } from "../markdown-tabs";
import { getNoteHeadings } from "../note-markdown";
import { NoteOutline } from "../note-outline";
import {
	type NestedTreeNode,
	type NoteContent,
	type NoteLinkTarget,
	type NoteSuggestion,
	type SearchResult,
	getInitialExpandedKeys,
	getNoteNavigation,
	getSidebarTree,
	getSuggestions,
	isDirectoryNode,
	isNotesEmpty,
	loadNote,
	notesIndex,
	resolveNoteHref as resolveCatalogNoteHref,
	searchNotes,
} from "../notes";
import {
	revealFileInExpandedKeys,
	toggleExpandedKey,
} from "../notes/sidebar-state";
import type { Section, Theme, ThemeMode } from "../themes";
import { useNotePeek } from "../use-note-peek";
import "./notes-reading.css";

const desktopLayoutQuery = "(min-width: 80rem)";
function subscribeLayout(onChange: () => void) {
	const media = window.matchMedia(desktopLayoutQuery);
	media.addEventListener("change", onChange);
	return () => media.removeEventListener("change", onChange);
}
const isDesktopLayout = () => window.matchMedia(desktopLayoutQuery).matches;
const desktopServerLayout = () => true;

function scrollToPageTop() {
	window.scrollTo({
		top: 0,
		behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
			? "instant"
			: "smooth",
	});
}

/* ---- Reading Progress SliderTrack ---- */
const NUM_SEGMENTS = 60;
const SEGMENT_IDS = Array.from(
	{ length: NUM_SEGMENTS },
	(_, index) => `progress-segment-${index}`,
);
const sidebarTree = getSidebarTree();
const SIDEBAR_BRANCH_TRANSITION_MS = 180;
const SIDEBAR_BRANCH_UNMOUNT_BUFFER_MS = 80;
type NoteRenderer = MemoExoticComponent<
	typeof import("../notes-renderer").MarkdownPreview
>;
let noteRendererPromise: Promise<NoteRenderer> | undefined;

function loadMarkdownRenderer(): Promise<NoteRenderer> {
	noteRendererPromise ??= import("../notes-renderer")
		.then(({ MarkdownPreview }) => memo(MarkdownPreview))
		.catch((error) => {
			noteRendererPromise = undefined;
			throw error;
		});
	return noteRendererPromise;
}

const loadNotePeek = () => import("../note-peek");
const NotePeek = lazy(loadNotePeek);

function preloadNotePeek(file: string): Promise<void> {
	return Promise.all([preloadNoteReader(file), loadNotePeek()]).then(
		() => undefined,
	);
}

function preloadNoteReader(file: string): Promise<void> {
	return Promise.all([loadNote(file), loadMarkdownRenderer()]).then(
		() => undefined,
	);
}

function SliderTrack({
	progress,
	accent,
	accentLight,
}: { progress: number; accent: string; accentLight: string }) {
	const trackRef = useRef<HTMLDivElement>(null);
	const [dragging, setDragging] = useState(false);

	const scrollToRatio = useCallback(
		(ratio: number) => {
			const docHeight =
				document.documentElement.scrollHeight - window.innerHeight;
			window.scrollTo({
				top: ratio * docHeight,
				behavior: dragging ? "auto" : "smooth",
			});
		},
		[dragging],
	);

	const handleStart = useCallback(
		(clientY: number) => {
			if (!trackRef.current) return;
			const rect = trackRef.current.getBoundingClientRect();
			const ratio = Math.max(
				0,
				Math.min((clientY - rect.top) / rect.height, 1),
			);
			scrollToRatio(ratio);
			setDragging(true);
		},
		[scrollToRatio],
	);

	useEffect(() => {
		if (!dragging) return;
		const onMove = (e: MouseEvent) => {
			e.preventDefault();
			handleStart(e.clientY);
		};
		const onUp = () => setDragging(false);
		window.addEventListener("mousemove", onMove, { passive: false });
		window.addEventListener("mouseup", onUp);
		return () => {
			window.removeEventListener("mousemove", onMove);
			window.removeEventListener("mouseup", onUp);
		};
	}, [dragging, handleStart]);

	const currentIdx = Math.round((progress / 100) * (NUM_SEGMENTS - 1));

	return (
		<div
			ref={trackRef}
			className="flex flex-col items-center gap-[2px] cursor-pointer py-1"
			onMouseDown={(e) => handleStart(e.clientY)}
		>
			{SEGMENT_IDS.map((segmentId, i) => {
				const dist = Math.abs(i - currentIdx);
				const isCurrent = i === currentIdx;
				return (
					<div
						key={segmentId}
						className="rounded-full transition-all duration-150 ease-out"
						style={{
							width: "16px",
							height: "2px",
							backgroundColor: accent,
							opacity: isCurrent ? 1 : Math.max(0.08, 1 - dist * 0.18),
							boxShadow: isCurrent ? `0 0 0 3px ${accentLight}` : "none",
						}}
					/>
				);
			})}
		</div>
	);
}

function ReadingPosition({
	theme,
	showTrack,
}: { theme: Theme; showTrack: boolean }) {
	const { t } = useI18n();
	const [showTop, setShowTop] = useState(false);
	const [progress, setProgress] = useState(0);
	useEffect(() => {
		function update() {
			setShowTop(window.scrollY > 300);
			if (showTrack) {
				const distance =
					document.documentElement.scrollHeight - window.innerHeight;
				setProgress(
					distance > 0 ? Math.min(100, (window.scrollY / distance) * 100) : 0,
				);
			}
		}
		update();
		window.addEventListener("scroll", update, { passive: true });
		window.addEventListener("resize", update);
		return () => {
			window.removeEventListener("scroll", update);
			window.removeEventListener("resize", update);
		};
	}, [showTrack]);
	return (
		<div className="notes-position" data-show-track={showTrack || undefined}>
			{showTrack && (
				<SliderTrack
					progress={progress}
					accent={theme.accent}
					accentLight={theme.accentLight}
				/>
			)}
			{showTop && (
				<button type="button" onClick={scrollToPageTop}>
					<span aria-hidden="true">↑ </span>
					{t("notes.top")}
				</button>
			)}
		</div>
	);
}

function CollapsibleBranch({
	expanded,
	id,
	children,
}: {
	expanded: boolean;
	id: string;
	children: ReactNode;
}) {
	const [mounted, setMounted] = useState(expanded);
	const [visible, setVisible] = useState(expanded);
	const mountedRef = useRef(expanded);
	const animationFrameRef = useRef<number | null>(null);
	const unmountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		if (animationFrameRef.current !== null) {
			cancelAnimationFrame(animationFrameRef.current);
			animationFrameRef.current = null;
		}
		if (unmountTimerRef.current !== null) {
			clearTimeout(unmountTimerRef.current);
			unmountTimerRef.current = null;
		}

		if (expanded) {
			if (!mountedRef.current) {
				mountedRef.current = true;
				setMounted(true);
				setVisible(false);
			}
			animationFrameRef.current = requestAnimationFrame(() => {
				animationFrameRef.current = null;
				setVisible(true);
			});
		} else if (mountedRef.current) {
			setVisible(false);
			unmountTimerRef.current = setTimeout(() => {
				mountedRef.current = false;
				setMounted(false);
				unmountTimerRef.current = null;
			}, SIDEBAR_BRANCH_TRANSITION_MS + SIDEBAR_BRANCH_UNMOUNT_BUFFER_MS);
		}

		return () => {
			if (animationFrameRef.current !== null) {
				cancelAnimationFrame(animationFrameRef.current);
			}
			if (unmountTimerRef.current !== null) {
				clearTimeout(unmountTimerRef.current);
			}
		};
	}, [expanded]);

	if (!mounted && !expanded) return null;

	return (
		<div
			id={id}
			className="notes-sidebar-branch"
			data-expanded={visible}
			aria-hidden={!visible}
			inert={!visible}
			onTransitionEnd={(event) => {
				if (
					event.target !== event.currentTarget ||
					event.propertyName !== "grid-template-rows" ||
					expanded
				) {
					return;
				}
				if (unmountTimerRef.current !== null) {
					clearTimeout(unmountTimerRef.current);
					unmountTimerRef.current = null;
				}
				mountedRef.current = false;
				setMounted(false);
			}}
		>
			<div className="notes-sidebar-branch-clip">{children}</div>
		</div>
	);
}

/* ---- Recursive Sidebar Node ---- */
function SidebarNode({
	node,
	theme,
	depth,
	expandedKeys,
	onToggle,
	selectedFile,
	pendingFile,
	onOpen,
	onPrefetch,
}: {
	node: NestedTreeNode;
	theme: Theme;
	depth: number;
	expandedKeys: Set<string>;
	onToggle: (key: string) => void;
	selectedFile: string | null;
	pendingFile: string | null;
	onOpen: (file: string) => void;
	onPrefetch: (file: string) => void;
}) {
	const [hoveredFile, setHoveredFile] = useState<string | null>(null);
	const expanded = expandedKeys.has(node.key);
	const nodeIndent = depth === 0 ? 0 : node.sidebarAfter === undefined ? 8 : 16;

	const hasChildren = node.children.length > 0;
	const highlightedFile = pendingFile ?? selectedFile;
	const selectedIndex =
		node.indexFile !== null && node.indexFile === highlightedFile;
	const pendingIndex = pendingFile !== null && node.indexFile === pendingFile;
	const branchId = `notes-branch-${encodeURIComponent(node.key)
		.replace(/%/g, "")
		.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

	return (
		<div style={{ marginLeft: nodeIndent }}>
			<div
				className="group flex w-full items-center rounded-lg transition-colors duration-150"
				style={{
					backgroundColor: selectedIndex ? theme.accentLight : "transparent",
				}}
				onMouseEnter={(event) => {
					if (!selectedIndex) {
						event.currentTarget.style.backgroundColor = `${theme.accentLight}60`;
					}
				}}
				onMouseLeave={(event) => {
					if (!selectedIndex)
						event.currentTarget.style.backgroundColor = "transparent";
				}}
			>
				<button
					type="button"
					className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left"
					aria-expanded={hasChildren ? expanded : undefined}
					aria-controls={hasChildren ? branchId : undefined}
					aria-busy={!hasChildren && pendingIndex ? true : undefined}
					onPointerEnter={() => {
						if (!hasChildren && node.indexFile) onPrefetch(node.indexFile);
					}}
					onFocus={() => {
						if (!hasChildren && node.indexFile) onPrefetch(node.indexFile);
					}}
					onClick={() => {
						if (hasChildren) onToggle(node.key);
						else if (node.indexFile) onOpen(node.indexFile);
					}}
				>
					<svg
						aria-hidden="true"
						className="notes-sidebar-chevron h-2.5 w-2.5 shrink-0 transition-transform duration-150 ease-out"
						style={{
							transform: expanded ? "rotate(90deg)" : "rotate(0deg)",
							color: theme.accent,
							opacity: hasChildren ? 1 : 0.15,
						}}
						viewBox="0 0 16 16"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.5"
					>
						<path d="M6 4l4 4-4 4" />
					</svg>
					<span
						className={`truncate text-xs ${depth === 0 ? "font-semibold" : "font-medium"}`}
						style={{ color: theme.text }}
					>
						{node.title}
					</span>
					<span
						className="ml-auto text-[10px] tabular-nums"
						style={{ color: theme.textSec, opacity: 0.45 }}
					>
						{node.noteCount}
					</span>
				</button>
				{node.indexFile && (
					<button
						type="button"
						aria-label={`打开“${node.title}”分类概览`}
						title="打开分类概览"
						aria-busy={pendingIndex || undefined}
						aria-current={node.indexFile === selectedFile ? "page" : undefined}
						className="mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-50 transition-opacity duration-150 hover:opacity-100"
						style={{
							color: theme.accent,
							opacity: selectedIndex ? 1 : undefined,
						}}
						onPointerEnter={() => onPrefetch(node.indexFile as string)}
						onFocus={() => onPrefetch(node.indexFile as string)}
						onTouchStart={() => onPrefetch(node.indexFile as string)}
						onClick={() => onOpen(node.indexFile as string)}
					>
						<svg
							aria-hidden="true"
							className="h-3 w-3"
							viewBox="0 0 16 16"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.25"
						>
							<rect x="3.25" y="2.25" width="9.5" height="11.5" rx="1.25" />
							<path d="M5.75 5.5h4.5M5.75 8h4.5M5.75 10.5h2.75" />
						</svg>
					</button>
				)}
			</div>
			{hasChildren && (
				<CollapsibleBranch expanded={expanded} id={branchId}>
					<div
						className="ml-2 border-l pl-1"
						style={{ borderColor: theme.border }}
					>
						{node.children.map((child) =>
							isDirectoryNode(child) ? (
								<SidebarNode
									key={child.key}
									node={child}
									theme={theme}
									depth={depth + 1}
									expandedKeys={expandedKeys}
									onToggle={onToggle}
									selectedFile={selectedFile}
									pendingFile={pendingFile}
									onOpen={onOpen}
									onPrefetch={onPrefetch}
								/>
							) : (
								<button
									type="button"
									key={child.file}
									aria-busy={pendingFile === child.file || undefined}
									aria-current={
										selectedFile === child.file ? "page" : undefined
									}
									className="w-full rounded-r py-1 pl-3 pr-2 text-left text-xs leading-5 transition-colors duration-150 aria-busy:transition-none"
									style={{
										backgroundColor:
											highlightedFile === child.file
												? theme.accentLight
												: hoveredFile === child.file
													? `${theme.accentLight}60`
													: "transparent",
										color:
											highlightedFile === child.file
												? theme.text
												: theme.textSec,
									}}
									onClick={() => onOpen(child.file)}
									onPointerEnter={() => {
										onPrefetch(child.file);
										setHoveredFile(child.file);
									}}
									onFocus={() => onPrefetch(child.file)}
									onTouchStart={() => onPrefetch(child.file)}
									onMouseLeave={() => setHoveredFile(null)}
								>
									{child.title}
								</button>
							),
						)}
					</div>
				</CollapsibleBranch>
			)}
		</div>
	);
}

export function SidebarCatalog({
	theme,
	searchQuery,
	searchFocused,
	suggestions,
	searchResults,
	searchLoading,
	expandedKeys,
	selectedFile,
	pendingFile = null,
	onSearchQueryChange,
	onSearchFocusedChange,
	onToggle,
	onOpen,
	onPrefetch,
}: {
	theme: Theme;
	searchQuery: string;
	searchFocused: boolean;
	suggestions: NoteSuggestion[];
	searchResults: SearchResult[];
	searchLoading: boolean;
	expandedKeys: Set<string>;
	selectedFile: string | null;
	pendingFile?: string | null;
	onSearchQueryChange: (query: string) => void;
	onSearchFocusedChange: (focused: boolean) => void;
	onToggle: (key: string) => void;
	onOpen: (file: string, options?: { query?: string }) => void;
	onPrefetch: (file: string) => void;
}) {
	const mergedSearchItems: (NoteSuggestion & { category?: string })[] = [
		...searchResults,
		...suggestions.filter(
			(suggestion) =>
				!searchResults.some((result) => result.file === suggestion.file),
		),
	];
	const showSearchResults = searchFocused && Boolean(searchQuery.trim());

	return (
		<>
			<div
				data-notes-search-header="true"
				className="notes-sidebar-search-header -mx-1 px-1 pb-3 motion-safe:transition-colors motion-safe:duration-300 motion-safe:ease-out"
				style={{ backgroundColor: theme.bg }}
			>
				<div
					className="relative"
					onFocus={() => onSearchFocusedChange(true)}
					onBlur={(event) => {
						if (event.currentTarget.contains(event.relatedTarget)) return;
						window.setTimeout(() => {
							if (
								!document.activeElement?.closest("[data-notes-search-header]")
							) {
								onSearchFocusedChange(false);
							}
						}, 200);
					}}
				>
					<input
						type="search"
						aria-label="搜索笔记"
						placeholder="搜索笔记..."
						className="w-full rounded-xl px-3 py-2 text-sm outline-none motion-safe:transition-colors motion-safe:duration-300 motion-safe:ease-out"
						style={{
							backgroundColor: theme.bgDeep,
							border: `1px solid ${searchFocused ? theme.accent : theme.border}`,
							color: theme.text,
						}}
						value={searchQuery}
						onChange={(event) => onSearchQueryChange(event.target.value)}
					/>
					{showSearchResults && (
						<div
							data-notes-search-results="combined"
							className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl"
							style={{
								backgroundColor: theme.bgDeep,
								border: `1px solid ${theme.border}`,
								boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
							}}
						>
							<p
								className="px-3 pb-1 pt-2 text-[10px] uppercase tracking-wider"
								style={{ color: theme.textSec, opacity: 0.5 }}
							>
								{searchLoading
									? "搜索中…"
									: `${mergedSearchItems.length} 条结果`}
							</p>
							{mergedSearchItems.length > 0 ? (
								<ul
									key={searchQuery}
									aria-label="搜索结果"
									className="max-h-[min(24rem,50dvh)] overflow-y-auto overscroll-y-contain"
								>
									{mergedSearchItems.map((result, index) => (
										<li key={result.file}>
											<button
												type="button"
												data-notes-search-result={result.file}
												className="block w-full px-3 py-2 text-left transition-colors duration-100"
												style={{
													backgroundColor:
														index === 0 ? theme.accentLight : "transparent",
													color: theme.textSec,
												}}
												onPointerEnter={() => onPrefetch(result.file)}
												onFocus={() => onPrefetch(result.file)}
												onTouchStart={() => onPrefetch(result.file)}
												onClick={() =>
													onOpen(result.file, { query: searchQuery })
												}
												onMouseEnter={(event) => {
													event.currentTarget.style.backgroundColor =
														theme.accentLight;
												}}
												onMouseLeave={(event) => {
													event.currentTarget.style.backgroundColor =
														"transparent";
												}}
											>
												<span className="block text-sm">{result.title}</span>
												{result.category && (
													<span className="block truncate text-[10px] opacity-50">
														{result.category}
													</span>
												)}
											</button>
										</li>
									))}
								</ul>
							) : searchLoading ? (
								<p
									className="px-3 pb-3 text-xs"
									style={{ color: theme.textSec }}
								>
									正在准备全文索引
								</p>
							) : (
								<p
									className="px-3 pb-3 text-xs"
									style={{ color: theme.textSec }}
								>
									没有匹配的笔记
								</p>
							)}
						</div>
					)}
				</div>
			</div>

			{sidebarTree.map((node) => (
				<SidebarNode
					key={node.key}
					node={node}
					theme={theme}
					depth={0}
					expandedKeys={expandedKeys}
					onToggle={onToggle}
					selectedFile={selectedFile}
					pendingFile={pendingFile}
					onOpen={onOpen}
					onPrefetch={onPrefetch}
				/>
			))}
		</>
	);
}

type OutlineChapter = { book: NoteContent; part: string };
type ReadingPosition = {
	file: string;
	scrollY: number;
	outline?: BookOutlinePosition;
	outlineChapter?: OutlineChapter;
};

export default function NotesPage({
	theme,
	mode,
}: { theme: Theme; onNavigate: (s: Section) => void; mode?: ThemeMode }) {
	const { t, locale } = useI18n();
	const [expandedKeys, setExpandedKeys] = useState<Set<string>>(
		getInitialExpandedKeys,
	);
	const desktop = useSyncExternalStore(
		subscribeLayout,
		isDesktopLayout,
		desktopServerLayout,
	);
	const [catalogCollapsed, setCatalogCollapsed] = useState(false);
	const [panel, setPanel] = useState<"catalog" | "outline" | null>(null);
	const toolbarRef = useRef<HTMLDivElement>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const [reading, setReading] = useState<{
		note: NoteContent;
		Renderer: NoteRenderer;
		outlineChapter?: OutlineChapter;
		outline?: BookOutlinePosition;
	} | null>(null);
	const selectedNote = reading?.note ?? null;
	const headings = useMemo(
		() => (selectedNote ? getNoteHeadings(selectedNote.documentTree) : []),
		[selectedNote],
	);
	const navigation = useMemo(
		() => (selectedNote ? getNoteNavigation(selectedNote.file) : null),
		[selectedNote],
	);
	const currentNoteFile = useRef<string | null>(null);
	const currentOutlineChapter = useRef<OutlineChapter | undefined>(undefined);
	const noteRequestRef = useRef(0);
	const [pendingFile, setPendingFile] = useState<string | null>(null);
	const noteLoading = pendingFile !== null;

	useEffect(() => {
		void loadMarkdownRenderer().catch(() => undefined);
	}, []);
	const [readingHistory, setReadingHistory] = useState<ReadingPosition[]>([]);
	const {
		peek,
		openPeek,
		closePeek,
		keepOpen,
		scheduleClose,
		onNoteLinkPointerEnter,
		onNoteLinkPointerLeave,
		onNoteLinkFocus,
		onNoteLinkBlur,
	} = useNotePeek(selectedNote?.file ?? null, preloadNotePeek);
	const backToSource = readingHistory[readingHistory.length - 1];

	useEffect(() => {
		currentNoteFile.current = selectedNote?.file ?? null;
		currentOutlineChapter.current = reading?.outlineChapter;
	}, [reading, selectedNote]);
	const [searchQuery, setSearchQuery] = useState("");
	const [searchFocused, setSearchFocused] = useState(false);
	const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
	const [searchLoading, setSearchLoading] = useState(false);

	useEffect(() => {
		if (!panel) return;
		if (desktop) {
			setPanel(null);
			return;
		}
		const outside = (event: PointerEvent) => {
			if (!toolbarRef.current?.contains(event.target as Node)) setPanel(null);
		};
		const escape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			setPanel(null);
			toolbarRef.current
				?.querySelector<HTMLButtonElement>(`[data-toggle="${panel}"]`)
				?.focus();
		};
		document.addEventListener("pointerdown", outside);
		document.addEventListener("keydown", escape);
		return () => {
			document.removeEventListener("pointerdown", outside);
			document.removeEventListener("keydown", escape);
		};
	}, [panel, desktop]);

	useEffect(() => {
		let cancelled = false;
		if (!searchQuery.trim()) {
			setSearchResults([]);
			setSearchLoading(false);
			return;
		}

		setSearchResults([]);
		setSearchLoading(true);
		const timer = window.setTimeout(() => {
			void searchNotes(searchQuery)
				.then((results) => {
					if (!cancelled) setSearchResults(results);
				})
				.catch(() => {
					if (!cancelled) setSearchResults([]);
				})
				.finally(() => {
					if (!cancelled) setSearchLoading(false);
				});
		}, 120);

		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [searchQuery]);

	const [pendingAnchor, setPendingAnchor] = useState<string | null>(null);
	const [pendingCodeIndex, setPendingCodeIndex] = useState<number | null>(null);

	useEffect(() => {
		if (!pendingAnchor) return;
		const content = document.querySelector("[data-note-content]");
		const el = Array.from(content?.querySelectorAll("[id]") ?? []).find(
			(element) => element.id === pendingAnchor,
		);
		if (el) {
			revealOutlineTarget(el);
			revealNoteTab(el, () =>
				el.scrollIntoView({ behavior: "instant", block: "start" }),
			);
			setPendingAnchor(null);
			return;
		}
		// pendingAnchor is a search query — find text in rendered content
		const timer = setTimeout(() => {
			const content = document.querySelector("[data-note-content]");
			if (!content) {
				setPendingAnchor(null);
				return;
			}
			const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
			const query = pendingAnchor.toLowerCase();
			let match: HTMLElement | null = null;
			let node = walker.nextNode();
			while (node) {
				const parent = node.parentElement;
				if (
					parent &&
					!parent.closest('[aria-hidden="true"]') &&
					node.textContent?.toLowerCase().includes(query)
				) {
					match ??= parent;
					if (
						!hiddenNoteTabPanel(parent) &&
						!hiddenOutlineContent(parent)
					) {
						match = parent;
						break;
					}
				}
				node = walker.nextNode();
			}
			if (match) {
				const target = match;
				revealOutlineTarget(target);
				revealNoteTab(target, () =>
					target.scrollIntoView({ behavior: "smooth", block: "center" }),
				);
			}
			setPendingAnchor(null);
		}, 100);
		return () => clearTimeout(timer);
	}, [pendingAnchor]);

	useEffect(() => {
		if (pendingCodeIndex === null || !selectedNote) return;
		const element = findCodeReferenceBlock(selectedNote.file, pendingCodeIndex);
		if (!element) return;
		scrollToCodeReferenceBlock(element, "instant");
		setPendingCodeIndex(null);
	}, [pendingCodeIndex, selectedNote]);

	const toggleKey = useCallback((key: string) => {
		setExpandedKeys((previous) => toggleExpandedKey(previous, key));
	}, []);

	const openNote = useCallback(
		(
			file: string,
			options: {
				anchor?: string | null;
				codeIndex?: number;
				query?: string;
				rememberSource?: boolean;
				restoreScrollY?: number;
				restoreOutline?: BookOutlinePosition;
				outlineChapter?: OutlineChapter;
				syncSidebar?: boolean;
				focusReading?: boolean;
			} = {},
		) => {
			const requestId = ++noteRequestRef.current;
			const sourceFile = currentNoteFile.current;
			const sourceChapter = currentOutlineChapter.current;
			const sourceScrollY = window.scrollY;
			const sourceOutline = options.rememberSource
				? outlinePosition(contentRef.current)
				: undefined;
			setPendingFile(file);
			setSearchFocused(false);
			closePeek();
			setPendingAnchor(null);
			setPendingCodeIndex(null);

			void Promise.all([loadNote(file), loadMarkdownRenderer()])
				.then(([note, Renderer]) => {
					if (requestId !== noteRequestRef.current || !note) return;

					if (options.restoreScrollY !== undefined) {
						setReadingHistory((previous) => previous.slice(0, -1));
					} else if (options.rememberSource && sourceFile) {
						setReadingHistory((previous) => [
							...previous,
							{
								file: sourceFile,
								scrollY: sourceScrollY,
								outline: sourceOutline,
								outlineChapter: sourceChapter,
							},
						]);
					} else {
						setReadingHistory([]);
					}

					setReading({
						note,
						Renderer,
						outlineChapter: options.outlineChapter,
						outline: options.restoreOutline,
					});
					setPanel(null);
					setSearchQuery("");
					if (options.focusReading) {
						requestAnimationFrame(() => {
							if (requestId !== noteRequestRef.current) return;
							const content = contentRef.current;
							const back = content?.querySelector<HTMLElement>("[data-book-return]");
							(back ?? content)?.focus({ preventScroll: !back || Boolean(options.anchor) });
						});
					}
					if (file !== "./wiki.md" && options.syncSidebar !== false) {
						setExpandedKeys((previous) =>
							revealFileInExpandedKeys(previous, file),
						);
					}

					if (options.codeIndex !== undefined) {
						setPendingCodeIndex(options.codeIndex);
						return;
					}

					const pendingTarget = options.anchor || options.query || null;
					if (pendingTarget) {
						setPendingAnchor(pendingTarget);
						return;
					}

					if (options.restoreScrollY !== undefined) {
						requestAnimationFrame(() => {
							if (contentRef.current) {
								restoreOutlinePosition(contentRef.current, options.restoreOutline);
							}
							window.scrollTo({ top: options.restoreScrollY, behavior: "instant" });
						});
						return;
					}

					if (!options.outlineChapter)
						window.scrollTo({ top: 0, behavior: "instant" });
				})
				.catch(() => undefined)
				.finally(() => {
					if (requestId === noteRequestRef.current) setPendingFile(null);
				});
		},
		[closePeek],
	);

	const openCodeSource = useCallback(
		(file: string, blockIndex: number) => {
			openNote(file, { codeIndex: blockIndex, rememberSource: true });
		},
		[openNote],
	);

	const prefetchNote = useCallback((file: string) => {
		void preloadNoteReader(file).catch(() => undefined);
	}, []);

	const selectedNoteFile = selectedNote?.file ?? null;
	const resolveMarkdownNoteHref = useCallback(
		(href: string) =>
			selectedNoteFile ? resolveCatalogNoteHref(href, selectedNoteFile) : null,
		[selectedNoteFile],
	);

	const outlineChapter = reading?.outlineChapter;
	const outlineNote = outlineChapter?.book ?? selectedNote;
	const outlineFile = outlineNote?.file;
	const resolveOutlineHref = useCallback(
		(href: string) =>
			outlineFile ? resolveCatalogNoteHref(href, outlineFile) : null,
		[outlineFile],
	);
	const book = sidebarTree.find((node) => node.indexFile === outlineFile);
	const selectedPart = reading?.outline?.part ?? outlineChapter?.part;
	const bookDocument = useMemo(
		() => {
			if (!book || !outlineNote) return;
			return buildBookOutline(
				outlineNote.documentTree,
				book,
				resolveOutlineHref,
				Boolean(outlineNote.sidebarGroups),
				locale === "zh" ? bookOutlineLabels.zh : bookOutlineLabels.en,
				{
					part: selectedPart,
					chapter: outlineChapter && selectedNote
						? {
								title: selectedNote.title,
								part: outlineChapter.part,
								documentTree: selectedNote.documentTree,
								resolveHref: resolveMarkdownNoteHref,
							}
						: undefined,
				},
			);
		},
		[book, outlineNote, outlineChapter, selectedNote, resolveOutlineHref, resolveMarkdownNoteHref, selectedPart, locale],
	);

	const returnToSource = useCallback(
		(part?: string) => {
			if (!backToSource) return;
			openNote(backToSource.file, {
				restoreScrollY: backToSource.scrollY,
				restoreOutline: part ? { part, focusPart: true } : backToSource.outline,
				outlineChapter: backToSource.outlineChapter,
			});
		},
		[backToSource, openNote],
	);

	const openMarkdownNote = useCallback(
		(target: NoteLinkTarget, trigger: HTMLAnchorElement) => {
			if (trigger.hasAttribute("data-book-return")) {
				returnToSource();
				return;
			}
			if (target.file === selectedNoteFile) {
				if (target.anchor) setPendingAnchor(target.anchor);
				return;
			}
			if (selectedNoteFile?.endsWith("/_index.md")) {
				const part = trigger.closest<HTMLElement>(".book-part-panel")?.dataset.noteTabPanel;
				openNote(target.file, {
					anchor: target.anchor,
					rememberSource: true,
					focusReading: true,
					outlineChapter: !outlineChapter && outlineNote && part && trigger.hasAttribute("data-book-chapter")
						? { book: outlineNote, part }
						: undefined,
				});
				return;
			}
			openPeek(target, trigger);
		},
		[openNote, openPeek, outlineChapter, outlineNote, returnToSource, selectedNoteFile],
	);

	const openFullReference = useCallback(
		(target: NoteLinkTarget) => {
			openNote(target.file, {
				anchor: target.anchor,
				rememberSource: true,
			});
		},
		[openNote],
	);

	const suggestions =
		searchFocused && searchQuery ? getSuggestions(searchQuery) : [];

	const catalog = (
		<SidebarCatalog
			theme={theme}
			searchQuery={searchQuery}
			searchFocused={searchFocused}
			suggestions={suggestions}
			searchResults={searchResults}
			searchLoading={searchLoading}
			expandedKeys={expandedKeys}
			selectedFile={selectedNoteFile}
			pendingFile={pendingFile}
			onSearchQueryChange={setSearchQuery}
			onSearchFocusedChange={setSearchFocused}
			onToggle={toggleKey}
			onOpen={(file, options) =>
				openNote(file, { ...options, focusReading: !desktop })
			}
			onPrefetch={prefetchNote}
		/>
	);
	const jumpToHeading = (id: string) => {
		const heading = document.getElementById(id);
		if (!heading || !contentRef.current?.contains(heading)) return;
		setPanel(null);
		heading.tabIndex = -1;
		heading.focus({ preventScroll: true });
		heading.scrollIntoView({ block: "start", behavior: "instant" });
	};
	const outline = headings.length > 0 && (
		<NoteOutline
			key={selectedNoteFile}
			headings={headings}
			contentRef={contentRef}
			onJump={jumpToHeading}
		/>
	);
	const openPage = (file: string) => openNote(file, { focusReading: true });
	const openLibrary = () => {
		noteRequestRef.current++;
		closePeek();
		setPendingFile(null);
		setPendingAnchor(null);
		setPendingCodeIndex(null);
		setReading(null);
		setReadingHistory([]);
		setSearchQuery("");
		setPanel(null);
		window.scrollTo({ top: 0, behavior: "instant" });
	};

	return (
		<div
			className="notes-page"
			style={
				{
					"--notes-paper": theme.bg,
					"--notes-ink": theme.text,
					"--notes-secondary": theme.textSec,
					"--notes-accent": theme.accent,
					"--notes-tint": theme.accentLight,
					"--notes-rule": theme.border,
				} as CSSProperties
			}
		>
			{noteLoading && selectedNote && (
				<div className="notes-loading-notice">
					<LoadingIndicator theme={theme} label={t("notes.loading")} compact />
				</div>
			)}
			{peek && (
				<Suspense fallback={null}>
					<NotePeek
						key={peek.key}
						activation={peek.activation}
						onPointerEnter={keepOpen}
						onPointerLeave={scheduleClose}
						target={peek.target}
						trigger={peek.trigger}
						theme={theme}
						mode={mode}
						onClose={closePeek}
						onOpenFull={openFullReference}
					/>
				</Suspense>
			)}
			{backToSource && !outlineChapter && (
				<button
					type="button"
					className="note-reading-return"
					aria-label="返回原阅读位置"
					title="返回原阅读位置"
					disabled={noteLoading}
					onClick={() => returnToSource()}
					style={{
						backgroundColor: theme.bg,
						color: theme.accent,
						borderColor: theme.border,
					}}
				>
					<span aria-hidden="true">←</span> 返回
				</button>
			)}
			<div
				className="notes-layout"
				data-catalog-collapsed={(desktop && catalogCollapsed) || undefined}
			>
				{desktop && (
					<aside className="notes-catalog-rail" aria-label={t("notes.catalog")}>
						<div className="notes-catalog-heading">
							{!catalogCollapsed && (
								<p className="notes-rail-label">{t("notes.catalog")}</p>
							)}
							<button
								type="button"
								aria-label={t(
									catalogCollapsed
										? "notes.expandCatalog"
										: "notes.collapseCatalog",
								)}
								title={t(
									catalogCollapsed
										? "notes.expandCatalog"
										: "notes.collapseCatalog",
								)}
								aria-expanded={!catalogCollapsed}
								aria-controls="notes-desktop-catalog"
								onClick={() => setCatalogCollapsed((open) => !open)}
							>
								<span className="notes-chevron" aria-hidden="true" />
							</button>
						</div>
						<div id="notes-desktop-catalog" hidden={catalogCollapsed}>
							{!catalogCollapsed && catalog}
						</div>
					</aside>
				)}
				<div className="notes-reading-area">
					{!desktop && !isNotesEmpty() && (
						<div
							className="notes-compact-nav"
							ref={toolbarRef}
							onBlur={(event) => {
								if (
									event.relatedTarget &&
									!event.currentTarget.contains(event.relatedTarget)
								)
									setPanel(null);
							}}
						>
							<div className="notes-compact-bar">
								{(["catalog", "outline"] as const).map(
									(name) =>
										(name === "catalog" || headings.length > 0) && (
											<button
												key={name}
												data-toggle={name}
												type="button"
												aria-controls={
													panel === name ? "notes-compact-panel" : undefined
												}
												aria-expanded={panel === name}
												onClick={() =>
													setPanel((open) => (open === name ? null : name))
												}
											>
												{t(
													name === "catalog"
														? "notes.catalog"
														: "notes.outline",
												)}
												<span className="notes-chevron" aria-hidden="true" />
											</button>
										),
								)}
							</div>
							{panel && (
								<div
									className="notes-compact-panel"
									id="notes-compact-panel"
									data-panel={panel}
								>
									{panel === "catalog" ? catalog : outline}
								</div>
							)}
						</div>
					)}
					<CodeReferenceProvider
						theme={theme}
						isDark={mode === "dark"}
						note={selectedNote}
						onOpenSource={openCodeSource}
					>
						{reading && navigation ? (
							<>
								<div className="notes-article-meta">
									<nav
										aria-label={t("notes.path")}
										className="notes-breadcrumbs"
									>
										<ol>
											<li>
												<button type="button" onClick={openLibrary}>
													{t("nav.notes")}
												</button>
											</li>
											{navigation.trail.map(({ key, title, file }) => (
												<li key={key}>
													{file ? (
														<button
															type="button"
															onClick={() => openPage(file)}
														>
															{title}
														</button>
													) : (
														<span>{title}</span>
													)}
												</li>
											))}
										</ol>
									</nav>
									{reading.note.date && (
										<time dateTime={reading.note.date}>
											{reading.note.date}
										</time>
									)}
								</div>
								<div
									key={outlineFile ?? reading.note.file}
									ref={contentRef}
									tabIndex={-1}
									data-note-content
									data-note-file={reading.note.file}
									aria-busy={noteLoading}
									className="notes-reading-content"
								>
									{!book && !reading.note.documentTree.children.some(
										(node) => node.type === "element" && node.tagName === "h1",
									) && (
										<h1 className="notes-fallback-title">
											{reading.note.title}
										</h1>
									)}
									<reading.Renderer
										documentTree={bookDocument ?? reading.note.documentTree}
										codeHighlights={reading.note.codeHighlights}
										theme={theme}
										isDark={mode === "dark"}
										resolveNoteHref={bookDocument ? resolveOutlineHref : resolveMarkdownNoteHref}
										onNoteOpen={openMarkdownNote}
										onBookPartSelect={outlineChapter ? returnToSource : undefined}
										onNoteLinkPointerEnter={book ? undefined : onNoteLinkPointerEnter}
										onNoteLinkPointerLeave={onNoteLinkPointerLeave}
										onNoteLinkFocus={book ? undefined : onNoteLinkFocus}
										onNoteLinkBlur={onNoteLinkBlur}
									/>
								</div>
								{(navigation.previous || navigation.next) && (
									<nav
										className="notes-pagination"
										aria-label={t("notes.adjacent")}
									>
										{(["previous", "next"] as const).map((direction) => {
											const page = navigation[direction];
											return (
												page && (
													<button
														key={direction}
														type="button"
														data-direction={direction}
														onPointerEnter={() => prefetchNote(page.file)}
														onFocus={() => prefetchNote(page.file)}
														onClick={() => openPage(page.file)}
													>
														<small>
															{t(
																direction === "previous"
																	? "notes.previous"
																	: "notes.next",
															)}
														</small>
														<span>
															{direction === "previous" && (
																<span aria-hidden="true">← </span>
															)}
															{page.title}
															{direction === "next" && (
																<span aria-hidden="true"> →</span>
															)}
														</span>
													</button>
												)
											);
										})}
									</nav>
								)}
							</>
						) : (
							<>
								<SectionTitle theme={theme}>{t("nav.notes")}</SectionTitle>
								{isNotesEmpty() ? (
									<p className="notes-empty">还没有笔记。</p>
								) : noteLoading ? (
									<LoadingIndicator theme={theme} label={t("notes.loading")} />
								) : (
									<ul
										className="notes-subjects"
										aria-label={t("notes.catalog")}
									>
										{sidebarTree.map((subject) => {
											const first = notesIndex.readingOrder[subject.key]?.[0];
											return (
												first && (
													<li key={subject.key}>
														<button
															type="button"
															onClick={() => openPage(first)}
														>
															<span>{subject.title}</span>
															<span className="notes-subject-count">
																{subject.noteCount}
																<span aria-hidden="true"> →</span>
															</span>
														</button>
													</li>
												)
											);
										})}
									</ul>
								)}
							</>
						)}
					</CodeReferenceProvider>
				</div>
				{desktop && reading && (
					<aside className="notes-section-rail">
						{outline && (
							<>
								<p className="notes-rail-label">{t("notes.outline")}</p>
								{outline}
							</>
						)}
						<ReadingPosition
							key={reading.note.file}
							theme={theme}
							showTrack={!outline}
						/>
					</aside>
				)}
			</div>
		</div>
	);
}
