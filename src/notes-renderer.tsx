import {
	type CSSProperties,
	Children,
	type ComponentPropsWithoutRef,
	type HTMLAttributes,
	type MouseEvent,
	type ReactElement,
	type ReactNode,
	cloneElement,
	isValidElement,
	useCallback,
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import "katex/dist/katex.min.css";
import { bookOutlineLabels, buildBookDirectory, revealOutlineTarget } from "./book-outline";
import { CodeReferencePin } from "./code-reference";
import { useI18n } from "./i18n";
import "./markdown-answers.css";
import "./markdown-tabs.css";
import {
	BookSectionBrowser,
	MarkdownTabs,
	MarkdownTabsProvider,
	revealNoteTab,
	useBookPartVisible,
} from "./markdown-tabs";
import {
	type NoteExcerptOptions,
	namespaceNoteIds,
	rehypeNoteExcerpt,
} from "./note-excerpt";
import {
	type NoteBody,
	codeHighlightKey,
	readMarkdownCodeBlock,
} from "./note-markdown";
import {
	type NoteContent,
	type NoteLinkTarget,
	getLoadedNote,
	loadNote,
	resolveNoteHref as resolveDirectoryHref,
} from "./notes";
import { noteHref } from "./notes/location";

// Notes supplies the frame. The code surface uses the stock Shiki themes.
const CODE_FRAME_THEMES = {
	light: {
		bg: "#FFFFFF",
		text: "#000000",
		headerBg: "#D5E1E9",
		border: "#718A9B",
		label: "#293E4B",
		accent: "#004C9E",
		success: "#075B1D",
		error: "#A31525",
	},
	dark: {
		bg: "#1E1E1E",
		text: "#D4D4D4",
		headerBg: "#0D171F",
		border: "#526877",
		label: "#A7B1BB",
		accent: "#79C0FF",
		success: "#7EE787",
		error: "#FF8A82",
	},
};

/* ---- Code blocks: <pre> is the only block-level rendering seam ---- */
interface CodeElementProps {
	className?: string;
	children?: ReactNode;
}

function InlineCode({ className, children }: CodeElementProps) {
	return (
		<code className={className || "markdown-inline-code"}>{children}</code>
	);
}

function Illustration({
	children,
	...props
}: ComponentPropsWithoutRef<"figure">) {
	const { t } = useI18n();
	const figure = useRef<HTMLElement>(null);
	const defaultId = useId();
	const [overflow, setOverflow] = useState(false);

	useLayoutEffect(() => {
		const viewport = figure.current?.querySelector<HTMLElement>(
			":scope > .markdown-illustration-scroll",
		);
		if (!viewport) return;
		const measure = () =>
			setOverflow(viewport.scrollWidth > viewport.clientWidth);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(viewport);
		for (const image of viewport.querySelectorAll("img"))
			observer.observe(image);
		return () => observer.disconnect();
	}, []);

	const parts = Children.toArray(children);
	const findPart = (name: string) =>
		parts.find(
			(part): part is ReactElement<HTMLAttributes<HTMLElement>> =>
				isValidElement<HTMLAttributes<HTMLElement>>(part) &&
				part.props.className?.split(/\s+/).includes(name) === true,
		);
	const viewport = findPart("markdown-illustration-scroll");
	if (viewport) {
		const hint = findPart("markdown-illustration-hint");
		const id = hint?.props.id || defaultId;
		const hintProps = { id, hidden: !overflow };
		const describedBy = viewport.props["aria-describedby"];
		const index = parts.indexOf(viewport);
		if (overflow && !describedBy?.split(/\s+/).includes(id)) {
			parts[index] = cloneElement(viewport, {
				"aria-describedby": describedBy ? `${describedBy} ${id}` : id,
			});
		}
		if (hint) {
			parts[parts.indexOf(hint)] = cloneElement(hint, hintProps);
		} else {
			parts.splice(
				index + 1,
				0,
				<p key={id} {...hintProps} className="markdown-illustration-hint">
					{t("notes.illustrationScroll")}
				</p>,
			);
		}
	}
	return (
		<figure {...props} ref={figure}>
			{parts}
		</figure>
	);
}

type CopyStatus = "idle" | "copied" | "error";

function CodeBlockCopyIcon({ status }: { status: CopyStatus }) {
	if (status === "copied") {
		return (
			<svg
				aria-hidden="true"
				className="markdown-code-copy-icon"
				fill="none"
				focusable="false"
				viewBox="0 0 24 24"
			>
				<path
					d="m5 12 4 4L19 6"
					stroke="currentColor"
					strokeLinecap="round"
					strokeLinejoin="round"
					strokeWidth="1.8"
				/>
			</svg>
		);
	}

	if (status === "error") {
		return (
			<svg
				aria-hidden="true"
				className="markdown-code-copy-icon"
				fill="none"
				focusable="false"
				viewBox="0 0 24 24"
			>
				<path
					d="m7 7 10 10M17 7 7 17"
					stroke="currentColor"
					strokeLinecap="round"
					strokeWidth="1.8"
				/>
			</svg>
		);
	}

	return (
		<svg
			aria-hidden="true"
			className="markdown-code-copy-icon"
			fill="none"
			focusable="false"
			viewBox="0 0 24 24"
		>
			<rect
				height="13"
				rx="2"
				stroke="currentColor"
				strokeWidth="1.7"
				width="13"
				x="8"
				y="8"
			/>
			<path
				d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"
				stroke="currentColor"
				strokeLinecap="round"
				strokeWidth="1.7"
			/>
		</svg>
	);
}

async function writeCodeToClipboard(value: string): Promise<void> {
	if (navigator.clipboard && window.isSecureContext) {
		try {
			await navigator.clipboard.writeText(value);
			return;
		} catch {
			// Fall through for browsers that expose Clipboard API but deny access.
		}
	}

	const activeElement =
		document.activeElement instanceof HTMLElement
			? document.activeElement
			: null;
	const textArea = document.createElement("textarea");
	textArea.value = value;
	textArea.setAttribute("readonly", "");
	textArea.style.position = "fixed";
	textArea.style.left = "-9999px";
	textArea.style.top = "-9999px";
	document.body.appendChild(textArea);

	let copied = false;
	try {
		textArea.select();
		textArea.setSelectionRange(0, value.length);
		copied = document.execCommand("copy");
	} finally {
		textArea.remove();
		activeElement?.focus({ preventScroll: true });
	}

	if (!copied) throw new Error("Unable to copy code");
}

export function CodeBlockCopyButton({ value }: { value: string }) {
	const [status, setStatus] = useState<CopyStatus>("idle");
	const resetTimer = useRef<number | null>(null);

	useEffect(
		() => () => {
			if (resetTimer.current !== null) {
				window.clearTimeout(resetTimer.current);
			}
		},
		[],
	);

	async function handleCopy() {
		if (resetTimer.current !== null) {
			window.clearTimeout(resetTimer.current);
		}

		try {
			await writeCodeToClipboard(value);
			setStatus("copied");
		} catch {
			setStatus("error");
		}

		resetTimer.current = window.setTimeout(() => {
			setStatus("idle");
			resetTimer.current = null;
		}, 1800);
	}

	return (
		<>
			<button
				aria-label={status === "error" ? "重新复制代码" : "复制代码"}
				className="markdown-code-copy"
				data-copy-state={status}
				onClick={handleCopy}
				type="button"
			>
				<CodeBlockCopyIcon status={status} />
			</button>
			<output aria-atomic="true" className="sr-only">
				{status === "copied"
					? "代码已复制"
					: status === "error"
						? "复制失败，请重试"
						: ""}
			</output>
		</>
	);
}

function CodeBlockFrame({
	value,
	language,
	highlightedHtml,
	isDark,
	showReference,
}: {
	value: string;
	language: string;
	highlightedHtml?: string;
	isDark: boolean;
	showReference: boolean;
}) {
	const sourceRef = useRef<HTMLElement>(null);
	return (
		<figure ref={sourceRef} className="not-prose markdown-code-block">
			<figcaption className="markdown-code-toolbar">
				<span className="markdown-code-language">{language || "text"}</span>
				<div className="markdown-code-actions">
					{showReference && (
						<CodeReferencePin
							value={value}
							language={language}
							highlightedHtml={highlightedHtml}
							sourceRef={sourceRef}
						/>
					)}
					<CodeBlockCopyButton value={value} />
				</div>
			</figcaption>
			<CodeBlockContent
				value={value}
				language={language}
				highlightedHtml={highlightedHtml}
				isDark={isDark}
			/>
		</figure>
	);
}

export function CodeBlockContent({
	language,
	value,
	highlightedHtml,
	isDark,
	focusable = false,
}: {
	language: string;
	value: string;
	highlightedHtml?: string;
	isDark: boolean;
	focusable?: boolean;
}) {
	const markup =
		highlightedHtml === undefined ? undefined : { __html: highlightedHtml };
	return (
		<pre tabIndex={focusable ? 0 : undefined}>
			<code
				className={language ? "language-" + language : undefined}
				data-code-theme={markup && (isDark ? "dark" : "light")}
				// biome-ignore lint/security/noDangerouslySetInnerHtml: the build generates escaped Shiki markup from the original code
				dangerouslySetInnerHTML={markup}
			>
				{markup ? undefined : value}
			</code>
		</pre>
	);
}

/* ---- Function Plot component ---- */
function makePlotFn(expr: string): (x: number) => number {
	const fn = new Function(
		"x",
		`with(Math){return(${expr.replace(/;/g, "")})}`,
	) as (x: number) => number;
	return fn;
}

function parseRange(raw: string): [number, number] | null {
	const inner = raw.replace(/^\[?\s*/, "").replace(/\s*\]?$/, "");
	const parts = inner.split(",").map((s) => {
		const expression = s.trim();
		try {
			return Function(`with(Math){return(${expression})}`)();
		} catch {
			return Number.NaN;
		}
	});
	return parts.length === 2 && parts.every((n) => !Number.isNaN(n))
		? (parts as [number, number])
		: null;
}

interface PlotPoint {
	x: number;
	y: number | null;
}

interface PlotModel {
	points: PlotPoint[];
	yMin: number;
	yMax: number;
}

function percentile(sorted: number[], q: number): number {
	if (sorted.length === 1) return sorted[0];
	const index = (sorted.length - 1) * q;
	const lower = Math.floor(index);
	const upper = Math.ceil(index);
	if (lower === upper) return sorted[lower];
	const weight = index - lower;
	return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

function getPlotYRange(values: number[]): [number, number] | null {
	if (values.length === 0) return null;

	const sorted = [...values].sort((a, b) => a - b);
	const fullMin = sorted[0];
	const fullMax = sorted[sorted.length - 1];
	const fullRange = fullMax - fullMin;
	const robustMin = percentile(sorted, 0.02);
	const robustMax = percentile(sorted, 0.98);
	const robustRange = robustMax - robustMin;

	let yMin = fullMin;
	let yMax = fullMax;
	if (robustRange > 0 && fullRange / robustRange > 8) {
		yMin = robustMin;
		yMax = robustMax;
	}

	const yPad = (yMax - yMin) * 0.12 || 1;
	yMin -= yPad;
	yMax += yPad;

	if (yMin > 0) yMin = 0;
	if (yMax < 0) yMax = 0;

	return [yMin, yMax];
}

function buildPlotModel(
	fnExpr: string,
	xMin: number,
	xMax: number,
	samples: number,
): PlotModel | null {
	const fn = makePlotFn(fnExpr);
	const points: PlotPoint[] = [];
	const values: number[] = [];

	for (let i = 0; i <= samples; i++) {
		const x = xMin + ((xMax - xMin) * i) / samples;
		try {
			const y = fn(x);
			if (Number.isFinite(y)) {
				points.push({ x, y });
				values.push(y);
			} else {
				points.push({ x, y: null });
			}
		} catch {
			points.push({ x, y: null });
		}
	}

	const yRange = getPlotYRange(values);
	if (!yRange) return null;
	return { points, yMin: yRange[0], yMax: yRange[1] };
}

function PlotCanvas({
	fnExpr,
	xMin,
	xMax,
	strokeColor,
	isDark,
}: {
	fnExpr: string;
	xMin: number;
	xMax: number;
	strokeColor: string;
	isDark: boolean;
}) {
	const ref = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		const canvas = ref.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const dpr = window.devicePixelRatio || 1;
		const cssW = canvas.clientWidth;
		if (cssW === 0) return;
		const cssH = Math.max(200, Math.min(300, cssW * 0.45));
		canvas.style.height = `${cssH}px`;
		canvas.width = cssW * dpr;
		canvas.height = cssH * dpr;
		ctx.scale(dpr, dpr);

		const samples = Math.max(cssW * 2, 400);
		const model = buildPlotModel(fnExpr, xMin, xMax, samples);
		if (!model) return;
		const { points, yMin, yMax } = model;

		const pad = { top: 12, right: 16, bottom: 24, left: 42 };
		const pw = cssW - pad.left - pad.right;
		const ph = cssH - pad.top - pad.bottom;

		const toX = (v: number) => pad.left + ((v - xMin) / (xMax - xMin)) * pw;
		const toY = (v: number) => pad.top + (1 - (v - yMin) / (yMax - yMin)) * ph;

		// helpers
		function niceStep(range: number, targetTicks: number): number {
			const rough = range / targetTicks;
			const mag = 10 ** Math.floor(Math.log10(rough));
			const residual = rough / mag;
			let nice: number;
			if (residual <= 1.5) nice = 1;
			else if (residual <= 3.5) nice = 2;
			else if (residual <= 7.5) nice = 5;
			else nice = 10;
			return nice * mag;
		}

		const gridColor = isDark ? "#333344" : "#e8e4e0";
		const axisColor = isDark ? "#777788" : "#555";
		const labelColor = isDark ? "#9999aa" : "#777";

		// grid
		const xStep = niceStep(xMax - xMin, 8);
		const yStep = niceStep(yMax - yMin, 6);

		ctx.strokeStyle = gridColor;
		ctx.lineWidth = 0.5;
		for (let v = Math.ceil(xMin / xStep) * xStep; v <= xMax; v += xStep) {
			ctx.beginPath();
			ctx.moveTo(toX(v), pad.top);
			ctx.lineTo(toX(v), pad.top + ph);
			ctx.stroke();
		}
		for (let v = Math.ceil(yMin / yStep) * yStep; v <= yMax; v += yStep) {
			ctx.beginPath();
			ctx.moveTo(pad.left, toY(v));
			ctx.lineTo(pad.left + pw, toY(v));
			ctx.stroke();
		}

		// axes
		ctx.strokeStyle = axisColor;
		ctx.lineWidth = 1;
		if (yMin <= 0 && yMax >= 0) {
			ctx.beginPath();
			ctx.moveTo(pad.left, toY(0));
			ctx.lineTo(pad.left + pw, toY(0));
			ctx.stroke();
		}
		if (xMin <= 0 && xMax >= 0) {
			ctx.beginPath();
			ctx.moveTo(toX(0), pad.top);
			ctx.lineTo(toX(0), pad.top + ph);
			ctx.stroke();
		}

		// labels
		ctx.fillStyle = labelColor;
		ctx.font = "10px sans-serif";
		ctx.textAlign = "center";
		for (let v = Math.ceil(xMin / xStep) * xStep; v <= xMax; v += xStep) {
			const label =
				Math.abs(v) < 1e-10 ? "0" : Number(v.toPrecision(4)).toString();
			ctx.fillText(label, toX(v), cssH - 4);
		}
		ctx.textAlign = "right";
		for (let v = Math.ceil(yMin / yStep) * yStep; v <= yMax; v += yStep) {
			const label =
				Math.abs(v) < 1e-10 ? "0" : Number(v.toPrecision(4)).toString();
			ctx.fillText(label, pad.left - 4, toY(v) + 3);
		}

		// curve
		ctx.strokeStyle = strokeColor;
		ctx.lineWidth = 2;
		ctx.lineJoin = "round";
		ctx.lineCap = "round";
		ctx.beginPath();
		let drawing = false;
		let prevY: number | null = null;
		const ySpan = yMax - yMin;
		for (const point of points) {
			const { x, y } = point;
			if (y === null || y < yMin || y > yMax) {
				drawing = false;
				prevY = null;
				continue;
			}

			const cy = toY(y);
			if (prevY !== null && Math.abs(y - prevY) > ySpan * 0.75) {
				drawing = false;
			}
			if (!drawing) {
				ctx.moveTo(toX(x), cy);
				drawing = true;
			} else {
				ctx.lineTo(toX(x), cy);
			}
			prevY = y;
		}
		ctx.stroke();
	}, [fnExpr, xMin, xMax, strokeColor, isDark]);

	return (
		<div style={{ minHeight: 220 }}>
			<canvas
				ref={ref}
				style={{
					display: "block",
					width: "100%",
					height: "100%",
					borderRadius: "8px",
				}}
			/>
		</div>
	);
}

