import type { KeyboardEvent } from "react";

// Work tabs activate on focus. Life tabs wait for a click, Enter or Space.
export function focusAdjacentTab(event: KeyboardEvent<HTMLButtonElement>) {
	const tabs = event.currentTarget
		.closest('[role="tablist"]')
		?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
	if (!tabs?.length) return;

	const current = Array.from(tabs).indexOf(event.currentTarget);
	let next: number;
	switch (event.key) {
		case "ArrowLeft":
			next = (current + tabs.length - 1) % tabs.length;
			break;
		case "ArrowRight":
			next = (current + 1) % tabs.length;
			break;
		case "Home":
			next = 0;
			break;
		case "End":
			next = tabs.length - 1;
			break;
		default:
			return;
	}

	event.preventDefault();
	tabs[next].focus();
}
