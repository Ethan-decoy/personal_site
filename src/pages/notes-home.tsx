import {
	type CSSProperties,
	type PointerEvent,
	type Ref,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { LoadingIndicator } from "../components";
import { type Locale, useI18n } from "../i18n";
import {
	type NestedTreeNode,
	type NoteSuggestion,
	type SearchResult,
	getSuggestions,
	isDirectoryNode,
} from "../notes";
import type { Theme } from "../themes";
import "./notes-home.css";

const bookTopics = [
	{ key: "languages", zh: "编程语言", en: "Programming Languages" },
	{ key: "algorithms", zh: "算法与数据结构", en: "Algorithms & Data Structures" },
	{ key: "math", zh: "数学", en: "Mathematics" },
	{ key: "training", zh: "机器学习", en: "Machine Learning" },
	{ key: "vision", zh: "图像视觉", en: "Imaging & Vision" },
	{ key: "writing", zh: "写作与思考", en: "Writing & Reflection" },
	{ key: "other", zh: "其他笔记", en: "Other Notes" },
] as const;

type BookTopic = (typeof bookTopics)[number]["key"];

type BookDetails = {
	englishTitle?: string;
	primaryTopic: BookTopic;
	relatedTopics?: readonly BookTopic[];
	plate?: string;
	plateBackground?: "page";
	plateCredit?: string;
};
const bookDetails: Partial<Record<string, BookDetails>> = {
	agents: {
		primaryTopic: "other",
		plate: "agents.webp",
		plateBackground: "page",
	},
	algorithms: {
		englishTitle: "Algorithms",
		primaryTopic: "algorithms",
		plate: "algorithms.webp",
		plateBackground: "page",
	},
	"computer-vision": {
		englishTitle: "Computer Vision",
		primaryTopic: "vision",
		plate: "computer-vision.webp",
		plateBackground: "page",
		plateCredit:
			"Stanford Bunny · Stanford University Computer Graphics Laboratory",
	},
	cpp: {
		primaryTopic: "languages",
		plate: "cpp.webp",
		plateBackground: "page",
	},
	"deep-learning": {
		englishTitle: "Deep Learning",
		primaryTopic: "training",
		relatedTopics: ["math", "vision"],
		plate: "deep-learning.webp",
		plateBackground: "page",
	},
	essays: {
		englishTitle: "Essays",
		primaryTopic: "writing",
		plate: "essays.webp",
		plateBackground: "page",
	},
	"higher-mathematics": {
		englishTitle: "Higher Mathematics",
		primaryTopic: "math",
		plate: "higher-mathematics.webp",
		plateBackground: "page",
	},
	philosophy: {
		englishTitle: "Philosophy",
		primaryTopic: "writing",
		plate: "philosophy.webp",
		plateBackground: "page",
	},
	python: {
		primaryTopic: "languages",
		relatedTopics: ["training", "vision"],
		plate: "python.webp",
		plateBackground: "page",
	},
};

function firstReadableFile(book: NestedTreeNode): string | undefined {
	if (book.indexFile) return book.indexFile;
	for (const child of book.children) {
		const file = isDirectoryNode(child) ? firstReadableFile(child) : child.file;
		if (file) return file;
	}
}

function noteCount(book: NestedTreeNode, locale: Locale) {
	if (!book.noteCount) return locale === "zh" ? "全书目录" : "Book outline";
	return locale === "zh"
		? `${book.noteCount} 篇笔记`
		: `${book.noteCount} ${book.noteCount === 1 ? "note" : "notes"}`;
}

function localizedBookTitle(book: NestedTreeNode, locale: Locale) {
	return locale === "en" ? bookDetails[book.key]?.englishTitle ?? book.title : book.title;
}

type BookActions = {
	pendingFile: string | null;
	onOpen: (file: string, options?: { query?: string }) => void;
	onPrefetch: (file: string) => void;
};

function bookCatalog(books: NestedTreeNode[]) {
	return books.flatMap((book) => {
		const file = firstReadableFile(book);
		return file ? [{ book, file }] : [];
	});
}

function noteColors(theme: Theme) {
	return {
		"--paper": theme.bg,
		"--surface": theme.bgCard,
		"--ink": theme.text,
		"--muted": theme.textSec,
		"--accent": theme.accent,
		"--wash": theme.accentLight,
		"--rule": theme.border,
	} as CSSProperties;
}

function openBookProps(
	file: string,
	{ pendingFile, onOpen, onPrefetch }: BookActions,
	query?: string,
) {
	return {
		type: "button" as const,
		"aria-busy": pendingFile === file || undefined,
		onClick: () => onOpen(file, query ? { query } : undefined),
		onFocus: () => onPrefetch(file),
		onTouchStart: () => onPrefetch(file),
		onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => {
			if (event.pointerType === "mouse") onPrefetch(file);
		},
	};
}

type HomeProps = BookActions & {
	theme: Theme;
	headingRef?: Ref<HTMLHeadingElement>;
	books: NestedTreeNode[];
	expandedTopics: ReadonlySet<string>;
	onToggleTopic: (key: string) => void;
	noteLoadFailed: boolean;
	onRetryNote: () => void;
};

export default function NotesHome({
	theme,
	headingRef,
	books,
	expandedTopics,
	onToggleTopic,
	noteLoadFailed,
	onRetryNote,
	...actions
}: HomeProps) {
	const { locale, t } = useI18n();
	const zh = locale === "zh";
	const topicGridRef = useRef<HTMLElement>(null);
	const [topicColumnCount, setTopicColumnCount] = useState(1);
	const catalog = bookCatalog(books);
	const showTopics = catalog.length > 0;

	useLayoutEffect(() => {
		const grid = topicGridRef.current;
		if (!showTopics || !grid) return;
		let measuredWidth = -1;
		const measureColumns = (width: number) => {
			if (width === measuredWidth) return;
			measuredWidth = width;
			// The resolved grid retains a zero-width track for each empty auto-fit column.
			const tracks = getComputedStyle(grid).gridTemplateColumns;
			setTopicColumnCount(tracks.split(" ").length);
		};
		measureColumns(grid.getBoundingClientRect().width);
		const observer = new ResizeObserver(([entry]) =>
			measureColumns(entry.contentRect.width),
		);
		observer.observe(grid);
		return () => observer.disconnect();
	}, [showTopics]);

	function bookList(
		entries: typeof catalog,
		topicKey: BookTopic,
		headingId?: string,
	) {
		return (
			<ul
				className="books-catalog"
				aria-label={headingId ? undefined : zh ? "主要书目" : "Primary books"}
				aria-labelledby={headingId}
			>
				{entries.map(({ book, file }) => {
					const details = bookDetails[book.key];
					const title = localizedBookTitle(book, locale);
					const englishTitle = zh && details?.englishTitle !== title
						? details?.englishTitle
						: undefined;
					const plateCredit = details?.plateCredit;
					const englishId = englishTitle
						? `book-english-${topicKey}-${encodeURIComponent(book.key)}`
						: undefined;
					const creditId = plateCredit
						? `book-credit-${topicKey}-${encodeURIComponent(book.key)}`
						: undefined;
					return (
						<li key={book.key}>
							<button
								className="book-entry"
								aria-label={zh ? `打开《${title}》` : `Open ${title}`}
								aria-describedby={[englishId, creditId].filter(Boolean).join(" ") || undefined}
								{...openBookProps(file, actions)}
							>
								<span className="book-surface">
									{details?.plate && (
										<span
											className="book-plate"
											data-book-plate={book.key}
											data-background={details.plateBackground}
											title={plateCredit}
											aria-hidden="true"
											style={
												{
													"--book-drawing": `url("${import.meta.env.BASE_URL}assets/notes/bookplates/${details.plate}")`,
												} as CSSProperties
											}
										/>
									)}
									<span className="books-label">
										<strong>{title}</strong>
										{englishTitle && (
											<span className="books-label-en" id={englishId} lang="en">
												{englishTitle}
											</span>
										)}
									</span>
								</span>
								{plateCredit && (
									<span className="sr-only" id={creditId}>
										{zh ? "题图数据出自 " : "Scan data from "}
										{plateCredit}
									</span>
								)}
							</button>
						</li>
					);
				})}
			</ul>
		);
	}

	function topicsCatalog() {
		if (!catalog.length) {
			return (
				<p className="books-result-status">
					{zh ? "还没有收录书目。" : "No books have been added yet."}
				</p>
			);
		}

		const groups = bookTopics.flatMap(({ key, ...titles }) => {
			const primary: typeof catalog = [];
			const related: typeof catalog = [];
			for (const entry of catalog) {
				const details = bookDetails[entry.book.key];
				if ((details?.primaryTopic ?? "other") === key) primary.push(entry);
				else if (details?.relatedTopics?.includes(key)) related.push(entry);
			}
			return primary.length || related.length
				? [{ key, label: titles[locale], englishLabel: zh ? titles.en : undefined, primary, related }]
				: [];
		});
		const columnCount = Math.min(topicColumnCount, groups.length);
		const groupsPerColumn = groups.length / columnCount;
		const columns = Array.from({ length: columnCount }, (_, index) =>
			groups.slice(
				Math.ceil(index * groupsPerColumn),
				Math.ceil((index + 1) * groupsPerColumn),
			),
		);

		return (
			<section
				ref={topicGridRef}
				className="books-topics"
				aria-label={zh ? "笔记主题" : "Note topics"}
			>
				{columns.map((column) => (
					<div className="books-topic-column" key={column[0].key}>
						{column.map(({ key, label, englishLabel, primary, related }) => {
							const expanded = expandedTopics.has(key);
							const labelId = `books-topic-${key}-label`;
							const panelId = `books-topic-${key}-panel`;
							const relatedId = `books-topic-${key}-related`;
							return (
								<div className="books-topic" data-expanded={expanded} key={key}>
									<h2>
										<button
											className="books-topic-toggle"
											type="button"
											aria-expanded={expanded}
											aria-controls={panelId}
											aria-labelledby={labelId}
											onClick={(event) => {
												event.currentTarget
													.closest(".books-topic")
													?.toggleAttribute(
														"data-topic-instant",
														event.detail === 0,
													);
												onToggleTopic(key);
											}}
										>
											<span className="books-topic-sign" aria-hidden="true" />
											<span className="books-label" id={labelId}>
												<span>{label}</span>
												{englishLabel && (
													<span className="books-label-en" lang="en">
														{englishLabel}
													</span>
												)}
											</span>
										</button>
									</h2>
									<section
										className="books-topic-panel"
										id={panelId}
										aria-labelledby={labelId}
										inert={!expanded}
									>
										<div className="books-topic-clip">
											<div className="books-topic-content">
												{primary.length > 0 && bookList(primary, key)}
												{related.length > 0 && (
													<div className="books-topic-related">
														<h3 id={relatedId}>
															{zh ? "相关" : "Related books"}
														</h3>
														{bookList(related, key, relatedId)}
													</div>
												)}
											</div>
										</div>
									</section>
								</div>
							);
						})}
					</div>
				))}
			</section>
		);
	}

	return (
		<div className="books-home section-page-frame" style={noteColors(theme)}>
			<h1 ref={headingRef} tabIndex={-1} className="sr-only">
				{t("nav.notes")}
			</h1>
			{actions.pendingFile && (
				<div className="notes-loading-notice">
					<LoadingIndicator theme={theme} label={t("notes.loading")} compact />
				</div>
			)}
			{noteLoadFailed && (
				<div className="books-result-status">
					<span role="alert">{t("notes.loadFailed")}</span>
					<button type="button" className="text-action" onClick={onRetryNote}>
						{t("notes.retry")}
					</button>
				</div>
			)}
			{topicsCatalog()}
		</div>
	);
}

type SearchProps = BookActions & {
	theme: Theme;
	mount?: HTMLDivElement | null;
	books: NestedTreeNode[];
	query: string;
	onQueryChange: (query: string) => void;
	searchFocused: boolean;
	onSearchFocusedChange: (focused: boolean) => void;
	results: SearchResult[];
	searchLoading: boolean;
	searchFailed: boolean;
	onRetry: () => void;
};

const searchEntryDuration = 280;

export function NotesSearch({
	theme,
	mount,
	books,
	query,
	onQueryChange,
	searchFocused,
	onSearchFocusedChange,
	results,
	searchLoading,
	searchFailed,
	onRetry,
	...actions
}: SearchProps) {
	const { locale, t } = useI18n();
	const zh = locale === "zh";
	const panelId = useId();
	const toggleRef = useRef<HTMLButtonElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const resultsRef = useRef<HTMLUListElement>(null);
	const [compact, setCompact] = useState(false);
	const [entering, setEntering] = useState(true);
	const term = query.trim();
	const normalizedTerm = term.toLowerCase();
	const matchingBooks = term
		? bookCatalog(books).filter(
				({ book }) =>
					book.title.toLowerCase().includes(normalizedTerm) ||
					bookDetails[book.key]?.englishTitle?.toLowerCase().includes(normalizedTerm),
			)
		: [];
	const matchingFiles = new Set(matchingBooks.map((item) => item.file));
	const suggestions = searchFocused && term ? getSuggestions(query) : [];
	const matchingNotes: (NoteSuggestion & { category?: string })[] = [];
	for (const note of [...results, ...suggestions]) {
		if (matchingFiles.has(note.file)) continue;
		matchingFiles.add(note.file);
		matchingNotes.push(note);
	}

	useLayoutEffect(() => {
		if (!mount) return;
		const measure = () => {
			const rem = Number.parseFloat(
				getComputedStyle(document.documentElement).fontSize,
			);
			setCompact(mount.clientWidth < 16 * rem);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(mount);
		return () => observer.disconnect();
	}, [mount]);

	useEffect(() => {
		const timeout = window.setTimeout(
			() => setEntering(false),
			searchEntryDuration + 32,
		);
		return () => window.clearTimeout(timeout);
	}, []);

	useLayoutEffect(() => {
		if (compact && searchFocused)
			inputRef.current?.focus({ preventScroll: true });
	}, [compact, searchFocused]);

	function clearQuery() {
		onQueryChange("");
		inputRef.current?.focus({ preventScroll: true });
	}

	function closeCompactSearch() {
		onSearchFocusedChange(false);
		toggleRef.current?.focus({ preventScroll: true });
	}

	const hits = matchingBooks.length + matchingNotes.length;
	let status = zh ? `${hits} 条结果` : `${hits} results`;
	if (!hits)
		status = zh ? "没有找到匹配的书或笔记" : "No matching books or notes";
	if (searchLoading) status = zh ? "正在搜索全文…" : "Searching full text…";
	if (searchFailed) status = t("notes.searchFailed");
	const toggleLabel = searchFocused
		? zh
			? "关闭搜索"
			: "Close search"
		: zh
			? "搜索笔记"
			: "Search notes";

	return (
		<div
			className="notes-nav-search"
			data-compact={compact}
			data-entering={entering || undefined}
			style={
				{
					...noteColors(theme),
					"--search-entry-duration": `${searchEntryDuration}ms`,
				} as CSSProperties
			}
			onFocusCapture={() => setEntering(false)}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget))
					onSearchFocusedChange(false);
			}}
		>
			{compact && (
				<button
					ref={toggleRef}
					className="notes-search-toggle"
					type="button"
					aria-label={toggleLabel}
					title={toggleLabel}
					aria-expanded={searchFocused}
					aria-controls={searchFocused ? panelId : undefined}
					onClick={() => onSearchFocusedChange(!searchFocused)}
				>
					<svg
						aria-hidden="true"
						width="19"
						height="19"
						viewBox="0 0 20 20"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.5"
						strokeLinecap="round"
					>
						{searchFocused ? (
							<path d="m5 5 10 10M15 5 5 15" />
						) : (
							<>
								<circle cx="8.5" cy="8.5" r="5.25" />
								<path d="m12.5 12.5 4 4" />
							</>
						)}
					</svg>
				</button>
			)}
			{(!compact || searchFocused) && (
				<search
					id={panelId}
					className="notes-search-panel"
					aria-label={zh ? "笔记全文搜索" : "Search all notes"}
					onFocus={() => onSearchFocusedChange(true)}
					onKeyDown={(event) => {
						if (event.nativeEvent.isComposing || event.key !== "Escape") return;
						if (!compact && !query) return;
						event.preventDefault();
						onQueryChange("");
						if (compact) closeCompactSearch();
						else inputRef.current?.focus({ preventScroll: true });
					}}
				>
					<div className="books-search">
						<span className="books-search-glass" aria-hidden="true" />
						<input
							ref={inputRef}
							type="search"
							aria-label={
								zh
									? "搜索书名、篇名或正文"
									: "Search books, titles or full text"
							}
							value={query}
							onChange={(event) => onQueryChange(event.target.value)}
							onKeyDown={(event) => {
								if (event.nativeEvent.isComposing) return;
								if (event.key === "ArrowDown") {
									const firstResult =
										resultsRef.current?.querySelector("button");
									if (firstResult) {
										event.preventDefault();
										firstResult.focus();
									}
								}
								if (event.key === "Enter") {
									event.preventDefault();
									if (matchingBooks[0]) actions.onOpen(matchingBooks[0].file);
									else if (term && !searchLoading && matchingNotes[0])
										actions.onOpen(matchingNotes[0].file, { query: term });
								}
							}}
						/>
						{query && (
							<button
								className="books-clear"
								type="button"
								onClick={clearQuery}
								aria-label={zh ? "清除搜索" : "Clear search"}
							>
								×
							</button>
						)}
					</div>
					{term && searchFocused && (
						<section
							className="books-results"
							aria-label={zh ? "搜索结果" : "Search results"}
							data-notes-search-results="combined"
						>
							<div className="books-result-status">
								<output>{status}</output>
								{searchFailed && (
									<button
										type="button"
										className="text-action"
										onClick={() => {
											inputRef.current?.focus({ preventScroll: true });
											onRetry();
										}}
									>
										{t("notes.retry")}
									</button>
								)}
							</div>
							<ul ref={resultsRef}>
								{matchingBooks.map(({ book, file }) => (
									<li key={file}>
										<button
											className="book-result"
											data-notes-search-result={file}
											{...openBookProps(file, actions)}
										>
											<strong>{localizedBookTitle(book, locale)}</strong>
											<span>
												{zh ? "书籍" : "Book"} · {noteCount(book, locale)}
											</span>
										</button>
									</li>
								))}
								{matchingNotes.map((note) => (
									<li key={note.file}>
										<button
											className="book-result"
											data-notes-search-result={note.file}
											{...openBookProps(note.file, actions, term)}
										>
											<strong>{note.title}</strong>
											{note.category && <span>{note.category}</span>}
										</button>
									</li>
								))}
							</ul>
						</section>
					)}
				</search>
			)}
		</div>
	);
}