function Plot({
	fn,
	range,
	accent,
	isDark,
}: { fn?: string; range?: string; accent?: string; isDark?: boolean }) {
	const fnExpr = fn || "Math.cos(x)";
	const [xMin, xMax] = range
		? (parseRange(range) ?? [-Math.PI * 2, Math.PI * 2])
		: [-Math.PI * 2, Math.PI * 2];
	const stroke = accent || "#2563eb";
	const dk = isDark ?? false;
	return (
		<PlotCanvas
			fnExpr={fnExpr}
			xMin={xMin}
			xMax={xMax}
			strokeColor={stroke}
			isDark={dk}
		/>
	);
}

interface NoteLinkAdapter {
	resolveNoteHref?: (href: string) => NoteLinkTarget | null;
	onNoteOpen?: (target: NoteLinkTarget, trigger: HTMLAnchorElement) => void;
	onNoteLinkPointerEnter?: (
		target: NoteLinkTarget,
		trigger: HTMLAnchorElement,
	) => void;
	onNoteLinkPointerLeave?: (trigger: HTMLAnchorElement) => void;
	onNoteLinkFocus?: (
		target: NoteLinkTarget,
		trigger: HTMLAnchorElement,
	) => void;
	onNoteLinkBlur?: (
		trigger: HTMLAnchorElement,
		relatedTarget: EventTarget | null,
	) => void;
	excerptIdPrefix?: string;
}

