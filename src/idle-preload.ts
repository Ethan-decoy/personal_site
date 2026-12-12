type NetworkAwareNavigator = Navigator & {
	connection?: { effectiveType?: string; saveData?: boolean };
};

function canPreload() {
	const connection = (window.navigator as NetworkAwareNavigator).connection;
	return (
		!connection?.saveData &&
		connection?.effectiveType !== "slow-2g" &&
		connection?.effectiveType !== "2g"
	);
}

/** One background task per request. Explicit navigation never waits on this. */
export function scheduleIdlePreload(task: () => void, timeout = 2_000) {
	let cancelIdle: (() => void) | undefined;

	function run() {
		cancelIdle = undefined;
		if (!canPreload()) return;
		if (document.visibilityState === "visible") task();
		else document.addEventListener("visibilitychange", schedule);
	}

	function schedule() {
		if (document.visibilityState !== "visible") {
			document.addEventListener("visibilitychange", schedule);
			return;
		}
		document.removeEventListener("visibilitychange", schedule);
		if (window.requestIdleCallback) {
			const handle = window.requestIdleCallback(run, { timeout });
			cancelIdle = () => window.cancelIdleCallback(handle);
		} else {
			const handle = window.setTimeout(run, 800);
			cancelIdle = () => window.clearTimeout(handle);
		}
	}

	if (canPreload()) {
		if (document.readyState === "complete") schedule();
		else window.addEventListener("load", schedule, { once: true });
	}

	return () => {
		window.removeEventListener("load", schedule);
		document.removeEventListener("visibilitychange", schedule);
		cancelIdle?.();
	};
}
