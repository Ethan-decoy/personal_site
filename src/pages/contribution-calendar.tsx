import {
	type CSSProperties,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { githubContributionCalendar as calendar } from "../github-contributions";
import { type Locale, useI18n } from "../i18n";
import type { Theme } from "../themes";
import "./contribution-calendar.css";

function calendarLabels(locale: Locale) {
	const language = locale === "zh" ? "zh-CN" : "en-US";
	const date = new Intl.DateTimeFormat(language, {
		year: "numeric",
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});
	const month = new Intl.DateTimeFormat(language, {
		month: "short",
		timeZone: "UTC",
	});
	const weekday = new Intl.DateTimeFormat(language, {
		weekday: "narrow",
		timeZone: "UTC",
	});

	const months = calendar.weeks.flatMap((week, index) => {
		const first = week.days.find((day) => day?.date.endsWith("-01"));
		return first
			? [{ index, label: month.format(Date.parse(first.date)) }]
			: [];
	});
	// Allow three columns for a month name at the narrowest grid size.
	if (months[0].index >= 3) {
		months.unshift({
			index: 0,
			label: month.format(Date.parse(calendar.from)),
		});
	}
	// The first week can be partial. The next one always has all seven days.
	const weekdays = calendar.weeks[1].days.flatMap((day, index) =>
		day && index % 2 === 1
			? [{ row: index + 1, label: weekday.format(Date.parse(day.date)) }]
			: [],
	);
	const formatDate = (value: string) => date.format(Date.parse(value));
	const weeks = calendar.weeks.map(({ firstDay, days }) => ({
		firstDay,
		days: days.map((day) => day && { ...day, label: formatDate(day.date) }),
	}));
	return {
		total: calendar.totalContributions.toLocaleString(language),
		range: `${formatDate(calendar.from)} — ${formatDate(calendar.to)}`,
		months,
		weekdays,
		weeks,
		newestFirst: weeks
			.flatMap((week) => week.days.filter((day) => day !== null))
			.reverse(),
	};
}

function useCalendarScroll() {
	const scrollRef = useRef<HTMLDivElement>(null);
	const [scrollable, setScrollable] = useState(false);

	useLayoutEffect(() => {
		const scroller = scrollRef.current;
		if (!scroller) return;
		let previousEnd = 0;
		const measure = () => {
			const end = scroller.scrollWidth - scroller.clientWidth;
			setScrollable(end > 0);
			// Follow the latest weeks on resize unless the reader moved back.
			if (end > 0 && scroller.scrollLeft >= previousEnd - 1) {
				scroller.scrollLeft = scroller.scrollWidth;
			}
			previousEnd = end;
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(scroller);
		if (scroller.firstElementChild)
			observer.observe(scroller.firstElementChild);
		return () => observer.disconnect();
	}, []);

	return { scrollRef, scrollable };
}

export default function ContributionCalendar({ theme }: { theme: Theme }) {
	const { locale, t } = useI18n();
	const { scrollRef, scrollable } = useCalendarScroll();
	const hintId = useId();
	const labels = useMemo(() => calendarLabels(locale), [locale]);
	const contributionWord = (count: number) =>
		t(
			count === 1
				? "projects.activity.contribution"
				: "projects.activity.contributions",
		);
	const unit = contributionWord(calendar.totalContributions);
	const dayLabel = ({ label, count }: { label: string; count: number }) =>
		`${label} · ${count === 0 ? t("projects.activity.none") : `${count} ${contributionWord(count)}`}`;
	const calendarStyle = {
		borderColor: theme.borderLight,
		color: theme.textSec,
		"--github-week-count": calendar.weeks.length,
		"--github-contribution-level-0": theme.bgDeep,
		"--github-contribution-level-1": `${theme.text}24`,
		"--github-contribution-level-2": `${theme.text}52`,
		"--github-contribution-level-3": `${theme.text}8A`,
		"--github-contribution-level-4": `${theme.text}D1`,
		"--github-contribution-border": theme.borderLight,
		"--github-contribution-accent": theme.accent,
		"--github-profile-surface": theme.bg,
		"--github-profile-hover-surface": theme.bgDeep,
		"--github-profile-hover-border": theme.border,
	} as CSSProperties;

	return (
		<section
			data-github-contribution-calendar="true"
			className="border-y py-5 sm:py-6"
			style={calendarStyle}
		>
			<header className="flex items-start justify-between gap-4 sm:gap-6">
				<div className="min-w-0">
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
						<h2 className="font-semibold uppercase tracking-[0.15em]">
							{t("projects.activity.eyebrow")}
						</h2>
						<p className="tabular-nums">{labels.range}</p>
					</div>
					<p className="mt-2 text-sm">
						<span
							className="text-2xl font-semibold tracking-tight tabular-nums"
							style={{ color: theme.text }}
						>
							{labels.total}
						</span>{" "}
						{unit}
					</p>
				</div>
				<a
					href={`https://github.com/${calendar.username}`}
					target="_blank"
					rel="noreferrer"
					className="github-profile-link group"
				>
					<span className="sr-only">
						{t("projects.activity.open")} · {calendar.username}
					</span>
					<svg
						aria-hidden="true"
						className="h-4 w-4 transition-transform duration-200 ease-out group-hover:-translate-y-px group-hover:translate-x-px motion-reduce:transform-none motion-reduce:transition-none"
						viewBox="0 0 16 16"
						fill="currentColor"
					>
						<path d="M3.75 2h3.5a.75.75 0 0 1 0 1.5h-3.5a.25.25 0 0 0-.25.25v8.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-3.5a.75.75 0 0 1 1.5 0v3.5A1.75 1.75 0 0 1 12.25 14h-8.5A1.75 1.75 0 0 1 2 12.25v-8.5C2 2.784 2.784 2 3.75 2Zm6.854-1h4.146a.25.25 0 0 1 .25.25v4.146a.25.25 0 0 1-.427.177L13.03 4.03 9.28 7.78a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l3.75-3.75-1.543-1.543A.25.25 0 0 1 10.604 1Z" />
					</svg>
				</a>
			</header>

			<div
				ref={scrollRef}
				role="img"
				aria-label={`${labels.total} ${unit}, ${labels.range}`}
				aria-describedby={scrollable ? hintId : undefined}
				tabIndex={scrollable ? 0 : undefined}
				className="github-contribution-scroll mt-6"
			>
				<div aria-hidden="true" className="github-contribution-canvas">
					<div className="github-contribution-calendar-row mb-1.5">
						<div className="github-contribution-months">
							{labels.months.map(({ index, label }) => (
								<span
									key={index}
									style={{
										gridColumn: `${index + 1} / -1`,
										justifySelf:
											calendar.weeks.length - index < 3 ? "end" : "start",
									}}
								>
									{label}
								</span>
							))}
						</div>
					</div>
					<div className="github-contribution-calendar-row">
						<div className="github-contribution-weekdays">
							{labels.weekdays.map(({ row, label }) => (
								<span key={row} style={{ gridRow: row }}>
									{label}
								</span>
							))}
						</div>
						<div className="github-contribution-weeks">
							{labels.weeks.map((week, weekIndex) => (
								<div
									key={week.firstDay}
									className="github-contribution-week"
									style={{ animationDelay: `${weekIndex * 6}ms` }}
								>
									{week.days.map((day, weekday) =>
										day ? (
											<span
												key={day.date}
												data-contribution-day={day.date}
												data-level={day.level}
												className="github-contribution-day"
												title={dayLabel(day)}
											/>
										) : (
											<span
												key={`${week.firstDay}-empty-${weekday}`}
												className="github-contribution-day github-contribution-day-empty"
											/>
										),
									)}
								</div>
							))}
						</div>
					</div>
				</div>
			</div>

			<div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
				<select
					aria-label={t("projects.activity.daily")}
					className="min-h-9 min-w-0 max-w-full cursor-pointer rounded-lg border px-2 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-[3px]"
					style={{
						color: theme.text,
						backgroundColor: theme.bg,
						borderColor: theme.border,
						outlineColor: theme.accent,
					}}
				>
					{labels.newestFirst.map((day) => (
						<option key={day.date} value={day.date}>
							{dayLabel(day)}
						</option>
					))}
				</select>
				{scrollable && <p id={hintId}>{t("projects.activity.scrollHint")}</p>}
			</div>
		</section>
	);
}
