const DAY_MS = 86_400_000;

function isoDay(timestamp) {
	return new Date(timestamp).toISOString().slice(0, 10);
}

function parseDay(value, field) {
	const timestamp = Date.parse(`${value}T00:00:00Z`);
	if (!Number.isFinite(timestamp) || isoDay(timestamp) !== value) {
		throw new Error(`Invalid GitHub contribution date: ${field}`);
	}
	return timestamp;
}

// Both the refresh script and the browser consume the same Sunday-first grid.
export function readContributionSnapshot(snapshot, expectedUsername) {
	if (
		snapshot?.version !== 1 ||
		typeof snapshot.username !== "string" ||
		!snapshot.username.trim() ||
		(expectedUsername &&
			snapshot.username.toLowerCase() !== expectedUsername.toLowerCase())
	) {
		throw new Error("Invalid GitHub contribution snapshot version or username");
	}

	const from = parseDay(snapshot.from, "from");
	const to = parseDay(snapshot.to, "to");
	const dayCount = (to - from) / DAY_MS + 1;
	if (dayCount < 365 || dayCount > 371) {
		throw new Error(
			`Expected a full contribution year, received ${dayCount} days`,
		);
	}

	const firstWeekday = new Date(from).getUTCDay();
	const weekCount = Math.ceil((firstWeekday + dayCount) / 7);
	if (!Array.isArray(snapshot.weeks) || snapshot.weeks.length !== weekCount) {
		throw new Error(`Expected ${weekCount} GitHub contribution weeks`);
	}

	let date = from - firstWeekday * DAY_MS;
	let total = 0;
	for (const week of snapshot.weeks) {
		if (
			week?.firstDay !== isoDay(date) ||
			!Array.isArray(week.days) ||
			week.days.length !== 7
		) {
			throw new Error(`Invalid GitHub contribution week: ${isoDay(date)}`);
		}
		for (const day of week.days) {
			// Only the outer edges of the first and last week may be empty.
			if (date < from || date > to) {
				if (day !== null) {
					throw new Error(
						`Unexpected contribution outside range: ${isoDay(date)}`,
					);
				}
			} else {
				if (
					day?.date !== isoDay(date) ||
					!Number.isSafeInteger(day.count) ||
					day.count < 0 ||
					!Number.isInteger(day.level) ||
					day.level < 0 ||
					day.level > 4
				) {
					throw new Error(`Invalid GitHub contribution day: ${isoDay(date)}`);
				}
				total += day.count;
			}
			date += DAY_MS;
		}
	}
	if (!Number.isSafeInteger(total) || snapshot.totalContributions !== total) {
		throw new Error("GitHub contribution total does not match daily counts");
	}
	return snapshot;
}
