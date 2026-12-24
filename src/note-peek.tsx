import {
	type CSSProperties,
	useCallback,
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { getFigureExcerpt } from "./note-excerpt";
import {
	type NoteContent,
	type NoteLinkTarget,
	getLoadedNote,
	loadNote,
	resolveNoteHref,
} from "./notes";
import { MarkdownPreview } from "./notes-renderer";
import type { Theme, ThemeMode } from "./themes";

interface PeekVisit {
	target: NoteLinkTarget;
	scrollTop: number;
}

function positionNearLink(
	trigger: HTMLElement,
	isFigure: boolean,
): CSSProperties {
	const width = window.innerWidth;
	const height = window.visualViewport?.height ?? window.innerHeight;
	if (width < 640) {
		return { left: 0, bottom: 0, width: "100%", maxHeight: height * 0.78 };
	}
	const rect = trigger.getBoundingClientRect();
	const panelWidth = Math.min(isFigure ? 760 : 560, width - 32);
	const panelHeight = isFigure ? 620 : 444;
	const below = height - rect.bottom - 24;
	const above = rect.top - 24;
	// Keep the excerpt aligned with the article near the start of a line.
	const column = trigger
		.closest("[data-note-content]")
		?.getBoundingClientRect();
	const center = rect.left + rect.width / 2;
	const left = Math.min(
		width - panelWidth - 16,
		Math.max(16, (column?.left ?? 0) - 20, center - panelWidth / 2),
	);
	if (
		below >= Math.min(300, height * 0.45) &&
		(!isFigure || below >= Math.min(above, panelHeight))
	) {
		return {
			left,
			top: rect.bottom + 8,
			width: panelWidth,
			maxHeight: Math.min(panelHeight, below),
		};
	}
	if (above >= Math.min(300, height * 0.45)) {
		return {
			left,
			bottom: height - rect.top + 8,
			width: panelWidth,
			maxHeight: Math.min(panelHeight, above),
		};
	}
	return {
		left,
		top: Math.max(16, (height - panelHeight) / 2),
		width: panelWidth,
		maxHeight: Math.min(panelHeight, height - 32),
	};
}

export default function NotePeek({
	target,
	trigger,
	activation,
	theme,
	mode,
	onClose,
	onOpenFull,
	onPointerEnter,
	onPointerLeave,
}: {
	target: NoteLinkTarget;
	trigger: HTMLAnchorElement;
	activation: "hover" | "focus" | "press";
	theme: Theme;
	mode?: ThemeMode;
	onClose: () => void;
	onOpenFull: (target: NoteLinkTarget) => void;
	onPointerEnter: () => void;
	onPointerLeave: () => void;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const bodyRef = useRef<HTMLElement>(null);
	const pointerDownInside = useRef(false);
	const [visits, setVisits] = useState<PeekVisit[]>([{ target, scrollTop: 0 }]);
	const visit = visits[visits.length - 1];
	const [loaded, setLoaded] = useState<{
		file: string;
		note: NoteContent | null;
	} | null>(null);
	const [retry, setRetry] = useState(0);
	const [position, setPosition] = useState<CSSProperties>({});
	const [mobile, setMobile] = useState(() => window.innerWidth < 640);
	const modal = mobile && activation === "press";
	const id = useId();
	const note =
		loaded?.file === visit.target.file
			? loaded.note
			: getLoadedNote(visit.target.file);
	const loading = !note && loaded?.file !== visit.target.file;
	const figure = useMemo(
		() => note && getFigureExcerpt(note.documentTree, visit.target.anchor),
		[note, visit.target.anchor],
	);
	const isFigure = Boolean(figure);
	const closeRef = useRef(onClose);
	const leaveRef = useRef(onPointerLeave);
	closeRef.current = onClose;
	leaveRef.current = onPointerLeave;

	const leaveIfIdle = useCallback(() => {
		const panel = dialogRef.current;
		const selection = window.getSelection();
		if (
			!panel ||
			pointerDownInside.current ||
			panel.contains(document.activeElement) ||
			(selection &&
				!selection.isCollapsed &&
				panel.contains(selection.anchorNode))
		)
			return;
		leaveRef.current();
	}, []);

	useLayoutEffect(() => {
		const positionDialog = () => {
			setMobile(window.innerWidth < 640);
			setPosition(positionNearLink(trigger, isFigure));
		};
		trigger.setAttribute("data-peek-open", "");
		positionDialog();
		window.addEventListener("resize", positionDialog);
		window.visualViewport?.addEventListener("resize", positionDialog);
		return () => {
			trigger.removeAttribute("data-peek-open");
			window.removeEventListener("resize", positionDialog);
			window.visualViewport?.removeEventListener("resize", positionDialog);
		};
	}, [trigger, isFigure]);

	useLayoutEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		const root = document.documentElement;
		const previousOverflow = root.style.overflow;
		const previousGutter = root.style.scrollbarGutter;
		if (modal) {
			if (window.innerWidth > root.clientWidth)
				root.style.scrollbarGutter = "stable";
			root.style.overflow = "hidden";
			dialog.showModal();
			bodyRef.current?.focus({ preventScroll: true });
		} else {
			// Setting open directly keeps a hover preview from moving keyboard focus.
			dialog.open = true;
		}
		return () => {
			const returnFocus = dialog.contains(document.activeElement);
			dialog.close();
			if (modal) {
				root.style.overflow = previousOverflow;
				root.style.scrollbarGutter = previousGutter;
			}
			if (returnFocus && trigger.isConnected)
				trigger.focus({ preventScroll: true });
		};
	}, [trigger, modal]);

	useLayoutEffect(() => {
		if (activation === "press") bodyRef.current?.focus({ preventScroll: true });
	}, [activation]);

	useEffect(() => {
		const sourceScroll = { left: window.scrollX, top: window.scrollY };
		const onPointerDown = (event: PointerEvent) => {
			const panel = dialogRef.current;
			const targetNode = event.target instanceof Node ? event.target : null;
			const rect = panel?.getBoundingClientRect();
			const inside = !!(
				panel &&
				targetNode &&
				panel.contains(targetNode) &&
				rect &&
				event.clientX >= rect.left &&
				event.clientX <= rect.right &&
				event.clientY >= rect.top &&
				event.clientY <= rect.bottom
			);
			pointerDownInside.current = inside;
			if (!inside && !trigger.contains(targetNode)) closeRef.current();
		};
		const onPointerUp = () => {
			pointerDownInside.current = false;
			if (!dialogRef.current?.matches(":hover") && !trigger.matches(":hover"))
				leaveIfIdle();
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				closeRef.current();
			} else if (
				event.key === "ArrowDown" &&
				document.activeElement === trigger
			) {
				event.preventDefault();
				bodyRef.current?.focus({ preventScroll: true });
			}
		};
		const onScroll = () => {
			if (
				modal ||
				(window.scrollX === sourceScroll.left &&
					window.scrollY === sourceScroll.top)
			)
				return;
			const selection = window.getSelection();
			if (
				pointerDownInside.current ||
				(selection &&
					!selection.isCollapsed &&
					dialogRef.current?.contains(selection.anchorNode))
			) {
				// Browser text-selection autoscroll must stay inside the excerpt.
				window.scrollTo({ ...sourceScroll, behavior: "instant" });
				return;
			}
			closeRef.current();
		};
		document.addEventListener("pointerdown", onPointerDown);
		document.addEventListener("pointerup", onPointerUp);
		document.addEventListener("keydown", onKeyDown);
		window.addEventListener("scroll", onScroll);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown);
			document.removeEventListener("pointerup", onPointerUp);
			document.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("scroll", onScroll);
		};
	}, [trigger, modal, leaveIfIdle]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: retry restarts a failed request for the same file.
	useEffect(() => {
		let cancelled = false;
		setLoaded(null);
		void loadNote(visit.target.file)
			.then((nextNote) => {
				if (!cancelled) setLoaded({ file: visit.target.file, note: nextNote });
			})
			.catch(() => {
				if (!cancelled) setLoaded({ file: visit.target.file, note: null });
			});
		return () => {
			cancelled = true;
		};
	}, [visit.target.file, retry]);

	useLayoutEffect(() => {
		const body = bodyRef.current;
		if (!body || !note) return;
		// Restore after the panel has switched between text and figure widths.
		const frame = requestAnimationFrame(() => {
			body.scrollTop = visit.scrollTop;
		});
		return () => cancelAnimationFrame(frame);
	}, [note, visit]);

	const resolvePreviewHref = useCallback(
		(href: string) => resolveNoteHref(href, visit.target.file),
		[visit.target.file],
	);
	const openReference = useCallback((nextTarget: NoteLinkTarget) => {
		bodyRef.current?.focus({ preventScroll: true });
		const scrollTop = bodyRef.current?.scrollTop ?? 0;
		setVisits((previous) => [
			...previous.slice(0, -1),
			{ ...previous[previous.length - 1], scrollTop },
			{ target: nextTarget, scrollTop: 0 },
		]);
	}, []);

	return createPortal(
		<dialog
			ref={dialogRef}
			className="note-peek"
			data-figure={isFigure || undefined}
			aria-label={note?.title ?? "引用"}
			aria-modal={modal}
			onPointerEnter={onPointerEnter}
			onPointerLeave={leaveIfIdle}
			onFocusCapture={onPointerEnter}
			onBlurCapture={(event) => {
				const next = event.relatedTarget;
				if (
					next instanceof Node &&
					(event.currentTarget.contains(next) || trigger.contains(next))
				)
					return;
				if (
					!event.currentTarget.matches(":hover") &&
					!trigger.matches(":hover")
				)
					onPointerLeave();
			}}
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			style={
				{
					...position,
					"--peek-height":
						isFigure && position.maxHeight
							? `${position.maxHeight}px`
							: undefined,
					"--peek-bg":
						mode === "dark"
							? theme.bgDeep
							: `color-mix(in srgb, ${theme.bg} 24%, white)`,
					"--peek-text": theme.text,
					"--peek-muted": theme.textSec,
					"--peek-accent": theme.accent,
					colorScheme: mode === "dark" ? "dark" : "light",
				} as CSSProperties
			}
		>
			<header className="note-peek-header">
				{visits.length > 1 && (
					<button
						type="button"
						className="note-peek-icon"
						aria-label="返回上一条"
						title="返回上一条"
						onClick={() => {
							bodyRef.current?.focus({ preventScroll: true });
							setVisits((previous) => previous.slice(0, -1));
						}}
					>
						<svg
							aria-hidden="true"
							width="15"
							height="15"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.5"
						>
							<path d="m14 6-6 6 6 6" />
						</svg>
					</button>
				)}
				<div className="note-peek-source">
					<svg
						aria-hidden="true"
						width="17"
						height="17"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.65"
						strokeLinejoin="round"
					>
						<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14" />
					</svg>
					<span className="note-peek-title" title={note?.title}>
						{note?.title ?? "…"}
					</span>
				</div>
				<button
					type="button"
					className="note-peek-open"
					disabled={!note}
					onClick={() => onOpenFull(visit.target)}
				>
					{isFigure ? "定位原图" : "阅读全文"}
				</button>
				<button
					type="button"
					className="note-peek-icon"
					aria-label="关闭速览"
					title="关闭"
					onClick={onClose}
				>
					<svg
						aria-hidden="true"
						width="18"
						height="18"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinecap="round"
					>
						<path d="m6 6 12 12M18 6 6 18" />
					</svg>
				</button>
			</header>
			<section
				ref={bodyRef}
				// biome-ignore lint/a11y/noNoninteractiveTabindex: The scrollable excerpt needs a keyboard focus target.
				tabIndex={0}
				aria-label="引用内容"
				className="note-peek-body"
				data-note-preview-scroll
				aria-busy={loading}
			>
				{note ? (
					<MarkdownPreview
						documentTree={figure ?? note.documentTree}
						codeHighlights={note.codeHighlights}
						theme={theme}
						isDark={mode === "dark"}
						excerpt={{
							anchor: visit.target.anchor,
							idPrefix: `${id}-excerpt-`,
						}}
						resolveNoteHref={resolvePreviewHref}
						onNoteOpen={openReference}
					/>
				) : loading ? (
					<output className="note-peek-status">加载中…</output>
				) : (
					<div className="note-peek-status">
						<output>加载失败。</output>
						<button
							type="button"
							className="note-peek-retry"
							onClick={() => {
								bodyRef.current?.focus({ preventScroll: true });
								setRetry((value) => value + 1);
							}}
						>
							重试
						</button>
					</div>
				)}
			</section>
		</dialog>,
		document.body,
	);
}
