import assert from "node:assert/strict";
import { refreshContributions } from "./refresh-contributions.mjs";

const username = "example";
const graphqlUrl = "https://api.github.com/graphql";
const profileUrl = `https://github.com/users/${username}/contributions`;
const dates = Array.from({ length: 365 }, (_, index) =>
	new Date(Date.UTC(2024, 0, 1 + index)).toISOString().slice(0, 10),
);

function graphqlResponse(totalContributions) {
	const contributionDays = dates.map((date) => ({
		date,
		contributionCount: 1,
		contributionLevel: "FIRST_QUARTILE",
	}));
	const contributionCalendar = {
		totalContributions,
		weeks: [{ contributionDays }],
	};
	return Response.json({
		data: { user: { contributionsCollection: { contributionCalendar } } },
	});
}

function profileResponse(dayCount) {
	return new Response(
		dates
			.slice(0, dayCount)
			.map(
				(date) => `<td class="ContributionCalendar-day" id="${date}"
					data-date="${date}" data-level="0"></td>
					<tool-tip for="${date}">No contributions on ${date}</tool-tip>`,
			)
			.join(""),
	);
}

// Run the real parsers and fallback order without network or filesystem access.
function refresh({ graphql, profile, existing }) {
	const requests = [];
	const writes = [];
	const done = refreshContributions({
		username,
		token: graphql ? "test" : undefined,
		request: async (url) => {
			requests.push(url);
			if (url === graphqlUrl && graphql) return graphql;
			if (url === profileUrl && profile) return profile;
			throw new Error("Offline");
		},
		readExisting: () => existing,
		writeSnapshot: (snapshot) => writes.push(snapshot),
		warn: () => {},
	});
	return { requests, writes, done };
}

const primary = refresh({ graphql: graphqlResponse(365) });
await primary.done;
assert.deepEqual(primary.requests, [graphqlUrl]);
assert.equal(primary.writes.length, 1);
const [valid] = primary.writes;
assert.equal(valid.totalContributions, 365);
assert.equal(valid.weeks[0].days[0], null);
assert.equal(valid.weeks[0].days[1].date, dates[0]);

const fallback = refresh({
	graphql: graphqlResponse(364), // 365 daily counts, incorrect total
	profile: profileResponse(365),
});
await fallback.done;
assert.deepEqual(fallback.requests, [graphqlUrl, profileUrl]);
assert.equal(fallback.writes.length, 1);
assert.equal(fallback.writes[0].totalContributions, 0);

for (const profile of [undefined, profileResponse(0), profileResponse(364)]) {
	const result = refresh({ profile, existing: valid });
	await result.done;
	assert.deepEqual(result.requests, [profileUrl]);
	assert.deepEqual(result.writes, []);
}

const gap = structuredClone(valid);
gap.weeks[10].days[0] = null;
gap.totalContributions--;
for (const existing of [
	undefined,
	{ ...valid, username: "different-user" },
	{ ...valid, totalContributions: 0 },
	{ ...valid, weeks: Array(53).fill(null) },
	gap,
]) {
	const result = refresh({ existing });
	await assert.rejects(result.done, /No usable local snapshot/);
	assert.deepEqual(result.writes, []);
}
console.log(
	"PASS GitHub refresh checks both sources and reuses only valid snapshots",
);
