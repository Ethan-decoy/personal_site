import { readContributionSnapshot } from "../src/contribution-snapshot.mjs";

const GRAPHQL_LEVELS = {
	NONE: 0,
	FIRST_QUARTILE: 1,
	SECOND_QUARTILE: 2,
	THIRD_QUARTILE: 3,
	FOURTH_QUARTILE: 4,
};

function readAttributes(tag) {
	return Object.fromEntries(
		[...tag.matchAll(/\s([\w:-]+)="([^"]*)"/g)].map((match) => [
			match[1],
			match[2],
		]),
	);
}

function decodeHtmlText(value) {
	return value
		.replace(/<[^>]+>/g, "")
		.replaceAll("&amp;", "&")
		.replaceAll("&quot;", '"')
		.replaceAll("&#39;", "'")
		.replaceAll("&apos;", "'")
		.trim();
}

function createSnapshot({ username, source, days, totalContributions }) {
	days.sort((left, right) => left.date.localeCompare(right.date));
	const weeks = [];
	for (const day of days) {
		const date = new Date(`${day.date}T00:00:00Z`);
		const weekday = date.getUTCDay();
		date.setUTCDate(date.getUTCDate() - weekday);
		const firstDay = date.toISOString().slice(0, 10);
		if (weeks.at(-1)?.firstDay !== firstDay) {
			weeks.push({ firstDay, days: Array(7).fill(null) });
		}
		const week = weeks.at(-1);
		if (week.days[weekday]) {
			throw new Error(`Duplicate contribution date: ${day.date}`);
		}
		week.days[weekday] = day;
	}

	return readContributionSnapshot({
		version: 1,
		username,
		generatedAt: new Date().toISOString(),
		source,
		from: days[0]?.date,
		to: days.at(-1)?.date,
		totalContributions,
		weeks,
	});
}

async function fetchGraphqlSnapshot(username, token, request) {
	const query = `
		query Contributions($login: String!) {
			user(login: $login) {
				contributionsCollection {
					contributionCalendar {
						totalContributions
						weeks {
							contributionDays {
								date
								contributionCount
								contributionLevel
							}
						}
					}
				}
			}
		}
	`;
	const response = await request("https://api.github.com/graphql", {
		method: "POST",
		headers: {
			Accept: "application/vnd.github+json",
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
			"User-Agent": "Ethan-decoy-personal-site",
		},
		body: JSON.stringify({ query, variables: { login: username } }),
	});

	if (!response.ok) {
		throw new Error(
			`GitHub GraphQL returned ${response.status} ${response.statusText}`,
		);
	}

	const payload = await response.json();
	if (payload.errors?.length) {
		throw new Error(
			`GitHub GraphQL error: ${payload.errors
				.map((error) => error.message)
				.join("; ")}`,
		);
	}

	const calendar =
		payload.data?.user?.contributionsCollection?.contributionCalendar;
	if (!calendar) {
		throw new Error(`GitHub user not found: ${username}`);
	}

	const days = calendar.weeks.flatMap((week) =>
		week.contributionDays.map((day) => {
			const level = GRAPHQL_LEVELS[day.contributionLevel];
			if (level === undefined) {
				throw new Error(`Unknown contribution level: ${day.contributionLevel}`);
			}
			return {
				date: day.date,
				count: day.contributionCount,
				level,
			};
		}),
	);

	return createSnapshot({
		username,
		source: "github-graphql",
		days,
		totalContributions: calendar.totalContributions,
	});
}

function readTooltipCount(value) {
	if (/^No contributions\b/i.test(value)) return 0;
	const match = value.match(/^([\d,]+)\s+contributions?\b/i);
	if (!match) {
		throw new Error(`Could not parse contribution tooltip: ${value}`);
	}
	return Number.parseInt(match[1].replaceAll(",", ""), 10);
}

async function fetchPublicProfileSnapshot(username, request) {
	const response = await request(
		`https://github.com/users/${encodeURIComponent(username)}/contributions`,
		{
			headers: {
				Accept: "text/html",
				"User-Agent": "Ethan-decoy-personal-site",
			},
		},
	);
	if (!response.ok) {
		throw new Error(
			`GitHub contributions page returned ${response.status} ${response.statusText}`,
		);
	}

	const html = await response.text();
	const tooltips = new Map();
	for (const match of html.matchAll(
		/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g,
	)) {
		const attributes = readAttributes(match[1]);
		if (!attributes.for) continue;
		tooltips.set(attributes.for, match[2]);
	}

	const days = [];
	for (const match of html.matchAll(/<td\b[^>]*>/g)) {
		const attributes = readAttributes(match[0]);
		if (!attributes.class?.split(/\s+/).includes("ContributionCalendar-day")) {
			continue;
		}

		const tooltip = tooltips.get(attributes.id);
		if (
			!attributes["data-date"] ||
			!tooltip ||
			!attributes["data-level"]?.trim()
		) {
			throw new Error("GitHub contribution cell is missing required data");
		}
		days.push({
			date: attributes["data-date"],
			count: readTooltipCount(decodeHtmlText(tooltip)),
			level: Number(attributes["data-level"]),
		});
	}

	return createSnapshot({
		username,
		source: "github-public-profile",
		days,
		totalContributions: days.reduce((total, day) => total + day.count, 0),
	});
}

function errorMessage(error) {
	return error instanceof Error ? error.message : String(error);
}

export async function refreshContributions({
	username,
	token,
	request,
	readExisting,
	writeSnapshot,
	warn = console.warn,
}) {
	let snapshot;
	if (token) {
		try {
			snapshot = await fetchGraphqlSnapshot(username, token, request);
		} catch (error) {
			warn(`GraphQL failed, trying the public profile. ${errorMessage(error)}`);
		}
	}

	if (!snapshot) {
		try {
			snapshot = await fetchPublicProfileSnapshot(username, request);
		} catch (error) {
			try {
				readContributionSnapshot(await readExisting(), username);
			} catch (existingError) {
				throw new Error(
					`Contribution refresh failed. ${errorMessage(error)}. No usable local snapshot. ${errorMessage(existingError)}`,
					{ cause: error },
				);
			}
			warn(
				`Keeping the existing contribution snapshot. ${errorMessage(error)}`,
			);
			return;
		}
	}

	await writeSnapshot(snapshot);
}
