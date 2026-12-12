import { readContributionSnapshot } from "./contribution-snapshot.mjs";
import rawSnapshot from "./data/github-contributions.json";

export type {
	ContributionDay,
	ContributionLevel,
	ContributionWeek,
	GitHubContributionCalendar,
} from "./contribution-snapshot.mjs";

export const githubContributionCalendar = readContributionSnapshot(rawSnapshot);
