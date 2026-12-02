import {
	Children,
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

type TabSelection = {
	selected: ReadonlyMap<string, string>;
	select: (group: string, label: string, anchor?: HTMLElement | null) => void;
};

const TabContext = createContext<TabSelection | null>(null);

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
		const start = Number.parseFloat(
			getComputedStyle(part).scrollMarginBlockStart,
		);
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

function tabPanels(children: ReactNode) {
	const panels: { label: string; content: ReactNode }[] = [];
	for (const child of Children.toArray(children)) {
		if (typeof child === "string" && !child.trim()) continue;
		if (
			!isValidElement<{
				"data-note-tab"?: unknown;
				children?: ReactNode;
			}>(child)
		)
			return [];
		const value = child.props["data-note-tab"];
		const label = typeof value === "string" ? value.trim() : "";
		if (!label || panels.some((panel) => panel.label === label)) return [];
		panels.push({ label, content: child.props.children });
	}
	return panels;
}

export function MarkdownTabs({
	label,
	defaultTab,
	syncGroup,
	partPicker,
	children,
}: {
	label: string;
	defaultTab?: string;
	syncGroup?: string;
	partPicker?: string;
	children: ReactNode;
}) {
	const selection = useContext(TabContext);
	const panels = useMemo(() => tabPanels(children), [children]);
	const tabList = useRef<HTMLDivElement>(null);
	const id = useId();

	if (!selection || panels.length < 2) return <div>{children}</div>;
	const group = syncGroup ? `sync:${syncGroup}` : `local:${id}`;
	const selectedLabel = selection.selected.get(group);
	const active =
		panels.find((panel) => panel.label === selectedLabel)?.label ??
		panels.find((panel) => panel.label === defaultTab)?.label ??
		panels[0].label;
	const parts = partPicker
		? panels.map(({ label }) => {
				const numbered = /^(\d+)\s+(?:·\s*)?(.+)$/.exec(label);
				return numbered
					? { number: numbered[1].padStart(2, "0"), name: numbered[2] }
					: { name: label };
			})
		: [];

	const select = (label: string, user: boolean) => {
		selection.select(group, label, user ? tabList.current : null);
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
		select(panels[next].label, true);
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
			{panels.map(({ label }, index) => {
				const part = parts[index];
				return (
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
						onClick={(event) => select(label, event.isTrusted)}
						onKeyDown={(event) => handleKeyDown(event, index)}
					>
						{part?.number && (
							<span className="book-part-number">{part.number}</span>
						)}
						{part ? <span className="book-part-name">{part.name}</span> : label}
					</button>
				);
			})}
		</div>
	);
	const contents = panels.map(({ label, content }, index) => (
		<div
			key={label}
			id={`${id}-panel-${index}`}
			role="tabpanel"
			className={
				partPicker ? "markdown-tab-panel book-part-panel" : "markdown-tab-panel"
			}
			data-note-tab-panel={label}
			aria-labelledby={`${id}-tab-${index}`}
			tabIndex={0}
			hidden={label !== active}
		>
			{content}
		</div>
	));
	return (
		<div
			className={
				partPicker ? "markdown-tabs book-part-browser" : "markdown-tabs"
			}
		>
			{partPicker ? (
				<div className="book-part-sidebar">
					<div className="book-part-label" id={`${id}-part-label`}>
						{label}
					</div>
					{list}
				</div>
			) : (
				list
			)}
			{partPicker && (
				<label className="book-part-select">
					{partPicker}
					<select
						aria-label={partPicker}
						value={active}
						onChange={(event) => select(event.currentTarget.value, true)}
					>
						{panels.map(({ label }, index) => {
							const part = parts[index];
							return (
								<option key={label} value={label}>
									{part?.number ? `${part.number} ${part.name}` : label}
								</option>
							);
						})}
					</select>
				</label>
			)}
			{partPicker ? <div>{contents}</div> : contents}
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
