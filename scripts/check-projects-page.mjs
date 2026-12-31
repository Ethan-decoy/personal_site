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
	const calendarHtml =
		renderedHtml.match(
			/<section\b[^>]*data-github-contribution-calendar="true"[^>]*>[\s\S]*?<\/section>/,
		)?.[0] ?? "";
	const renderedDayCount =
		calendarHtml.split("data-contribution-day=").length - 1;
	const dailyCells = Array.from(
		calendarHtml.matchAll(
			/<button\b[^>]*data-contribution-day="([^"]+)"[^>]*aria-label="([^"]+)"[^>]*>/g,
		),
	);
	const chinese = calendarHtml.includes("次贡献");
	const dateFormat = new Intl.DateTimeFormat(chinese ? "zh-CN" : "en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});
	const today = new Date();
	const localDate = [
		today.getFullYear(),
		String(today.getMonth() + 1).padStart(2, "0"),
		String(today.getDate()).padStart(2, "0"),
	].join("-");
	const initial =
		days.find((day) => day.date === localDate) ?? days[days.length - 1];
	const detail = calendarHtml.match(
		/<time datetime="([^"]+)">([^<]+)<\/time> · <span[^>]*>([^<]+)<\/span>/i,
	);
	const weekday = new Intl.DateTimeFormat(chinese ? "zh-CN" : "en-US", {
		weekday: chinese ? "long" : "short",
		timeZone: "UTC",
	}).format(Date.parse(initial.date));
	const countLabel = (count) => {
		if (!count) return chinese ? "无贡献" : "No contributions";
		const unit = chinese
			? "次贡献"
			: count === 1
				? "contribution"
				: "contributions";
		return `${count} ${unit}`;
	};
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
			name: "one inline detail shows today or the last snapshot day, with no picker or popup",
			pass:
				!/<select\b|\stitle=|role="tooltip"/i.test(calendarHtml) &&
				detail?.[1] === initial.date &&
				detail[2].includes(weekday) &&
				detail[3] === countLabel(initial.count),
		},
		{
			name: "each date has an accessible label and the days share one tab stop",
			pass:
				dailyCells.length === days.length &&
				dailyCells.every(([tag, value, label], index) => {
					const day = days[index];
					const date = dateFormat.format(Date.parse(day.date));
					return (
						value === day.date &&
						label === `${date} · ${countLabel(day.count)}` &&
						tag
							.toLowerCase()
							.includes(`tabindex="${value === initial.date ? 0 : -1}"`)
					);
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
				/<fieldset\b[^>]*aria-label=/.test(calendarHtml) &&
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
