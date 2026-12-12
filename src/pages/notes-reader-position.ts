import {
	type BookOutlinePosition,
	hiddenOutlineContent,
	outlinePosition,
	restoreOutlinePosition,
	revealOutlineTarget,
} from "../book-outline";
import { hiddenNoteTabPanel, revealNoteTab } from "../markdown-tabs";
import type { NoteLocation } from "../notes/location";
import { getPreferredScrollBehavior } from "../scroll-behavior";
import type { SectionScroll } from "./notes-section-tools";

export type ReadingPosition = {
	location: NoteLocation;
	offsetFromReaderTop: number;
	outline?: BookOutlinePosition;
	sectionAnchor?: string;
	openAnswers: boolean[];
	selectedTabs: boolean[];
};

const answerSelector = "details.markdown-answer";
const tabSelector = ".markdown-tablist:not(.book-part-list) > [role=tab]";

export function readingPosition(
	reader: HTMLElement,
	location: NoteLocation,
	section: SectionScroll | null,
): ReadingPosition {
	return {
		location,
		offsetFromReaderTop: -reader.getBoundingClientRect().top,
		outline: outlinePosition(reader),
		sectionAnchor: section?.location === location ? section.anchor : undefined,
		openAnswers: Array.from(
			reader.querySelectorAll<HTMLDetailsElement>(answerSelector),
			(answer) => answer.open,
		),
		selectedTabs: Array.from(
			reader.querySelectorAll(tabSelector),
			(tab) => tab.getAttribute("aria-selected") === "true",
		),
	};
}

// History stores values in document order. React IDs change when a page remounts.
export function restoreReadingPosition(
	reader: HTMLElement,
	position: ReadingPosition,
	onRestored: () => void,
) {
	restoreOutlinePosition(reader, position.outline);
	const changed: HTMLDetailsElement[] = [];
	reader
		.querySelectorAll<HTMLDetailsElement>(answerSelector)
		.forEach((answer, i) => {
			const open = position.openAnswers[i];
			if (open === undefined || answer.open === open) return;
			answer.setAttribute("data-note-revealing", "");
			answer.open = open;
			changed.push(answer);
		});

	let switching = false;
	reader.querySelectorAll<HTMLButtonElement>(tabSelector).forEach((tab, i) => {
		if (
			!position.selectedTabs[i] ||
			tab.getAttribute("aria-selected") === "true"
		)
			return;
		switching = true;
		tab.click();
	});

	// A tab switch changes the height above the saved reading position.
	const restore = () => {
		const top = window.scrollY + reader.getBoundingClientRect().top;
		window.scrollTo({
			top: top + position.offsetFromReaderTop,
			behavior: "instant",
		});
		onRestored();
	};
	if (!switching) restore();
	const clear = () => {
		for (const answer of changed) answer.removeAttribute("data-note-revealing");
	};
	const frame = requestAnimationFrame(() => {
		if (switching) restore();
		clear();
	});
	return () => {
		cancelAnimationFrame(frame);
		clear();
	};
}

export function findSearchHit(content: HTMLElement, query: string) {
	const term = query.trim().toLowerCase();
	if (!term) return null;

	const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
	let lastLine: HTMLElement | null = null;
	let hiddenMatch: HTMLElement | null = null;
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const parent = node.parentElement;
		if (!parent || parent.closest('[aria-hidden="true"]')) continue;
		// Shiki splits even one expression into several colored spans.
		const line = parent.closest<HTMLElement>("pre code > .line");
		if (line && lastLine === line) continue;
		lastLine = line;
		if (!(line ?? node).textContent?.toLowerCase().includes(term)) continue;
		const hit = line ?? parent;
		if (
			!hiddenNoteTabPanel(hit) &&
			!hiddenOutlineContent(hit) &&
			!hit.closest(".markdown-answer:not([open])")
		) {
			return hit;
		}
		hiddenMatch ??= hit;
	}
	return hiddenMatch;
}

export function revealReaderTarget(
	target: Element,
	onVisible: () => (() => void) | undefined,
) {
	revealOutlineTarget(target);
	const opened: HTMLDetailsElement[] = [];
	let answer = target.closest<HTMLDetailsElement>(answerSelector);
	while (answer) {
		if (!answer.open) {
			answer.setAttribute("data-note-revealing", "");
			answer.open = true;
			opened.push(answer);
		}
		answer = answer.parentElement?.closest(answerSelector) ?? null;
	}

	let cancelled = false;
	let stop: (() => void) | undefined;
	revealNoteTab(target, () => {
		if (!cancelled) stop = onVisible();
	});
	const clear = () => {
		for (const item of opened) item.removeAttribute("data-note-revealing");
	};
	const frame = requestAnimationFrame(clear);
	return () => {
		cancelled = true;
		stop?.();
		cancelAnimationFrame(frame);
		clear();
	};
}

export function sectionScrollTop(heading: Element) {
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
	const maxScroll =
		(document.scrollingElement?.scrollHeight ?? viewport) - viewport;
	return Math.max(0, Math.min(maxScroll, current + bounds.top - readingTop));
}

export function scrollToNoteSection(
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
			if (!isCurrent() || Math.abs(window.scrollY - selection.scrollY) > 1)
				return;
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
