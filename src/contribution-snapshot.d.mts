export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
	date: string;
	count: number;
	level: ContributionLevel;
}

export interface ContributionWeek {
	firstDay: string;
	days: Array<ContributionDay | null>;
}

export interface GitHubContributionCalendar {
	username: string;
	from: string;
	to: string;
	totalContributions: number;
	weeks: ContributionWeek[];
}

export function readContributionSnapshot(
	snapshot: unknown,
	expectedUsername?: string,
): GitHubContributionCalendar;
