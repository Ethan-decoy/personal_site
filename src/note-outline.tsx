import { type RefObject, useEffect, useRef, useState } from "react";
import { useI18n } from "./i18n";
import type { NoteSectionHeading } from "./note-markdown";

export function NoteOutline({
	headings,
	contentRef,
	onJump,
}: {
	headings: NoteSectionHeading[];
	contentRef: RefObject<HTMLDivElement | null>;
	onJump: (id: string) => void;
}) {
	const { t } = useI18n();
	const [active, setActive] = useState<string | null>(null);
	const listRef = useRef<HTMLUListElement>(null);

	useEffect(() => {
		const content = contentRef.current;
		if (!content) return;
		const nodes = Array.from(
			content.querySelectorAll<HTMLElement>(
				".markdown-prose > :is(h2, h3)[id]",
			),
		);
		if (!nodes.length) return;
		let frame = 0;
		let threshold = 0;
		function update() {
			frame = 0;
			let low = 0;
			let high = nodes.length;
			while (low < high) {
				const middle = (low + high) >>> 1;
				if (nodes[middle].getBoundingClientRect().top <= threshold)
					low = middle + 1;
				else high = middle;
			}
			const atEnd =
				window.scrollY > 0 &&
				window.scrollY + window.innerHeight >=
					document.documentElement.scrollHeight - 2;
			setActive((atEnd ? nodes[nodes.length - 1] : nodes[low - 1])?.id ?? null);
		}
		function schedule() {
			if (!frame) frame = requestAnimationFrame(update);
		}
		function measure() {
			threshold =
				(Number.parseFloat(getComputedStyle(nodes[0]).scrollMarginTop) || 0) +
				2;
			schedule();
		}
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(content);
		window.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("resize", measure);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			window.removeEventListener("scroll", schedule);
			window.removeEventListener("resize", measure);
		};
	}, [contentRef, headings]);

	useEffect(() => {
		const list = listRef.current;
		const item = list?.querySelector<HTMLElement>('[aria-current="location"]');
		if (
			!item ||
			!list ||
			!list.clientHeight ||
			list.contains(document.activeElement)
		)
			return;
		const bounds = list.getBoundingClientRect();
		const row = item.getBoundingClientRect();
		if (row.bottom > bounds.bottom)
			list.scrollTop += row.bottom - bounds.bottom;
		else if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
	}, [active]);

	return (
		<nav className="note-outline" aria-label={t("notes.outline")}>
			<ul ref={listRef}>
				{headings.map((heading) => (
					<li key={heading.id} data-level={heading.level}>
						<button
							type="button"
							aria-current={active === heading.id ? "location" : undefined}
							onClick={() => onJump(heading.id)}
						>
							{heading.label}
						</button>
					</li>
				))}
			</ul>
		</nav>
	);
}
