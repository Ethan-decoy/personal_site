import type { CSSProperties, ReactNode } from "react";
import { SectionTitle } from "../components";
import { type DictKey, useI18n } from "../i18n";
import type { Theme, ThemeMode } from "../themes";
import ContributionCalendar from "./contribution-calendar";
import "./projects.css";

type ProjectCompanion = {
	href: string;
	logoSrc: string;
	sourceLabelKey: DictKey;
};

type ProjectListing = {
	id: string;
	name: string;
	href: string;
	descriptionKey: DictKey;
	sourceLabelKey: DictKey;
	stack: string;
	logo?: ReactNode;
	editionLabelKey?: DictKey;
	contributionHref?: string;
	companion?: ProjectCompanion;
};

function QuestBranchLogo() {
	return (
		<div className="flex h-8 w-8 shrink-0 items-center justify-center">
			{/* Original geometry and theme colors: https://github.com/Ethan-decoy/QuestBranch/blob/main/scripts/export-app-icon.mjs */}
			<svg
				aria-hidden="true"
				viewBox="-48 -90 696 696"
				className="h-7 w-7"
				fill="var(--questbranch-logo)"
			>
				<path d="M 256 0 A 256 256 0 0 0 0 256 A 256 256 0 0 0 256 512 C 198 477 166 425 166 360 C 166 284 216 243 278 210 C 340 177 366 144 366 98 C 366 38 327 0 256 0 Z" />
				<path d="M 455.442719 0 L 560 0 A 40 40 0 0 1 600 40 L 600 135.27864 A 64.72136 64.72136 0 0 1 535.27864 200 C 465.27864 200 419 234 371 275 C 331 309.166667 314 350 314 390 C 380 330 447 270 515 270 L 560 270 A 40 40 0 0 1 600 310 C 600 394 523 473 447 502 C 420 512.302632 389 516 352 516 C 288 516 240 471 240 408 C 240 344 293 298 345 253 C 397 208 430.72136 169 430.72136 105 L 430.72136 24.72136 A 24.72136 24.72136 0 0 1 455.442719 0 Z" />
			</svg>
		</div>
	);
}

const PROJECT_TOOLS = [
	{
		id: "questbranch",
		name: "QuestBranch",
		logo: <QuestBranchLogo />,
		href: "https://github.com/Ethan-decoy/QuestBranch",
		descriptionKey: "projects.questBranch.description",
		sourceLabelKey: "projects.questBranch.sourceLabel",
		stack: "TypeScript / React / Electron",
		editionLabelKey: "projects.questBranch.standalone.label",
		companion: {
			href: "https://github.com/Ethan-decoy/QuestBranch-DSH",
			logoSrc: "assets/projects/deepseek-whale.svg",
			sourceLabelKey: "projects.questBranch.dsh.sourceLabel",
		},
	},
	{
		id: "session-weave",
		name: "SessionWeave",
		href: "https://github.com/Ethan-decoy/session_weave",
		descriptionKey: "projects.sessionWeave.description",
		sourceLabelKey: "projects.sessionWeave.sourceLabel",
		stack: "TypeScript / Node.js",
	},
	{
		id: "engineering-skills",
		name: "Engineering Skills",
		href: "https://github.com/Ethan-decoy/engineering-skills",
		descriptionKey: "projects.engineeringSkills.description",
		sourceLabelKey: "projects.engineeringSkills.sourceLabel",
		stack: "Agent Skills / Markdown",
	},
	{
		id: "design-skills",
		name: "Design Skills",
		href: "https://github.com/Ethan-decoy/design-skills",
		descriptionKey: "projects.designSkills.description",
		sourceLabelKey: "projects.designSkills.sourceLabel",
		stack: "Agent Skills / Markdown",
	},
] as const satisfies readonly ProjectListing[];

const PROJECT_TOYS = [
	{
		id: "try",
		name: "Try",
		logo: (
			<img
				src={`${import.meta.env.BASE_URL}assets/projects/try-app-icon.svg`}
				alt=""
				width={32}
				height={32}
				decoding="async"
				className="h-8 w-8 shrink-0"
			/>
		),
		href: "https://github.com/Ethan-decoy/Try",
		descriptionKey: "projects.try.description",
		sourceLabelKey: "projects.try.sourceLabel",
		stack: "Rust / Slint",
	},
	{
		id: "slint-math-input",
		name: "slint-math-input",
		href: "https://github.com/Ethan-decoy/slint_math_input",
		descriptionKey: "projects.mathInput.description",
		sourceLabelKey: "projects.mathInput.sourceLabel",
		stack: "Rust / Slint",
	},
	{
		id: "telegram-media-recovery",
		name: "TelegramMediaRecovery",
		href: "https://github.com/Alirezatz/TelegramMediaRecovery",
		descriptionKey: "projects.telegramMediaRecovery.description",
		sourceLabelKey: "projects.telegramMediaRecovery.sourceLabel",
		stack: "C# / .NET / WPF",
		contributionHref:
			"https://github.com/Alirezatz/TelegramMediaRecovery/pulls?q=is%3Apr+is%3Amerged+author%3AEthan-decoy",
	},
] as const satisfies readonly ProjectListing[];