type BookDirectoryProps = {
	file: string;
	theme: ThemeColors;
	dark: boolean;
	onNoteOpen: NoteLinkAdapter["onNoteOpen"];
};

function useBookDirectory(file: string) {
	const [directory, setDirectory] = useState<NoteContent | false | undefined>(
		() => getLoadedNote(file),
	);
	const loading = useRef(false);
	const openDirectory = useCallback(() => {
		if (loading.current) return;
		const cached = getLoadedNote(file);
		if (cached) {
			setDirectory(cached);
			return;
		}
		loading.current = true;
		setDirectory(undefined);
		void loadNote(file)
			.then((note) => setDirectory(note ?? false))
			.catch(() => setDirectory(false))
			.finally(() => { loading.current = false; });
	}, [file]);
	return { directory, openDirectory };
}

function BookDirectoryContents({
	file,
	theme,
	dark,
	onNoteOpen,
	hasReference,
	sectionGroup,
	compact,
	directory,
	openDirectory,
}: BookDirectoryProps & ReturnType<typeof useBookDirectory> & {
	hasReference?: boolean;
	sectionGroup?: string;
	compact?: boolean;
}) {
	const { t, locale } = useI18n();
	const { extension, guide, loadFailed, retry } = bookOutlineLabels[locale];
	const idPrefix = `book-${useId().replace(/[^a-z0-9_-]/gi, "")}-`;
	const resolveHref = useCallback(
		(href: string) => resolveDirectoryHref(href, file),
		[file],
	);
	const documentTree = useMemo(
		() => directory ? buildBookDirectory(
			directory.documentTree,
			file,
			resolveHref,
			extension,
			compact ? { guide, sectionGroup } : undefined,
		) : undefined,
		[directory, file, resolveHref, extension, compact, guide, sectionGroup],
	);
	if (directory && documentTree) {
		return (
			<div className={sectionGroup ? "book-part-directory" : "book-directory-content"}>
				<MarkdownPreview
					documentTree={documentTree}
					codeHighlights={directory.codeHighlights}
					theme={theme}
					isDark={dark}
					resolveNoteHref={resolveHref}
					onNoteOpen={onNoteOpen}
					inlineIdPrefix={idPrefix}
				/>
			</div>
		);
	}
	if (directory === false) {
		return (
			<div className="book-directory-status" role="status">
				{loadFailed}
				<button type="button" className="text-action" onClick={openDirectory}>
					{retry}
				</button>
			</div>
		);
	}
	return hasReference ? null : (
		<output className="book-directory-status">
			<span className="book-directory-spinner" aria-hidden="true" />
			<span className="sr-only">{t("notes.loading")}</span>
		</output>
	);
}

