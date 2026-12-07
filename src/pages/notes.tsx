import {
	type CSSProperties,
	type MemoExoticComponent,
	type ReactNode,
	Suspense,
	lazy,
	memo,
	useCallback,
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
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
import {
	CodeReferenceProvider,
	findCodeReferenceBlock,
	scrollToCodeReferenceBlock,
} from "../code-reference";
import { LoadingIndicator } from "../components";
import { useI18n } from "../i18n";
import { hiddenNoteTabPanel, revealNoteTab } from "../markdown-tabs";
import {
	type NestedTreeNode,
	type NoteContent,
	type NoteLinkTarget,
	type SearchResult,
	getInitialExpandedKeys,
	getSidebarTree,
	isDirectoryNode,
	loadNote,
	resolveNoteHref as resolveCatalogNoteHref,
	searchNotes,
} from "../notes";
import { type NoteLocation, noteHref } from "../notes/location";
import {
	revealFileInExpandedKeys,
	toggleExpandedKey,
} from "../notes/sidebar-state";
import { getPreferredScrollBehavior } from "../scroll-behavior";
import type { Theme, ThemeMode } from "../themes";
import { useNotePeek } from "../use-note-peek";
import NotesHome, { NotesSearch } from "./notes-home";
import NotesSectionTools, { type SectionScroll } from "./notes-section-tools";

const sidebarTree = getSidebarTree();
const HOME_TOPICS_STORAGE_KEY = "notes-home-expanded-topics";
const SIDEBAR_BRANCH_TRANSITION_MS = 180;
const SIDEBAR_BRANCH_UNMOUNT_BUFFER_MS = 80;
type NoteRenderer = MemoExoticComponent<
	typeof import("../notes-renderer").MarkdownPreview
>;
let noteRendererPromise: Promise<NoteRenderer> | undefined;

function readExpandedHomeTopics(): Set<string> {
	if (typeof window === "undefined") return new Set();

	try {
		const saved: unknown = JSON.parse(
			window.localStorage.getItem(HOME_TOPICS_STORAGE_KEY) ?? "[]",
		);
		if (Array.isArray(saved)) {
			return new Set(
				saved.filter((key): key is string => typeof key === "string"),
			);
		}
	} catch {
		// Fall back to the collapsed state when the preference cannot be read.
	}
	return new Set();
}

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
	bookRoot = false,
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
	bookRoot?: boolean;
	theme: Theme;
	depth: number;
	expandedKeys: Set<string>;
	onToggle: (key: string) => void;
	selectedFile: string | null;
	pendingFile: string | null;
	onOpen: (file: string) => void;
	onPrefetch: (file: string) => void;
}) {
	const expanded = bookRoot || expandedKeys.has(node.key);
	const nodeIndent = depth === 0 ? 0 : node.sidebarAfter === undefined ? 8 : 16;

	const hasChildren = node.children.length > 0;
	const highlightedFile = pendingFile ?? selectedFile;
	const selectedIndex =
		node.indexFile !== null && node.indexFile === highlightedFile;
	const pendingIndex = pendingFile !== null && node.indexFile === pendingFile;
	const branchId = useId();

	return (
		<div style={{ marginLeft: nodeIndent }}>
			{!bookRoot && (
				<div
					className="notes-sidebar-row flex w-full items-center"
					data-active={selectedIndex || undefined}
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
							className={`truncate ${depth === 0 ? "font-semibold" : "font-medium"}`}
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
							aria-current={
								node.indexFile === selectedFile ? "page" : undefined
							}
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
			)}
			{hasChildren && (
				<CollapsibleBranch expanded={expanded} id={branchId}>
					<div
						className={bookRoot ? undefined : "ml-2 border-l pl-1"}
						style={{ borderColor: theme.border }}
					>
						{node.children.map((child) =>
							isDirectoryNode(child) ? (
								<SidebarNode
									key={child.key}
									node={child}
									theme={theme}
									depth={bookRoot ? 0 : depth + 1}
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
									className="notes-sidebar-row w-full py-1.5 pl-3 pr-2 text-left leading-5"
									data-active={highlightedFile === child.file || undefined}
									onClick={() => onOpen(child.file)}
									onPointerEnter={() => onPrefetch(child.file)}
									onFocus={() => onPrefetch(child.file)}
									onTouchStart={() => onPrefetch(child.file)}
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
	book,
	theme,
	expandedKeys,
	selectedFile,
	pendingFile = null,
	onToggle,
	onOpen,
	onPrefetch,
}: {
	book?: NestedTreeNode;
	theme: Theme;
	expandedKeys: Set<string>;
	selectedFile: string | null;
	pendingFile?: string | null;
	onToggle: (key: string) => void;
	onOpen: (file: string) => void;
	onPrefetch: (file: string) => void;
}) {
	return (
		<>
			{(book ? [book] : sidebarTree).map((node) => (
				<SidebarNode
					key={node.key}
					node={node}
					bookRoot={Boolean(book)}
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

type ReadingPosition = {
	location: NoteLocation;
	offsetFromReaderTop: number;
	outline?: BookOutlinePosition;
	sectionAnchor?: string;
};

type ReadingDirection = "back" | "forward";
type ReaderPanel = "notes-book-catalog" | "notes-section-outline";
const emptyReadingHistory: Record<ReadingDirection, ReadingPosition[]> = {
	back: [],
	forward: [],
};

type OpenNoteOptions = {
	anchor?: string | null;
	recordPosition?: boolean;
	fromSectionOutline?: boolean;
	codeIndex?: number;
	query?: string;
	historyMove?: { direction: ReadingDirection; target: ReadingPosition };
	focusReader?: boolean;
};

function requestedSection(location: NoteLocation, options: OpenNoteOptions) {
	if (options.historyMove) return options.historyMove.target.sectionAnchor ?? null;
	return options.codeIndex === undefined ? location.anchor : null;
}

function sectionScrollTop(heading: Element) {
	const bounds = heading.getBoundingClientRect();
	const opening = heading.nextElementSibling?.getBoundingClientRect();
	const openingBottom = opening
		? Math.max(bounds.bottom, Math.min(opening.bottom, opening.top + 64))
		: bounds.bottom;
	const readingTop =
		Number.parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
	const current = window.scrollY;
	const viewport = window.innerHeight;
	if (bounds.top >= readingTop - 1 && openingBottom <= viewport) return current;
	const maxScroll = (document.scrollingElement?.scrollHeight ?? viewport) - viewport;
	return Math.max(0, Math.min(maxScroll, current + bounds.top - readingTop));
}

function scrollToNoteSection(
	heading: Element,
	content: HTMLElement,
	selection: SectionScroll,
	isCurrent: () => boolean,
) {
	const start = selection.scrollY;
	const target = sectionScrollTop(heading);
	const distance = Math.abs(target - start);
	const viewport = window.innerHeight;
	const distant = distance > viewport;
	const animate = getPreferredScrollBehavior() === "smooth";
	let frame = 0;
	let headingArrival: Animation | undefined;
	let contentArrival: Animation | undefined;

	const move = (top: number) => {
		window.scrollTo({ top, behavior: "instant" });
		// The outline follows scroll changes from outside this transition.
		selection.scrollY = window.scrollY;
	};
	const highlightHeading = () => {
		const style = getComputedStyle(heading);
		const accent = style.getPropertyValue("--reader-tool-accent");
		headingArrival = heading.animate(
			[{ color: accent }, { color: style.color }],
			{ duration: 320, easing: "ease-out" },
		);
	};

	if (animate && distance > 1 && !distant) {
		const duration = 180 + 60 * (distance / viewport);
		const started = performance.now();
		const tick = (now: number) => {
			if (!isCurrent() || Math.abs(window.scrollY - selection.scrollY) > 1) return;
			const progress = Math.min(1, Math.max(0, (now - started) / duration));
			const eased = 1 - (1 - progress) ** 3;
			move(start + (target - start) * eased);
			if (progress < 1) frame = requestAnimationFrame(tick);
			else highlightHeading();
		};
		frame = requestAnimationFrame(tick);
	} else {
		if (distance > 1) move(target);
		if (animate) {
			if (distant) {
				contentArrival = content.animate([{ opacity: 0.76 }, { opacity: 1 }], {
					duration: 160,
					easing: "ease-out",
				});
			}
			highlightHeading();
		}
	}

	return () => {
		cancelAnimationFrame(frame);
		headingArrival?.cancel();
		contentArrival?.cancel();
	};
}

function findSearchHit(content: HTMLElement, query: string) {
	const term = query.trim().toLowerCase();
	if (!term) return null;

	const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
	let hiddenMatch: HTMLElement | null = null;
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const parent = node.parentElement;
		if (
			!parent ||
			parent.closest('[aria-hidden="true"]') ||
			!node.textContent?.toLowerCase().includes(term)
		)
			continue;
		if (
			!hiddenNoteTabPanel(parent) &&
			!hiddenOutlineContent(parent) &&
			!parent.closest(".markdown-answer:not([open])")
		) {
			return parent;
		}
		hiddenMatch ??= parent;
	}
	return hiddenMatch;
}

export default function NotesPage({
	theme,
	mode,
	location,
	searchMount,
	onLocationChange,
}: {
	theme: Theme;
	mode?: ThemeMode;
	location: NoteLocation | null;
	searchMount?: HTMLDivElement | null;
	onLocationChange: (location: NoteLocation | null) => void;
}) {
	const { t, locale } = useI18n();
	const [expandedKeys, setExpandedKeys] = useState<Set<string>>(
		getInitialExpandedKeys,
	);
	const [expandedHomeTopics, setExpandedHomeTopics] = useState(
		readExpandedHomeTopics,
	);
	const [openReaderPanel, setOpenReaderPanel] = useState<ReaderPanel | null>(
		null,
	);
	const [reading, setReading] = useState<{
		note: NoteContent;
		Renderer: NoteRenderer;
		location: NoteLocation;
		options: OpenNoteOptions;
	} | null>(null);
	const selectedNote = reading?.note ?? null;
	const selectedNoteFile = selectedNote?.file ?? null;
	const currentBook = sidebarTree.find((node) =>
		selectedNoteFile?.startsWith(`./${node.key}/`),
	);
	const book =
		currentBook?.indexFile === selectedNoteFile ? currentBook : undefined;
	const readerRef = useRef<HTMLDivElement>(null);
	const sectionScroll = useRef<SectionScroll | null>(null);
	const currentReadingLocation = useRef<NoteLocation | null>(null);
	const returningToNotesHome = useRef(false);
	const requestedOpen = useRef<{
		location: NoteLocation;
		options: OpenNoteOptions;
	} | null>(null);
	const [failedLocation, setFailedLocation] = useState<NoteLocation | null>(
		null,
	);
	const noteLoadFailed = Boolean(location && location === failedLocation);
	const pendingFile =
		location && location !== reading?.location && !noteLoadFailed
			? location.file
			: null;
	const noteLoading = pendingFile !== null;
	const [readingHistory, setReadingHistory] = useState(emptyReadingHistory);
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
	useEffect(() => {
		void loadMarkdownRenderer().catch(() => undefined);
	}, []);

	const [searchQuery, setSearchQuery] = useState("");
	const [searchFocused, setSearchFocused] = useState(false);
	const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
	const [searchLoading, setSearchLoading] = useState(false);
	const [searchFailed, setSearchFailed] = useState(false);
	const [searchAttempt, setSearchAttempt] = useState(0);
	const retrySearch = () => setSearchAttempt((attempt) => attempt + 1);

	// biome-ignore lint/correctness/useExhaustiveDependencies: retry runs the same full-text query again.
	useEffect(() => {
		let cancelled = false;
		setSearchFailed(false);
		setSearchResults([]);
		if (!searchQuery.trim()) {
			setSearchLoading(false);
			return;
		}

		setSearchLoading(true);
		const timer = window.setTimeout(() => {
			void searchNotes(searchQuery)
				.then((results) => {
					if (!cancelled) setSearchResults(results);
				})
				.catch(() => {
					if (!cancelled) setSearchFailed(true);
				})
				.finally(() => {
					if (!cancelled) setSearchLoading(false);
				});
		}, 120);

		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [searchQuery, searchAttempt]);

	useEffect(() => {
		if (!openReaderPanel) return;
		const panel = document.getElementById(openReaderPanel);
		const trigger = document.querySelector<HTMLButtonElement>(
			`button[aria-controls="${openReaderPanel}"]`,
		);
		const dismissOutside = ({ target }: Event) => {
			if (
				target instanceof Node &&
				!panel?.contains(target) &&
				!trigger?.contains(target)
			)
				setOpenReaderPanel(null);
		};
		const dismissOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.isComposing || event.defaultPrevented)
				return;
			setOpenReaderPanel(null);
			trigger?.focus({ preventScroll: true });
		};
		document.addEventListener("pointerdown", dismissOutside);
		document.addEventListener("focusin", dismissOutside);
		document.addEventListener("keydown", dismissOnEscape);
		return () => {
			document.removeEventListener("pointerdown", dismissOutside);
			document.removeEventListener("focusin", dismissOutside);
			document.removeEventListener("keydown", dismissOnEscape);
		};
	}, [openReaderPanel]);

	const toggleKey = useCallback((key: string) => {
		setExpandedKeys((previous) => toggleExpandedKey(previous, key));
	}, []);

	const toggleHomeTopic = (key: string) => {
		const next = toggleExpandedKey(expandedHomeTopics, key);
		setExpandedHomeTopics(next);
		try {
			window.localStorage.setItem(
				HOME_TOPICS_STORAGE_KEY,
				JSON.stringify([...next]),
			);
		} catch {
			// Keep the in-memory selection when storage is unavailable.
		}
	};

	useEffect(() => {
		setFailedLocation(null);
		closePeek();
		setSearchFocused(false);

		if (!location) {
			if (currentReadingLocation.current) setSearchQuery("");
			currentReadingLocation.current = null;
			sectionScroll.current = null;
			setReading(null);
			setReadingHistory(emptyReadingHistory);
			setOpenReaderPanel(null);
			return;
		}

		const requested =
			requestedOpen.current?.location === location
				? requestedOpen.current
				: null;
		const options = requested?.options ?? {};
		const sourceLocation = currentReadingLocation.current;
		const sourceReader = readerRef.current;
		const source = sourceLocation &&
			sourceReader && {
				location: sourceLocation,
				offsetFromReaderTop: -sourceReader.getBoundingClientRect().top,
				outline: outlinePosition(sourceReader),
				sectionAnchor: sectionScroll.current?.location === sourceLocation
					? sectionScroll.current.anchor
					: undefined,
			};
		let cancelled = false;
		const isCurrent = () =>
			!cancelled && (!requested || requestedOpen.current === requested);

		void Promise.all([loadNote(location.file), loadMarkdownRenderer()])
			.then(([note, Renderer]) => {
				if (!isCurrent()) return;
				if (!note) {
					onLocationChange(null);
					return;
				}

				if (source) {
					const { historyMove } = options;
					if (historyMove) {
						const { direction } = historyMove;
						const opposite = direction === "back" ? "forward" : "back";
						setReadingHistory((previous) => ({
							...previous,
							[direction]: previous[direction].slice(0, -1),
							[opposite]: [...previous[opposite], source],
						}));
					} else if (
						source.location.file !== location.file ||
						source.location.anchor !== location.anchor ||
						options.recordPosition ||
						options.codeIndex !== undefined ||
						options.query
					) {
						setReadingHistory((previous) => ({
							back: [...previous.back, source],
							forward: [],
						}));
					}
				}

				currentReadingLocation.current = location;
				setReading({ note, Renderer, location, options });
				setOpenReaderPanel(null);
				setSearchQuery("");
				setExpandedKeys((previous) =>
					revealFileInExpandedKeys(previous, note.file),
				);
			})
			.catch(() => {
				if (isCurrent()) setFailedLocation(location);
			});

		return () => {
			cancelled = true;
		};
	}, [location, closePeek, onLocationChange]);

	useLayoutEffect(() => {
		const content = readerRef.current;
		if (!reading || !content) return;
		const { note, location, options } = reading;
		const sectionAnchor = requestedSection(location, options);
		sectionScroll.current = null;
		const rememberSectionScroll = () => {
			if (!sectionAnchor) return null;
			const selection = {
				location,
				anchor: sectionAnchor,
				scrollY: window.scrollY,
			};
			sectionScroll.current = selection;
			return selection;
		};

		if (options.focusReader) content.focus({ preventScroll: true });
		const restore = options.historyMove?.target;
		if (restore) {
			restoreOutlinePosition(content, restore.outline);
			const readerTop = window.scrollY + content.getBoundingClientRect().top;
			window.scrollTo({
				top: readerTop + restore.offsetFromReaderTop,
				behavior: "instant",
			});
			rememberSectionScroll();
			return;
		}
		if (options.codeIndex !== undefined) {
			const block = findCodeReferenceBlock(note.file, options.codeIndex);
			if (block) {
				scrollToCodeReferenceBlock(block, "instant");
				return;
			}
		}

		const target = location.anchor
			? Array.from(content.querySelectorAll("[id]")).find(
					(element) => element.id === location.anchor,
				)
			: options.query && findSearchHit(content, options.query);
		if (!target) {
			window.scrollTo({ top: 0, behavior: "instant" });
			return;
		}

		revealOutlineTarget(target);
		const openedAnswers: HTMLDetailsElement[] = [];
		let answer = target.closest<HTMLDetailsElement>(".markdown-answer");
		while (answer) {
			if (!answer.open) {
				answer.setAttribute("data-note-revealing", "");
				answer.open = true;
				openedAnswers.push(answer);
			}
			answer = answer.parentElement?.closest(".markdown-answer") ?? null;
		}

		let cancelled = false;
		let stopSectionMotion: (() => void) | undefined;
		revealNoteTab(target, () => {
			if (cancelled) return;
			const selection = options.fromSectionOutline
				? rememberSectionScroll()
				: null;
			if (selection) {
				stopSectionMotion = scrollToNoteSection(target, content, selection, () =>
					sectionScroll.current === selection &&
					requestedOpen.current?.location === location,
				);
				return;
			}
			target.scrollIntoView({
				behavior: location.anchor ? "instant" : getPreferredScrollBehavior(),
				block: location.anchor ? "start" : "center",
			});
			rememberSectionScroll();
		});
		const clearReveal = () => {
			for (const answer of openedAnswers)
				answer.removeAttribute("data-note-revealing");
		};
		const frame = requestAnimationFrame(clearReveal);
		return () => {
			cancelled = true;
			stopSectionMotion?.();
			cancelAnimationFrame(frame);
			clearReveal();
		};
	}, [reading]);

	const openNote = useCallback(
		(file: string, options: OpenNoteOptions = {}) => {
			const target = { file, anchor: options.anchor ?? null };
			requestedOpen.current = { location: target, options };
			onLocationChange(target);
		},
		[onLocationChange],
	);

	const openFromCatalog = (file: string, options?: { query?: string }) => {
		openNote(file, { ...options, focusReader: true });
	};

	const jumpToSection = (anchor: string) => {
		if (!selectedNoteFile) return;
		const heading = document.getElementById(anchor);
		openNote(selectedNoteFile, {
			anchor,
			focusReader: true,
			recordPosition: Boolean(
				heading && readerRef.current?.contains(heading) &&
				Math.abs(sectionScrollTop(heading) - window.scrollY) > 1,
			),
			fromSectionOutline: true,
		});
	};

	const retryNote = () => {
		if (!location) return;
		const requested = requestedOpen.current;
		openNote(location.file, {
			...(requested?.location === location ? requested.options : {}),
			anchor: location.anchor,
		});
	};

	const openCodeSource = useCallback(
		(file: string, blockIndex: number) => {
			openNote(file, { codeIndex: blockIndex });
		},
		[openNote],
	);

	const prefetchNote = useCallback((file: string) => {
		void preloadNoteReader(file).catch(() => undefined);
	}, []);

	const resolveMarkdownNoteHref = useCallback(
		(href: string) =>
			selectedNoteFile ? resolveCatalogNoteHref(href, selectedNoteFile) : null,
		[selectedNoteFile],
	);
	const selectedPart = reading?.options.historyMove?.target.outline?.part;
	const bookDocument = useMemo(() => {
		if (!book || !selectedNote) return;
		return buildBookOutline(
			selectedNote.documentTree,
			book,
			resolveMarkdownNoteHref,
			Boolean(selectedNote.sidebarGroups),
			bookOutlineLabels[locale],
			{ part: selectedPart },
		);
	}, [book, selectedNote, resolveMarkdownNoteHref, selectedPart, locale]);

	const moveReadingHistory = (direction: ReadingDirection) => {
		const history = readingHistory[direction];
		const target = history[history.length - 1];
		if (!target || noteLoading) return;
		openNote(target.location.file, {
			anchor: target.location.anchor,
			historyMove: { direction, target },
			focusReader: true,
		});
	};

	const returnToNotesHome = () => {
		returningToNotesHome.current = true;
		requestedOpen.current = null;
		onLocationChange(null);
		window.scrollTo({ top: 0, behavior: "instant" });
	};

	const focusHomeHeading = useCallback((heading: HTMLHeadingElement | null) => {
		if (!heading || !returningToNotesHome.current) return;
		returningToNotesHome.current = false;
		heading.focus({ preventScroll: true });
	}, []);

	const openMarkdownNote = useCallback(
		(target: NoteLinkTarget, trigger: HTMLAnchorElement) => {
			if (target.file === selectedNoteFile) {
				if (target.anchor) openNote(target.file, { anchor: target.anchor });
				return;
			}
			if (selectedNoteFile?.endsWith("/_index.md")) {
				openNote(target.file, {
					anchor: target.anchor,
					focusReader: true,
				});
				return;
			}
			openPeek(target, trigger);
		},
		[openNote, openPeek, selectedNoteFile],
	);

	const openFullReference = useCallback(
		(target: NoteLinkTarget) => {
			openNote(target.file, { anchor: target.anchor });
		},
		[openNote],
	);

	const sidebarProps = {
		theme,
		expandedKeys,
		selectedFile: selectedNoteFile,
		pendingFile,
		onToggle: toggleKey,
		onPrefetch: prefetchNote,
	};

	const backPosition = readingHistory.back[readingHistory.back.length - 1];
	const backToOutline = Boolean(backPosition?.outline);
	const readingActions = [
		{
			label: t("notes.readingHome"),
			path: "m3.5 10.5 8.5-7 8.5 7M5.5 9v11h13V9M10 20v-6h4v6",
			onClick: returnToNotesHome,
		},
		{
			label: t(
				backToOutline ? "notes.readingBackToOutline" : "notes.readingBack",
			),
			path: backToOutline
				? "m7 8-4 4 4 4M3 12h8m3-6h7m-7 6h7m-7 6h7"
				: "m11 6-6 6 6 6M5 12h14",
			disabled: noteLoading || !backPosition,
			onClick: () => moveReadingHistory("back"),
		},
		{
			label: t("notes.readingForward"),
			path: "m13 6 6 6-6 6M19 12H5",
			disabled: noteLoading || readingHistory.forward.length === 0,
			onClick: () => moveReadingHistory("forward"),
		},
	];

	const reader = location && reading && (
		<div
			className="notes-reader"
			data-book-outline={Boolean(book)}
			style={
				{
					"--reader-paper": theme.bg,
					"--reader-ink": theme.text,
					"--reader-tool-surface": theme.bgDeep,
					"--reader-tool-rule": theme.border,
					"--reader-tool-ink": theme.textSec,
					"--reader-tool-accent": theme.accent,
					"--reader-tool-wash": theme.accentLight,
				} as CSSProperties
			}
		>
			{noteLoading && (
				<div className="notes-loading-notice">
					<LoadingIndicator theme={theme} label={t("notes.loading")} compact />
				</div>
			)}
			{noteLoadFailed && (
				<div className="notes-loading-notice">
					<div
						className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm"
						style={{ backgroundColor: theme.bg, borderColor: theme.border }}
					>
						<span role="alert">{t("notes.loadFailed")}</span>
						<button
							type="button"
							className="underline underline-offset-2"
							style={{ color: theme.accent }}
							onClick={retryNote}
						>
							{t("notes.retry")}
						</button>
					</div>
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
			<div
				className={
					book
						? "section-page-frame notes-book-outline-frame"
						: "notes-reader-frame"
				}
			>
				<div className={book ? "notes-book-outline-tools" : "notes-reader-start"}>
					<nav
						className="notes-reading-navigation"
						aria-label={t("notes.readingNavigation")}
					>
						{readingActions.map(({ label, path, disabled, onClick }) => (
							<button
								key={label}
								type="button"
								aria-label={label}
								title={label}
								disabled={disabled}
								onClick={onClick}
							>
								<svg
									aria-hidden="true"
									width="20"
									height="20"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									strokeWidth="1.65"
									strokeLinecap="round"
									strokeLinejoin="round"
								>
									<path d={path} />
								</svg>
							</button>
						))}
					</nav>
					{currentBook && !book && currentBook.children.length > 0 && (
						<button
							type="button"
							className="notes-reader-trigger notes-catalog-trigger"
							aria-label={t("notes.catalog")}
							title={t("notes.catalog")}
							aria-expanded={openReaderPanel === "notes-book-catalog"}
							aria-controls="notes-book-catalog"
							onClick={() =>
								setOpenReaderPanel((open) =>
									open === "notes-book-catalog" ? null : "notes-book-catalog",
								)
							}
						>
							<svg
								aria-hidden="true"
								width="20"
								height="20"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.5"
								strokeLinecap="round"
							>
								<rect x="4.5" y="4.5" width="15" height="15" rx="2" />
								<path d="M9 4.5v15M12 8.5h4M12 12h4M12 15.5h2.5" />
							</svg>
						</button>
					)}
					{currentBook && !book && (
						<nav
							id="notes-book-catalog"
							className="notes-book-catalog notes-reader-panel"
							aria-label={t("notes.catalog")}
							data-open={openReaderPanel === "notes-book-catalog"}
						>
							{currentBook.indexFile ? (
								<a
									className="notes-reader-book-name"
									href={noteHref({ file: currentBook.indexFile, anchor: null })}
									onClick={(event) => {
										if (
											event.metaKey ||
											event.ctrlKey ||
											event.shiftKey ||
											event.altKey
										)
											return;
										event.preventDefault();
										if (currentBook.indexFile)
											openFromCatalog(currentBook.indexFile);
									}}
								>
									{currentBook.title}
								</a>
							) : (
								<span className="notes-reader-book-name">
									{currentBook.title}
								</span>
							)}
							{currentBook.children.length > 0 && (
								<div className="notes-book-catalog-list">
									<SidebarCatalog
										{...sidebarProps}
										book={currentBook}
										onOpen={openFromCatalog}
									/>
								</div>
							)}
						</nav>
					)}
				</div>
				<div
					className={`${book ? "" : "notes-reader-article "}motion-safe:[animation:fade-up_250ms_ease-out_both]`}
				>
					<CodeReferenceProvider
						theme={theme}
						isDark={mode === "dark"}
						note={selectedNote}
						onOpenSource={openCodeSource}
					>
						<div
							key={reading.note.file}
							ref={readerRef}
							tabIndex={-1}
							data-note-content
							data-note-file={reading.note.file}
							aria-busy={noteLoading}
							className="notes-reading-content"
						>
							<reading.Renderer
								documentTree={bookDocument ?? reading.note.documentTree}
								codeHighlights={reading.note.codeHighlights}
								theme={theme}
								isDark={mode === "dark"}
								resolveNoteHref={resolveMarkdownNoteHref}
								onNoteOpen={openMarkdownNote}
								onNoteLinkPointerEnter={
									book ? undefined : onNoteLinkPointerEnter
								}
								onNoteLinkPointerLeave={onNoteLinkPointerLeave}
								onNoteLinkFocus={book ? undefined : onNoteLinkFocus}
								onNoteLinkBlur={onNoteLinkBlur}
							/>
						</div>
					</CodeReferenceProvider>
				</div>
				{!book && (
					<NotesSectionTools
						key={reading.note.file}
						location={reading.location}
						requestedAnchor={requestedSection(reading.location, reading.options)}
						sectionScroll={sectionScroll}
						contentRef={readerRef}
						outlineOpen={openReaderPanel === "notes-section-outline"}
						onToggleOutline={() =>
							setOpenReaderPanel((open) =>
								open === "notes-section-outline"
									? null
									: "notes-section-outline",
							)
						}
						onJump={jumpToSection}
					/>
				)}
			</div>
		</div>
	);

	const bookActions = {
		theme,
		books: sidebarTree,
		pendingFile,
		onOpen: openFromCatalog,
		onPrefetch: prefetchNote,
	};
	return (
		<div className="notes-workspace">
			{searchMount &&
				createPortal(
					<NotesSearch
						{...bookActions}
						mount={searchMount}
						query={searchQuery}
						onQueryChange={(query) => {
							if (location && !reading) onLocationChange(null);
							setSearchQuery(query);
						}}
						searchFocused={searchFocused}
						onSearchFocusedChange={setSearchFocused}
						results={searchResults}
						searchLoading={searchLoading}
						searchFailed={searchFailed}
						onRetry={retrySearch}
					/>,
					searchMount,
				)}
			{reader ?? (
				<NotesHome
					{...bookActions}
					headingRef={focusHomeHeading}
					expandedTopics={expandedHomeTopics}
					onToggleTopic={toggleHomeTopic}
					noteLoadFailed={noteLoadFailed}
					onRetryNote={retryNote}
				/>
			)}
		</div>
	);
}
