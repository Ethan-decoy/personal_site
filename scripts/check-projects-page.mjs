import { readFile } from "node:fs/promises";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import "./check-contribution-refresh.mjs";

const vite = await createServer({
	server: { middlewareMode: true },
	appType: "custom",
	logLevel: "silent",
});

try {
	const [calendarSource, css, workflow] = await Promise.all([
		readFile(
			new URL("../src/pages/contribution-calendar.tsx", import.meta.url),
			"utf8",
		),
		readFile(
			new URL("../src/pages/contribution-calendar.css", import.meta.url),
			"utf8",
		),
		readFile(
			new URL("../.github/workflows/deploy.yml", import.meta.url),
			"utf8",
		),
	]);
	const [
		{ default: ProjectsPage },
		{ getTheme },
		{ I18nProvider },
		{ githubContributionCalendar: calendar },
	] = await Promise.all([
		vite.ssrLoadModule("/src/pages/projects.tsx"),
		vite.ssrLoadModule("/src/themes.ts"),
		vite.ssrLoadModule("/src/i18n/index.tsx"),
		vite.ssrLoadModule("/src/github-contributions.ts"),
	]);

	const days = calendar.weeks.flatMap((week) =>
		week.days.filter((day) => day !== null),
	);
	const renderedHtml = renderToStaticMarkup(
		React.createElement(
			I18nProvider,
			null,
			React.createElement(ProjectsPage, {
				theme: getTheme("github", "light"),
			}),
		),
	);
	const renderedDayCount =
		renderedHtml.split("data-contribution-day=").length - 1;
	const pickers = Array.from(
		renderedHtml.matchAll(
			/<select\b[^>]*aria-label="(每日贡献|Daily contributions)"[^>]*>([\s\S]*?)<\/select>/g,
		),
	);
	const [picker] = pickers;
	const dailyOptions = Array.from(
		picker?.[2].matchAll(
			/<option\b[^>]*value="([^"]+)"[^>]*>([^<]+)<\/option>/g,
		) ?? [],
	);
	const chinese = picker?.[1] === "每日贡献";
	const dateFormat = new Intl.DateTimeFormat(chinese ? "zh-CN" : "en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});
	const refreshStep = workflow.indexOf("pnpm fetch:contributions");
	const buildStep = workflow.indexOf("pnpm build");
	const checks = [
		{
			name: "the snapshot contains one complete contribution year",
			pass:
				calendar.weeks.length >= 52 &&
				calendar.weeks.length <= 54 &&
				days.length >= 365 &&
				days.length <= 371,
		},
		{
			name: "the snapshot total matches its daily contribution counts",
			pass:
				days.reduce((total, day) => total + day.count, 0) ===
				calendar.totalContributions,
		},
		{
			name: "every contribution day is rendered by the local calendar",
			pass: renderedDayCount === days.length,
		},
		{
			name: "one labeled selector lists every date and count, newest first",
			pass:
				pickers.length === 1 &&
				!/^<select\b[^>]*\s(?:disabled|tabindex="-1")/i.test(picker[0]) &&
				!/<(?=[^>]*data-contribution-day=)[^>]*tabindex="\d+"/i.test(
					renderedHtml,
				) &&
				dailyOptions.length === days.length &&
				dailyOptions.every(([, value, label], index) => {
					const day = days[days.length - 1 - index];
					const date = dateFormat.format(Date.parse(day.date));
					const unit = chinese
						? "次贡献"
						: day.count === 1
							? "contribution"
							: "contributions";
					const count = day.count
						? `${day.count} ${unit}`
						: chinese
							? "无贡献"
							: "No contributions";
					return value === day.date && label === `${date} · ${count}`;
				}),
		},
		{
			name: "the projects page uses local images and no remote chart",
			pass:
				!/<img\b[^>]*\ssrc=["'](?:https?:)?\/\//i.test(renderedHtml) &&
				!renderedHtml.includes("ghchart.rshah.org"),
		},
		{
			name: "the calendar exposes a concise accessible chart summary",
			pass:
				renderedHtml.includes('role="img"') &&
				renderedHtml.includes(
					calendar.totalContributions.toLocaleString("zh-CN"),
				),
		},
		{
			name: "the activity view links to the canonical GitHub profile",
			pass: renderedHtml.includes(`https://github.com/${calendar.username}`),
		},
		{
			name: "narrow screens start at the most recent contribution weeks",
			pass: calendarSource.includes(
				"scroller.scrollLeft = scroller.scrollWidth",
			),
		},
		{
			name: "calendar motion respects reduced-motion preferences",
			pass:
				css.includes("@media (prefers-reduced-motion: reduce)") &&
				css.includes(".github-contribution-week"),
		},
		{
			name: "deployment refreshes contribution data before building",
			pass: refreshStep !== -1 && buildStep !== -1 && refreshStep < buildStep,
		},
	];

	console.log(
		JSON.stringify(
			{
				username: calendar.username,
				from: calendar.from,
				to: calendar.to,
				totalContributions: calendar.totalContributions,
				weeks: calendar.weeks.length,
				days: days.length,
				renderedDayCount,
				htmlBytes: Buffer.byteLength(renderedHtml),
			},
			null,
			2,
		),
	);
	for (const check of checks) {
		console.log(`${check.pass ? "PASS" : "FAIL"} ${check.name}`);
	}
	if (checks.some((check) => !check.pass)) process.exitCode = 1;
} finally {
	await vite.close();
}