function BookDirectoryFold({
	file,
	theme,
	dark,
	onNoteOpen,
	hasReference,
	children,
	...props
}: ComponentPropsWithoutRef<"details"> & BookDirectoryProps & {
	hasReference: boolean;
}) {
	const state = useBookDirectory(file);
	return (
		<details
			{...props}
			data-book-directory-loaded={state.directory ? "" : undefined}
			onToggle={(event) => {
				if (event.target === event.currentTarget && event.currentTarget.open)
					state.openDirectory();
			}}
		>
			{children}
			<BookDirectoryContents
				{...state}
				file={file}
				theme={theme}
				dark={dark}
				onNoteOpen={onNoteOpen}
				hasReference={hasReference}
				compact={props.className?.includes("book-section-choice")}
			/>
		</details>
	);
}

function BookPartDirectory(props: BookDirectoryProps & { sectionGroup: string }) {
	const state = useBookDirectory(props.file);
	const visible = useBookPartVisible();
	useEffect(() => {
		if (visible) state.openDirectory();
	}, [visible, state.openDirectory]);
	return <BookDirectoryContents {...state} {...props} compact />;
}

function isPlainLinkClick(event: MouseEvent<HTMLAnchorElement>) {
	return (
		!event.defaultPrevented &&
		event.button === 0 &&
		!event.altKey &&
		!event.ctrlKey &&
		!event.metaKey &&
		!event.shiftKey &&
		(!event.currentTarget.target || event.currentTarget.target === "_self")
	);
}

