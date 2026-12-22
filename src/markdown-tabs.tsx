import {
	Children,
	type ComponentPropsWithoutRef,
	type KeyboardEvent,
	type ReactNode,
	createContext,
	isValidElement,
	useContext,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { attachBookOutlineFeedback } from "./book-outline-feedback";

type TabSelection = {
	selected: ReadonlyMap<string, string>;
	select: (group: string, label: string, anchor?: HTMLElement | null) => void;
};

const TabContext = createContext<TabSelection | null>(null);
const BookPartVisibility = createContext(false);

export function useBookPartVisible() {
	return useContext(BookPartVisibility);
}

export function BookSectionBrowser(props: ComponentPropsWithoutRef<"div">) {
	const root = useRef<HTMLDivElement>(null);
	const initialized = useRef(false);
	const visible = useBookPartVisible();
	useLayoutEffect(() => {
		const browser = root.current;
		if (!browser || !visible || initialized.current) return;
		initialized.current = true;
		if (browser.querySelector(".book-section-choice[open]")) return;
		const first = browser.querySelector<HTMLDetailsElement>(".book-section-choice");
		if (first) first.open = true;
	}, [visible]);
	return <div {...props} ref={root} />;
}

export function MarkdownTabsProvider({ children }: { children: ReactNode }) {
	const [selected, setSelected] = useState<ReadonlyMap<string, string>>(
		() => new Map(),
	);
	const anchor = useRef<{ element: HTMLElement; top: number } | null>(null);
	const selection = useMemo<TabSelection>(
		() => ({
			selected,
			select(group, label, element) {
				if (selected.get(group) === label) return;
				anchor.current = element
					? { element, top: element.getBoundingClientRect().top }
					: null;
				setSelected((previous) => new Map(previous).set(group, label));
			},
		}),
		[selected],
	);

	useLayoutEffect(() => {
		const previous = anchor.current;
		anchor.current = null;
		if (!previous?.element.isConnected) return;
		const delta = previous.element.getBoundingClientRect().top - previous.top;
		if (delta) {
			const scrollRoot = previous.element.closest<HTMLElement>(
				"[data-note-preview-scroll]",
			);
			if (scrollRoot) scrollRoot.scrollTop += delta;
			else window.scrollBy({ top: delta, behavior: "instant" });
		}
		if (!previous.element.matches(".book-part-list, .book-part-select select"))
			return;
		const part = previous.element
			.closest(".book-part-browser")
			?.querySelector<HTMLElement>(".book-part-panel:not([hidden])");
		if (!part) return;
		const start = Number.parseFloat(getComputedStyle(part).scrollMarginBlockStart);
		if (part.getBoundingClientRect().top < start) {
			part.scrollIntoView({
				block: "start",
				inline: "nearest",
				behavior: "instant",
			});
		}
	}, [selected]);

	return (
		<TabContext.Provider value={selection}>{children}</TabContext.Provider>
	);
}

function tabPanels(children: ReactNode, book: boolean) {
	const panels: { label: string; content: ReactNode }[] = [];
	let links: ReactNode = null;
	for (const child of Children.toArray(children)) {
		if (typeof child === "string" && !child.trim()) continue;
		if (
			!isValidElement<{
				"data-note-tab"?: unknown;
				className?: string;
				children?: ReactNode;
			}>(child)
		)
			return { panels: [], links: null };
		if (book && !links && !panels.length && child.props.className === "book-part-links") {
			links = child;
			continue;
		}
		const value = child.props["data-note-tab"];
		const label = typeof value === "string" ? value.trim() : "";
		if (!label || panels.some((panel) => panel.label === label)) return { panels: [], links: null };
		panels.push({ label, content: child.props.children });
	}
	return { panels, links };
}

function BookPartLabel({ label }: { label: string }) {
	const number = /^\d+\s+/.exec(label)?.[0] ?? "";
	return (
		<>
			{number && <span className="book-part-number">{number}</span>}
			<span className="book-part-name">{label.slice(number.length)}</span>
		</>
	);
}

export function MarkdownTabs({
	label,
	defaultTab,
	syncGroup,
	partPicker,
	bookLayout = "chapters",
	children,
}: {
	label: string;
	defaultTab?: string;
	syncGroup?: string;
	partPicker?: string;
	bookLayout?: "chapters" | "list";
	children: ReactNode;
}) {
	const selection = useContext(TabContext);
	const { panels, links } = useMemo(
		() => tabPanels(children, Boolean(partPicker)),
		[children, partPicker],
	);
	const tabList = useRef<HTMLDivElement>(null);
	const [enteringPart, setEnteringPart] = useState<string | null>(null);
	const id = useId();

	const group = syncGroup ? `sync:${syncGroup}` : `local:${id}`;
	const selectedLabel = selection?.selected.get(group);
	const active =
		panels.find((panel) => panel.label === selectedLabel)?.label ??
		panels.find((panel) => panel.label === defaultTab)?.label ??
		panels[0]?.label;

	if (!selection || !panels.length || (!partPicker && panels.length < 2))
		return <div>{children}</div>;
	const singlePart = Boolean(
		partPicker && !links && bookLayout === "chapters" && panels.length === 1,
	);
	const staticLayout = Boolean(partPicker && (bookLayout === "list" || singlePart));

	const select = (label: string, trigger: HTMLElement | null) => {
		if (partPicker && label !== active) setEnteringPart(trigger ? label : null);
		selection.select(group, label, trigger);
	};

	const handleKeyDown = (
		event: KeyboardEvent<HTMLButtonElement>,
		index: number,
	) => {
		let next: number;
		let key = event.key;
		if (partPicker) {
			if (key === "ArrowUp") key = "ArrowLeft";
			if (key === "ArrowDown") key = "ArrowRight";
		}
		switch (key) {
			case "ArrowLeft":
				next = (index + panels.length - 1) % panels.length;
				break;
			case "ArrowRight":
				next = (index + 1) % panels.length;
				break;
			case "Home":
				next = 0;
				break;
			case "End":
				next = panels.length - 1;
				break;
			default:
				return;
		}
		event.preventDefault();
		const list = tabList.current;
		const button =
			list?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next];
		button?.focus({ preventScroll: true });
		button?.scrollIntoView({
			block: "nearest",
			inline: "nearest",
			behavior: "instant",
		});
		select(panels[next].label, list);
	};

	const list = (
		<div
			ref={tabList}
			className={
				partPicker ? "markdown-tablist book-part-list" : "markdown-tablist"
			}
			role="tablist"
			aria-label={partPicker ? undefined : label}
			aria-labelledby={partPicker ? `${id}-part-label` : undefined}
			aria-orientation={partPicker ? "vertical" : undefined}
		>
			{panels.map(({ label }, index) => (
				<button
					key={label}
					id={`${id}-tab-${index}`}
					type="button"
					role="tab"
					className="markdown-tab"
					aria-selected={label === active}
					aria-label={partPicker ? label : undefined}
					aria-controls={`${id}-panel-${index}`}
					tabIndex={label === active ? 0 : -1}
					onClick={(event) =>
						select(label, event.isTrusted ? tabList.current : null)
					}
					onKeyDown={(event) => handleKeyDown(event, index)}
				>
					{partPicker ? <BookPartLabel label={label} /> : label}
				</button>
			))}
		</div>
	);
	const contents = panels.map(({ label, content }, index) => (
		<div
			key={label}
			id={`${id}-panel-${index}`}
			role={staticLayout ? "region" : "tabpanel"}
			className={
				partPicker ? "markdown-tab-panel book-part-panel" : "markdown-tab-panel"
			}
			data-note-tab-panel={label}
			data-book-part-entering={
				label === active && label === enteringPart ? "" : undefined
			}
			aria-labelledby={staticLayout ? undefined : `${id}-tab-${index}`}
			aria-label={staticLayout ? label : undefined}
			tabIndex={staticLayout ? undefined : 0}
			hidden={label !== active}
		>
			{partPicker ? (
				<BookPartVisibility.Provider value={label === active}>
					{content}
				</BookPartVisibility.Provider>
			) : content}
		</div>
	));
	return (
		<div
			ref={partPicker ? attachBookOutlineFeedback : undefined}
			className={
				partPicker ? "markdown-tabs book-part-browser" : "markdown-tabs"
			}
			data-book-part-layout={partPicker ? (singlePart ? "single" : bookLayout) : undefined}
		>
			{staticLayout ? null : partPicker ? (
				<div className="book-part-sidebar">
					<div className="book-part-label" id={`${id}-part-label`}>
						{label}
					</div>
					{links}
					{list}
				</div>
			) : (
				list
			)}
			{partPicker && !staticLayout && (
				<label className="book-part-select">
					{partPicker}
					<select
						aria-label={partPicker}
						value={active}
						onChange={(event) =>
							select(event.currentTarget.value, event.currentTarget)
						}
					>
						{panels.map(({ label }) => (
							<option key={label} value={label}>
								{label}
							</option>
						))}
					</select>
				</label>
			)}
			{partPicker ? <div>{contents}</div> : contents}
			{partPicker && <span className="book-part-hover-frame" aria-hidden="true" />}
		</div>
	);
}

export function hiddenNoteTabPanel(element: Element) {
	return element.closest<HTMLElement>("[data-note-tab-panel][hidden]");
}

/** Keep search and code-reference targets reachable in an inactive panel. */
export function revealNoteTab(element: Element, onVisible: () => void) {
	const tabId = hiddenNoteTabPanel(element)?.getAttribute("aria-labelledby");
	const tab = tabId ? element.ownerDocument.getElementById(tabId) : null;
	if (!tab) {
		onVisible();
		return;
	}
	tab.click();
	requestAnimationFrame(() => {
		if (element.isConnected && !hiddenNoteTabPanel(element)) onVisible();
	});
}
