const rowSelector = [
	".book-part-links > a",
	".book-part-list .markdown-tab",
	".book-part-panel .book-directory > summary",
	".book-part-panel .book-supplement > summary",
	".book-part-panel .book-chapter > h3 > a",
	".book-part-panel .book-entries > li > a",
	".book-part-panel .book-entries > li > p > a",
	".book-part-panel .book-entry-lead > a",
	".book-part-panel .book-entry-static",
].join(", ");
const entryLink = ".book-entries > li > a, .book-entries > li > p > a";

function outlineRow(target: EventTarget | null) {
	if (!(target instanceof Element)) return null;
	const row = target.closest<HTMLElement>(rowSelector);
	return row?.matches(".book-entry-annotated > a, .book-entry-annotated > p > a")
		? row.closest<HTMLElement>(".book-entry-annotated")
		: row;
}

const sectionBody =
	".book-section-choice > :is(.book-section-reference, .book-directory-content)";
const markedTarget = "[data-book-outline-target]";

function clearOutlineTarget(outline: Element) {
	const row = outline.querySelector(markedTarget);
	row?.removeAttribute("data-book-outline-target");
	row?.removeAttribute("aria-current");
}

export function markBookOutlineTarget(outline: Element, target: Element) {
	clearOutlineTarget(outline);
	const row = outlineRow(target);
	if (row?.closest(sectionBody)) {
		row.setAttribute("data-book-outline-target", "");
		row.setAttribute("aria-current", "location");
	}
}

function hoverLane(row: HTMLElement) {
	return row.closest(`.book-part-sidebar, ${sectionBody}, .book-part-panel`);
}

function titleFrameBounds(row: HTMLElement) {
	if (!row.matches(entryLink)) return null;
	const style = getComputedStyle(row);
	const padding = style.getPropertyValue("--outline-title-frame-padding-ratio").trim();
	if (!padding) return null;

	const bounds = row.getBoundingClientRect();
	const range = row.ownerDocument.createRange();
	range.selectNodeContents(row);
	const title = range.getBoundingClientRect();
	if (!title.width) return bounds;

	const paddingRatio = Number(padding);
	const inset = paddingRatio > 0
		? bounds.width * paddingRatio
		: Number.parseFloat(style.paddingInlineEnd) || 0;
	const left = Math.max(bounds.left, title.left - inset);
	const right = Math.min(bounds.right, title.right + inset);
	return new DOMRect(left, bounds.top, right - left, bounds.height);
}

type PointerPosition = Pick<PointerEvent, "clientX" | "clientY">;

function frameContainsPointer(rect: DOMRectReadOnly, point: PointerPosition) {
	return point.clientX >= rect.left && point.clientX <= rect.right &&
		point.clientY >= rect.top && point.clientY <= rect.bottom;
}

export function attachBookOutlineFeedback(browser: HTMLDivElement | null) {
	if (!browser) return;
	let row: HTMLElement | null = null;
	let pointer: PointerPosition | null = null;
	let leaveTimer = 0;

	const releaseRow = () => {
		if (!row) return;
		observer.unobserve(row);
		delete row.dataset.bookOutlineTitleHover;
	};
	const clear = () => {
		window.clearTimeout(leaveTimer);
		releaseRow();
		row = null;
		pointer = null;
		delete browser.dataset.bookOutlineHover;
	};
	const place = (rect: DOMRectReadOnly, move: boolean) => {
		if (!rect.width || !rect.height) {
			clear();
			return;
		}
		const bounds = browser.getBoundingClientRect();
		browser.style.setProperty("--outline-hover-x", `${rect.left - bounds.left}px`);
		browser.style.setProperty("--outline-hover-y", `${rect.top - bounds.top}px`);
		browser.style.setProperty("--outline-hover-width", `${rect.width}px`);
		browser.style.setProperty("--outline-hover-height", `${rect.height}px`);
		browser.dataset.bookOutlineHover = move ? "moving" : "placed";
	};
	const observer = new ResizeObserver((entries) => {
		if (!row) return;
		const rect = titleFrameBounds(row) ?? row.getBoundingClientRect();
		if (!browser.contains(row) || (pointer && !frameContainsPointer(rect, pointer))) {
			clear();
			return;
		}
		const moving = browser.dataset.bookOutlineHover === "moving" &&
			!entries.some(({ target }) => target === browser);
		place(rect, moving);
	});
	observer.observe(browser);

	const findRow = (target: EventTarget | null) => {
		const item = outlineRow(target);
		return item && browser.contains(item) ? item : null;
	};
	const trackPointer = (event: PointerEvent) => {
		if (event.pointerType === "touch") return;
		const layout = browser.dataset.bookPartLayout;
		if (event.type === "pointermove" && layout !== "list" && layout !== "single") return;
		const item = findRow(event.target);
		if (!item) return;
		const titleFrame = titleFrameBounds(item);
		if (event.type === "pointermove" && !titleFrame) return;
		if (titleFrame && !frameContainsPointer(titleFrame, event)) {
			if (row) clear();
			return;
		}
		pointer = titleFrame ? { clientX: event.clientX, clientY: event.clientY } : null;
		window.clearTimeout(leaveTimer);
		if (item === row) return;
		const move = row !== null && hoverLane(row) === hoverLane(item);
		releaseRow();
		row = item;
		if (titleFrame) item.dataset.bookOutlineTitleHover = "";
		observer.observe(item);
		place(titleFrame ?? item.getBoundingClientRect(), move);
	};
	const leave = (event: PointerEvent) => {
		if (!row || findRow(event.relatedTarget)) return;
		window.clearTimeout(leaveTimer);
		leaveTimer = window.setTimeout(clear, 70);
	};
	const activate = (event: MouseEvent) => {
		const control = event.target instanceof Element
			? event.target.closest("a[href], button, summary")
			: null;
		if (findRow(control)) clearOutlineTarget(browser);
	};
	browser.addEventListener("pointerover", trackPointer);
	browser.addEventListener("pointermove", trackPointer);
	browser.addEventListener("pointerout", leave);
	browser.addEventListener("pointerleave", clear);
	browser.addEventListener("pointercancel", clear);
	browser.addEventListener("click", activate, true);
	return () => {
		clear();
		observer.disconnect();
		browser.removeEventListener("pointerover", trackPointer);
		browser.removeEventListener("pointermove", trackPointer);
		browser.removeEventListener("pointerout", leave);
		browser.removeEventListener("pointerleave", clear);
		browser.removeEventListener("pointercancel", clear);
		browser.removeEventListener("click", activate, true);
	};
}