function CompanionLink({ companion }: { companion: ProjectCompanion }) {
	const { t } = useI18n();
	const label = t(companion.sourceLabelKey);
	return (
		<>
			<a
				href={companion.href}
				target="_blank"
				rel="noreferrer"
				aria-label={label}
				title={label}
				className="project-card-companion"
			>
				<span className="project-card-companion-copy">
					<img
						src={`${import.meta.env.BASE_URL}${companion.logoSrc}`}
						alt=""
						width={36}
						height={27}
						className="project-card-companion-logo"
					/>
				</span>
			</a>
			<svg
				aria-hidden="true"
				className="project-card-divider"
				viewBox="0 0 24 180"
				preserveAspectRatio="none"
			>
				<path
					d="M24 0 0 180"
					fill="none"
					stroke="currentColor"
					vectorEffect="non-scaling-stroke"
				/>
			</svg>
		</>
	);
}

function ProjectCard({ project }: { project: ProjectListing }) {
	const { t } = useI18n();
	const { companion, contributionHref, editionLabelKey } = project;
	const titleId = `project-${project.id}-title`;
	const creditId = contributionHref
		? `project-${project.id}-contributor`
		: undefined;

	return (
		<article
			aria-labelledby={titleId}
			className={`project-card-entry${contributionHref ? " project-card-entry--contribution" : ""}`}
		>
			<div
				className={`project-card${companion ? " project-card--paired" : ""}`}
			>
				<div className="project-card-main flex min-w-0 flex-1 flex-col gap-3 p-4">
					<div className="flex items-center gap-2">
						{project.logo}
						<h3
							id={titleId}
							className="min-w-0 text-lg font-semibold tracking-tight"
						>
							<a
								href={project.href}
								target="_blank"
								rel="noreferrer"
								aria-label={t(project.sourceLabelKey)}
								aria-describedby={creditId}
								title={editionLabelKey ? t(editionLabelKey) : undefined}
								className="project-card-source"
							>
								<span lang="en">{project.name}</span>
							</a>
						</h3>
					</div>
					<p className="text-balance text-[13px] leading-6">
						{t(project.descriptionKey)}
					</p>
					<p
						lang="en"
						className="project-card-stack mt-auto font-mono text-[11px]"
					>
						{project.stack}
					</p>
				</div>
				{companion && <CompanionLink companion={companion} />}
			</div>
			{contributionHref && (
				<a
					id={creditId}
					href={contributionHref}
					target="_blank"
					rel="noreferrer"
					className="project-card-contributor"
					aria-label={`${project.name} · ${t("projects.contributor.sourceLabel")}`}
					title={t("projects.contributor.sourceLabel")}
				>
					<svg
						aria-hidden="true"
						className="project-card-contributor-shoulder"
						viewBox="0 0 24 25"
						preserveAspectRatio="none"
					>
						<path
							className="project-card-contributor-face"
							d="M0 0 H24 V.5 H23.5 C14.5 .5 14 24.5 0 24.5 Z"
						/>
						<path
							className="project-card-contributor-outline"
							d="M0 .5 H23.5 C14.5 .5 14 24.5 0 24.5"
							fill="none"
							vectorEffect="non-scaling-stroke"
						/>
					</svg>
					{t("projects.contributor.label")}
				</a>
			)}
		</article>
	);
}

function ProjectSection({
	id,
	title,
	projects,
}: {
	id: string;
	title: string;
	projects: readonly ProjectListing[];
}) {
	return (
		<section className="mt-14 sm:mt-16" aria-labelledby={`${id}-title`}>
			<h2 id={`${id}-title`} className="text-base font-semibold tracking-tight">
				{title}
			</h2>
			<div className="project-card-grid mt-5">
				{projects.map((project) => (
					<ProjectCard key={project.id} project={project} />
				))}
			</div>
		</section>
	);
}

export default function ProjectsPage({
	theme,
	mode = "light",
}: {
	theme: Theme;
	mode?: ThemeMode;
}) {
	const { t } = useI18n();
	const projectStyle = {
		"--project-border": theme.borderLight,
		"--project-rule": theme.border,
		"--project-paper": theme.bgCard,
		"--project-ink": theme.text,
		"--project-muted-ink": theme.textSec,
		"--project-companion-bg": theme.accentLight,
		"--questbranch-logo": mode === "dark" ? "#55e9b0" : "#156146",
	} as CSSProperties;

	return (
		<div
			className="section-page-frame pb-16 sm:pb-24 md:pb-32"
			style={projectStyle}
		>
			<SectionTitle theme={theme}>{t("projects.title")}</SectionTitle>
			<div className="motion-safe:[animation:fade-up_350ms_ease-out_both]">
				<ContributionCalendar theme={theme} />
				<ProjectSection
					id="project-tools"
					title={t("projects.tools.title")}
					projects={PROJECT_TOOLS}
				/>
				<ProjectSection
					id="project-toys"
					title={t("projects.toys.title")}
					projects={PROJECT_TOYS}
				/>
			</div>
		</div>
	);
}