function noteAssetUrl(url: string | undefined) {
	if (url?.startsWith("/assets/")) {
		return `${import.meta.env.BASE_URL}${url.slice(1)}`;
	}
}

/* ---- Components factory (avoids TS type conflict with custom Plot) ---- */
function makeComponents(
	dark: boolean,
	theme: ThemeColors,
	noteLinks: NoteLinkAdapter,
	codeHighlights: NoteBody["codeHighlights"] | undefined,
	showCodeReferences: boolean,
): Components {
	return {
		span: ({ node, children, ...props }) => {
			const data = node?.data;
			const html =
				data && "noteMathHtml" in data ? data.noteMathHtml : undefined;
			if (typeof html === "string") {
				return <span {...props} dangerouslySetInnerHTML={{ __html: html }} />;
			}
			return <span {...props}>{children}</span>;
		},
		a: ({ node: _node, href, children, ...props }) => {
			if (!href) return <span>{children}</span>;
			const assetUrl = noteAssetUrl(href);
			if (assetUrl) {
				return (
					<a {...props} href={assetUrl}>
						{children}
					</a>
				);
			}
			if (
				noteLinks.excerptIdPrefix &&
				href.startsWith(`#${noteLinks.excerptIdPrefix}`)
			) {
				const originalHref = `#${href.slice(1 + noteLinks.excerptIdPrefix.length)}`;
				const targetInNote = noteLinks.resolveNoteHref?.(originalHref);
				return (
					<a
						{...props}
						href={targetInNote ? noteHref(targetInNote) : href}
						onClick={(event) => {
							if (!isPlainLinkClick(event)) return;
							event.preventDefault();
							const article = event.currentTarget.closest("article");
							const target = Array.from(
								article?.querySelectorAll("[id]") ?? [],
							).find((element) => element.id === href.slice(1));
							if (!target) return;
							if (
								targetInNote &&
								target.matches("figure.markdown-illustration") &&
								article?.closest("[data-note-preview-scroll]") &&
								noteLinks.onNoteOpen
							) {
								noteLinks.onNoteOpen(targetInNote, event.currentTarget);
								return;
							}
							revealOutlineTarget(target);
							revealNoteTab(target, () => {
								const scrollRoot = article?.closest(
									"[data-note-preview-scroll]",
								);
								if (scrollRoot) {
									const offset =
										target.getBoundingClientRect().top -
										scrollRoot.getBoundingClientRect().top;
									scrollRoot.scrollTop += offset;
								} else {
									target.scrollIntoView({ block: "nearest" });
								}
							});
						}}
					>
						{children}
					</a>
				);
			}
			if (href.startsWith("http")) {
				return (
					<a {...props} href={href} target="_blank" rel="noopener noreferrer">
						{children}
					</a>
				);
			}
			const noteTarget = noteLinks.resolveNoteHref?.(href) ?? null;
			if (noteTarget && noteLinks.onNoteOpen) {
				return (
					<a
						{...props}
						href={noteHref(noteTarget)}
						onPointerEnter={(event) => {
							if (
								event.pointerType === "mouse" &&
								window.matchMedia("(any-hover: hover) and (any-pointer: fine)")
									.matches
							) {
								noteLinks.onNoteLinkPointerEnter?.(
									noteTarget,
									event.currentTarget,
								);
							}
						}}
						onPointerLeave={(event) => {
							if (event.pointerType === "mouse")
								noteLinks.onNoteLinkPointerLeave?.(event.currentTarget);
						}}
						onFocus={(event) => {
							if (event.currentTarget.matches(":focus-visible"))
								noteLinks.onNoteLinkFocus?.(noteTarget, event.currentTarget);
						}}
						onBlur={(event) =>
							noteLinks.onNoteLinkBlur?.(
								event.currentTarget,
								event.relatedTarget,
							)
						}
						onClick={(e) => {
							if (!isPlainLinkClick(e)) return;
							e.preventDefault();
							noteLinks.onNoteOpen?.(noteTarget, e.currentTarget);
						}}
						className="inline-flex items-center gap-0.5"
					>
						{children}
					</a>
				);
			}
			return (
				<a {...props} href={href}>
					{children}
				</a>
			);
		},
		figure: ({ node: _node, ...props }) =>
			props.className?.split(/\s+/).includes("markdown-illustration") ? (
				<Illustration {...props} />
			) : (
				<figure {...props} />
			),
		img: ({ node: _node, src, alt, ...props }) => (
			<img
				{...props}
				src={noteAssetUrl(src) ?? src}
				alt={alt ?? ""}
				loading={props.loading ?? "lazy"}
				decoding={props.decoding ?? "async"}
			/>
		),
		div: ({ node, children, ...props }) => {
			const file = node?.properties.dataBookPartDirectory;
			const sectionGroup = node?.properties.dataBookSectionGroup;
			if (typeof file === "string" && typeof sectionGroup === "string") {
				return (
					<BookPartDirectory
						key={file}
						file={file}
						sectionGroup={sectionGroup}
						theme={theme}
						dark={dark}
						onNoteOpen={noteLinks.onNoteOpen}
					/>
				);
			}
			if (props.className === "book-section-browser") {
				return <BookSectionBrowser {...props}>{children}</BookSectionBrowser>;
			}
			const label = node?.properties.dataNoteTabs;
			if (typeof label === "string" && label.trim()) {
				const defaultTab = node?.properties.dataNoteTabsDefault;
				const syncGroup = node?.properties.dataNoteTabsSync;
				const partPicker = node?.properties.dataBookPartPicker;
				return (
					<MarkdownTabs
						label={label.trim()}
						partPicker={typeof partPicker === "string" ? partPicker : undefined}
						bookLayout={node?.properties.dataBookPartLayout === "list" ? "list" : "chapters"}
						defaultTab={
							typeof defaultTab === "string" ? defaultTab.trim() : undefined
						}
						syncGroup={
							typeof syncGroup === "string" ? syncGroup.trim() : undefined
						}
					>
						{children}
					</MarkdownTabs>
				);
			}
			return <div {...props}>{children}</div>;
		},
		details: ({ node, children, ...props }) => {
			const file = node?.properties.dataBookDirectory;
			return typeof file === "string" ? (
				<BookDirectoryFold
					{...props}
					key={file}
					file={file}
					theme={theme}
					dark={dark}
					onNoteOpen={noteLinks.onNoteOpen}
					hasReference={Boolean(node?.properties.dataBookReference)}
				>
					{children}
				</BookDirectoryFold>
			) : <details {...props}>{children}</details>;
		},
		table: ({ node: _node, children, ...props }) => (
			<div className="markdown-table-scroll">
				<table {...props}>{children}</table>
			</div>
		),
		code: ({ className, children }: CodeElementProps) => (
			<InlineCode className={className}>{children}</InlineCode>
		),
		pre: ({ node }) => {
			const { language, value } = readMarkdownCodeBlock(node);
			if (language === "plot") {
				return (
					<div className="not-prose markdown-plot-block">
						<Plot fn={value.trim()} accent={theme.accent} isDark={dark} />
					</div>
				);
			}
			return (
				<CodeBlockFrame
					language={language}
					value={value}
					highlightedHtml={codeHighlights?.[codeHighlightKey(language, value)]}
					isDark={dark}
					showReference={showCodeReferences}
				/>
			);
		},
	};
}

