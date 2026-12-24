import {
	type RefObject,
	useCallback,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useI18n } from "../i18n";
import { type NoteLocation, noteHref } from "../notes/location";
import { getPreferredScrollBehavior } from "../scroll-behavior";

const outlineId = "notes-section-outline";
type SectionHeading = { id: string; title: string; level: number };
export type SectionScroll = {
	location: NoteLocation;
	anchor: string;
	scrollY: number;
};

export function getPageScrollProgress(scrollTop: number, maxScroll: number): number {
	if (maxScroll <= 0) return 0;
	return Math.max(0, Math.min(100, (100 * scrollTop) / maxScroll));
}

export function getActiveSectionAnchor(
	titles: readonly Pick<HTMLHeadingElement, "id" | "getBoundingClientRect">[],
	{ viewportHeight, readingLine }: { viewportHeight: number; readingLine: number },
): string {
	const outlineLine = Math.max(viewportHeight / 3, readingLine);
	let anchor = "";
	for (const title of titles) {
		if (title.getBoundingClientRect().top > outlineLine + 2) break;
		anchor = title.id;
	}
	return anchor;
}

export default function NotesSectionTools({
	location,
	requestedAnchor,
	sectionScroll,
	contentRef,
	outlineOpen,
	onToggleOutline,
	onJump,
}: {
	location: NoteLocation;
	requestedAnchor: string | null;
	sectionScroll: RefObject<SectionScroll | null>;
	contentRef: RefObject<HTMLDivElement | null>;
	outlineOpen: boolean;
	onToggleOutline: () => void;
	onJump: (anchor: string) => void;
}) {
	const { t } = useI18n();
	const progressId = useId();
	const progressArcRef = useRef<SVGCircleElement>(null);
	const outlineRef = useRef<HTMLElement>(null);
	const outlineListRef = useRef<HTMLUListElement>(null);
	const [headings, setHeadings] = useState<SectionHeading[]>([]);
	const [position, setPosition] = useState({ anchor: "", percent: 0 });
	const [choice, setChoice] = useState<{
		location: NoteLocation;
		anchor: string | null;
	} | null>(null);
	const chosenAnchor = choice?.location === location ? choice.anchor : requestedAnchor;
	const activeAnchor = headings.some(({ id }) => id === chosenAnchor)
		? chosenAnchor
		: position.anchor;

	const followScroll = useCallback((location: NoteLocation) => {
		if (sectionScroll.current?.location === location) sectionScroll.current = null;
		setChoice({ location, anchor: null });
	}, [sectionScroll]);

	useLayoutEffect(() => {
		const content = contentRef.current;
		const prose = content?.querySelector(".markdown-prose");
		if (!content || !prose) return;
		const titles = Array.from(
			prose.querySelectorAll<HTMLHeadingElement>(":scope > :is(h2, h3)[id]"),
		);
		setHeadings(
			titles.map(({ id, textContent, tagName }) => ({
				id,
				title: textContent?.trim() ?? "",
				level: tagName === "H3" ? 3 : 2,
			})),
		);

		const scroller = document.scrollingElement ?? document.documentElement;
		let frame = 0;
		const measure = () => {
			frame = 0;
			const scroll = scroller.scrollTop;
			const viewport = scroller.clientHeight;
			const maxScroll = scroller.scrollHeight - viewport;
			const progress = getPageScrollProgress(scroll, maxScroll);

			const readingLine = Number.parseFloat(
				getComputedStyle(content).scrollMarginTop,
			) || 0;
			const start = Math.max(0, scroll + prose.getBoundingClientRect().top - readingLine);
			const readableHeight = Math.max(0, viewport - readingLine);
			const tailStart = Math.max(start, maxScroll - readableHeight);
			const tailProgress = maxScroll > tailStart
				? Math.max(0, Math.min((scroll - tailStart) / (maxScroll - tailStart), 1))
				: 0;
			const anchor = getActiveSectionAnchor(titles, {
				viewportHeight: viewport,
				readingLine: readingLine + readableHeight * tailProgress,
			});
			// Keep fractional movement on the arc without re-rendering the outline every frame.
			progressArcRef.current?.setAttribute("stroke-dashoffset", String(100 - progress));
			const percent = Math.round(progress);
			setPosition((previous) =>
				previous.anchor === anchor && previous.percent === percent
					? previous
					: { anchor, percent },
			);
		};
		const scheduleMeasure = () => {
			if (!frame) frame = requestAnimationFrame(measure);
		};
		const onScroll = () => {
			const selection = sectionScroll.current;
			if (selection && Math.abs(window.scrollY - selection.scrollY) > 1)
				followScroll(selection.location);
			scheduleMeasure();
		};
		const observer = new ResizeObserver(scheduleMeasure);
		observer.observe(prose);
		observer.observe(document.body);
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", scheduleMeasure);
		scheduleMeasure();
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", scheduleMeasure);
		};
	}, [contentRef, followScroll, sectionScroll]);

	useLayoutEffect(() => {
		const outline = outlineRef.current;
		const list = outlineListRef.current;
		if (!outline || !list) return;
		const active = list.querySelector('[aria-current="location"]');
		const label = active?.querySelector(".notes-section-label");
		if (!active || !label) {
			list.removeAttribute("data-frame");
			outline.scrollTo({ top: outline.scrollTop, behavior: "instant" });
			return;
		}

		const labelRange = document.createRange();
		labelRange.selectNodeContents(label);
		const placeFrame = () => {
			const item = active.getBoundingClientRect();
			const text = labelRange.getBoundingClientRect();
			if (!text.width || !outline.clientHeight) {
				list.removeAttribute("data-frame");
				return;
			}
			const bounds = list.getBoundingClientRect();
			list.style.setProperty(
				"--outline-frame-left",
				`${text.left - bounds.left}px`,
			);
			list.style.setProperty(
				"--outline-frame-top",
				`${item.top - bounds.top}px`,
			);
			list.style.setProperty("--outline-frame-width", `${text.width}px`);
			list.style.setProperty("--outline-frame-height", `${item.height}px`);
			list.dataset.frame = list.hasAttribute("data-frame")
				? "moving"
				: "placed";
			return item;
		};

		const hadFrame = list.hasAttribute("data-frame");
		const item = placeFrame();
		if (item) {
			const top = outline.getBoundingClientRect().top + outline.clientTop;
			const bottom = top + outline.clientHeight;
			const overflow =
				item.top < top ? item.top - top : Math.max(0, item.bottom - bottom);
			outline.scrollTo({
				top: outline.scrollTop + overflow,
				behavior:
					overflow && hadFrame ? getPreferredScrollBehavior() : "instant",
			});
		}

		const observer = new ResizeObserver(placeFrame);
		observer.observe(list);
		observer.observe(active);
		observer.observe(label);
		observer.observe(outline);
		return () => observer.disconnect();
	}, [headings, activeAnchor, outlineOpen]);

	const outlineLabel = t("notes.sectionOutline");
	const topLabel = t("notes.readingTop");
	return (
		<aside className="notes-reader-end" aria-label={t("notes.sectionTools")}>
			{headings.length > 0 && (
				<>
					<button
						className="notes-reader-trigger notes-section-trigger"
						type="button"
						aria-label={outlineLabel}
						title={outlineLabel}
						aria-controls={outlineId}
						aria-expanded={outlineOpen}
						onClick={onToggleOutline}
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
							<path d="M5 5h14M8 10h11M8 14h7M5 19h14" />
						</svg>
					</button>
					<nav
						id={outlineId}
						ref={outlineRef}
						className="notes-section-outline notes-reader-panel"
						data-open={outlineOpen}
						aria-label={outlineLabel}
					>
						<ul ref={outlineListRef}>
							{headings.map((heading) => (
								<li key={heading.id} data-level={heading.level}>
									<a
										href={noteHref({ file: location.file, anchor: heading.id })}
										aria-current={
											activeAnchor === heading.id ? "location" : undefined
										}
										onClick={(event) => {
											if (
												event.metaKey ||
												event.ctrlKey ||
												event.shiftKey ||
												event.altKey
											)
												return;
											event.preventDefault();
											setChoice({ location, anchor: heading.id });
										onJump(heading.id);
										}}
									>
										<span className="notes-section-label">{heading.title}</span>
									</a>
								</li>
							))}
						</ul>
					</nav>
				</>
			)}
			<button
				className="notes-reading-progress"
				type="button"
				aria-label={topLabel}
				aria-describedby={progressId}
				data-reading-progress={position.percent}
				onClick={() => {
					followScroll(location);
					window.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
					contentRef.current?.focus({ preventScroll: true });
				}}
			>
				<svg
					aria-hidden="true"
					width="44"
					height="44"
					viewBox="0 0 44 44"
					fill="none"
				>
					<circle className="notes-progress-track" cx="22" cy="22" r="17" />
					<circle
						ref={progressArcRef}
						className="notes-progress-arc"
						cx="22"
						cy="22"
						r="17"
						pathLength="100"
						strokeDasharray="100"
						strokeDashoffset="100"
						transform="rotate(-90 22 22)"
					/>
					<path
						d="M17.5 22.5l4.5-4.5 4.5 4.5M22 18v9"
						stroke="currentColor"
						strokeWidth="1.5"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
				<span id={progressId} className="notes-progress-label">
					<span aria-hidden="true">{topLabel} · </span>
					{position.percent}%
				</span>
			</button>
		</aside>
	);
}