/* ---- Main renderer ---- */
interface ThemeColors {
	accent: string;
	text?: string;
	textSec?: string;
	borderLight?: string;
}

export function markdownThemeVariables(
	theme: ThemeColors,
	dark: boolean,
): CSSProperties {
	const syntax = dark ? CODE_FRAME_THEMES.dark : CODE_FRAME_THEMES.light;
	return {
		"--markdown-accent": theme.accent,
		"--markdown-inline-border": `color-mix(in srgb, ${theme.accent} 44%, transparent)`,
		"--markdown-inline-bg": `${theme.accent}${dark ? "1A" : "14"}`,
		"--markdown-term-border": `${theme.accent}${dark ? "40" : "33"}`,
		"--markdown-term-bg": `${theme.accent}${dark ? "1A" : "0F"}`,
		"--syntax-bg": syntax.bg,
		"--syntax-header-bg": syntax.headerBg,
		"--syntax-text": syntax.text,
		"--syntax-border": syntax.border,
		"--syntax-label": syntax.label,
		"--syntax-accent": syntax.accent,
		"--syntax-error": syntax.error,
		"--syntax-success": syntax.success,
	} as CSSProperties;
}

export function MarkdownPreview({
	documentTree,
	codeHighlights,
	theme,
	isDark,
	resolveNoteHref,
	onNoteOpen,
	onNoteLinkPointerEnter,
	onNoteLinkPointerLeave,
	onNoteLinkFocus,
	onNoteLinkBlur,
	excerpt,
	inlineIdPrefix,
}: {
	documentTree: NoteBody["documentTree"];
	codeHighlights?: NoteBody["codeHighlights"];
	theme: ThemeColors;
	isDark?: boolean;
	excerpt?: NoteExcerptOptions;
	inlineIdPrefix?: string;
} & Omit<NoteLinkAdapter, "excerptIdPrefix">) {
	const dark = isDark ?? false;
	const components = useMemo(
		() =>
			makeComponents(
				dark,
				theme,
				{
					resolveNoteHref,
					onNoteOpen,
					onNoteLinkPointerEnter,
					onNoteLinkPointerLeave,
					onNoteLinkFocus,
					onNoteLinkBlur,
					excerptIdPrefix: excerpt?.idPrefix ?? inlineIdPrefix,
				},
				codeHighlights,
				!inlineIdPrefix,
			),
		[
			dark,
			theme,
			codeHighlights,
			resolveNoteHref,
			onNoteOpen,
			onNoteLinkPointerEnter,
			onNoteLinkPointerLeave,
			onNoteLinkFocus,
			onNoteLinkBlur,
			excerpt?.idPrefix,
			inlineIdPrefix,
		],
	);

	const excerptAnchor = excerpt?.anchor;
	const excerptIdPrefix = excerpt?.idPrefix;
	const rehypePlugins = useMemo(() => {
		// The excerpt and URL transforms edit their input tree.
		const loadDocument = () => () => structuredClone(documentTree);
		return excerptIdPrefix
			? [
					loadDocument,
					() =>
						rehypeNoteExcerpt({
							anchor: excerptAnchor ?? null,
							idPrefix: excerptIdPrefix,
						}),
				]
			: inlineIdPrefix
				? [loadDocument, () => (tree: NoteBody["documentTree"]) => namespaceNoteIds(tree, inlineIdPrefix)]
				: [loadDocument];
	}, [documentTree, excerptAnchor, excerptIdPrefix, inlineIdPrefix]);

	const markdownStyle = markdownThemeVariables(theme, dark);

	return (
		<article className="w-full">
			<div
				className={`markdown-prose w-full max-w-none prose prose-ocean${dark ? " dark" : ""}`}
				style={markdownStyle}
			>
				<MarkdownTabsProvider>
					<ReactMarkdown
						rehypePlugins={rehypePlugins}
						components={components}
					/>
				</MarkdownTabsProvider>
			</div>
		</article>
	);
}
