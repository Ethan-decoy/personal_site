// 正式生活页：近来记录当下，相信承载价值，娱乐收纳正在玩的、看的与听的。
import {
	type CSSProperties,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { type DictKey, useI18n } from "../i18n";
import { prepareImage, scheduleImageWarmup } from "../image-resources";
import { getPreferredScrollBehavior } from "../scroll-behavior";
import type { Theme } from "../themes";
import { focusAdjacentTab } from "./about-tabs";
import GamePosterCarousel, { type GamePoster } from "./game-poster-carousel";

const SERVE_PEOPLE_RED = "#D52B1E";

const PERSONAL_IMAGE_PATHS = {
	recent: "assets/recent/cat-portrait.jpg",
	beliefs: "assets/mao-style-serve-the-people.png",
	listening:
		"assets/favorites/song-home-to-mama-justin-bieber-cody-simpson.jpg",
} as const;

type WatchingCollection = {
	year: string;
	series: {
		id: string;
		title: string;
		language: string;
		categoryKey: DictKey;
		sourceUrl?: string;
		posterSide: "left" | "right";
		altKey: DictKey;
		src: string;
		width: number;
		height: number;
	}[];
};

// 年份与年内记录均按观看先后倒序排列；新记录放在对应年份的开头。
const WATCHING_COLLECTIONS: WatchingCollection[] = [
	{
		year: "2026",
		series: [
			{
				id: "rick-and-morty",
				title: "Rick and Morty",
				language: "en",
				categoryKey: "about.favorites.series",
				posterSide: "left",
				altKey: "about.favorites.series.rickAndMorty",
				sourceUrl: "https://www.adultswim.com/rick-and-morty",
				src: "assets/favorites/series-rick-and-morty.webp",
				width: 1200,
				height: 675,
			},
			{
				id: "just-because",
				title: "Just Because!",
				language: "en",
				categoryKey: "about.favorites.anime",
				posterSide: "right",
				altKey: "about.favorites.series.justBecause",
				sourceUrl: "https://justbecause.jp/",
				src: "assets/favorites/series-just-because.webp",
				width: 1200,
				height: 630,
			},
			{
				id: "modern-family",
				title: "Modern Family",
				language: "en",
				categoryKey: "about.favorites.series",
				posterSide: "left",
				altKey: "about.favorites.series.modernFamily",
				src: "assets/favorites/series-modern-family.jpg",
				width: 1200,
				height: 1600,
			},
		],
	},
];

function resolvePersonalImage(path: string) {
	return `${import.meta.env.BASE_URL}${path}`;
}

function ServePeopleMark({
	color,
	className = "",
	opacity = 1,
	label,
}: {
	color: string;
	className?: string;
	opacity?: number;
	label?: string;
}) {
	const captionMask = resolvePersonalImage(PERSONAL_IMAGE_PATHS.beliefs);

	return (
		<span
			role={label ? "img" : undefined}
			aria-label={label}
			aria-hidden={label ? undefined : true}
			className={className}
			style={{
				backgroundColor: color,
				opacity,
				WebkitMaskImage: `url("${captionMask}")`,
				maskImage: `url("${captionMask}")`,
				WebkitMaskPosition: "center",
				maskPosition: "center",
				WebkitMaskRepeat: "no-repeat",
				maskRepeat: "no-repeat",
				WebkitMaskSize: "contain",
				maskSize: "contain",
			}}
		/>
	);
}

const personalSectionOrder = ["recent", "beliefs", "entertainment"] as const;
const entertainmentSectionOrder = ["playing", "watching", "listening"] as const;

export type PersonalSectionId = (typeof personalSectionOrder)[number];
export type EntertainmentSectionId = (typeof entertainmentSectionOrder)[number];
type LifePanelId =
	| Exclude<PersonalSectionId, "entertainment">
	| EntertainmentSectionId;
type BeliefsLayer = "overview" | "service";

function isEntertainmentPanel(
	panel: LifePanelId,
): panel is EntertainmentSectionId {
	return entertainmentSectionOrder.includes(panel as EntertainmentSectionId);
}

const GAME_POSTERS: GamePoster[] = [
	{
		accent: "#C4473D",
		altKey: "about.favorites.game.rainbowSixSiege",
		credit: "Ubisoft Montréal",
		sourceUrl:
			"https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/1lKKKfKHD5f84ViM2NHBOJ/b9c76f9a1e2356f1338d82122041282a/R6_KEYART_1920x1080.jpg",
		src: resolvePersonalImage(
			"assets/favorites/games/rainbow-six-siege-key-art.webp",
		),
		title: "Rainbow Six Siege",
	},
];

const PERSONAL_PANEL_IMAGES: Record<LifePanelId, string[]> = {
	recent: [resolvePersonalImage(PERSONAL_IMAGE_PATHS.recent)],
	beliefs: [resolvePersonalImage(PERSONAL_IMAGE_PATHS.beliefs)],
	playing: GAME_POSTERS.map((poster) => poster.src),
	watching:
		WATCHING_COLLECTIONS[0]?.series
			.slice(0, 1)
			.map((series) => resolvePersonalImage(series.src)) ?? [],
	listening: [resolvePersonalImage(PERSONAL_IMAGE_PATHS.listening)],
};

async function preparePersonalPanel(panel: LifePanelId) {
	const [first, ...remaining] = PERSONAL_PANEL_IMAGES[panel];
	for (const source of remaining) {
		void prepareImage(source, "low").catch(() => undefined);
	}
	// A failed preload must leave both tab activation and image retries available.
	if (first) await prepareImage(first, "high").catch(() => undefined);
}

let personalImageWarmupStarted = false;

export function preloadPersonalImages(): void {
	if (personalImageWarmupStarted) return;
	personalImageWarmupStarted = true;
	scheduleImageWarmup(Object.values(PERSONAL_PANEL_IMAGES).flat());
}

const PANEL_EXIT_MS = 110;

function useLifePanel(target: LifePanelId) {
	const [displayedPanel, setDisplayedPanel] = useState(target);
	const [readyPanel, setReadyPanel] = useState(target);

	useEffect(() => {
		let cancelled = false;
		void preparePersonalPanel(target).then(() => {
			if (!cancelled) setReadyPanel(target);
		});
		return () => {
			cancelled = true;
		};
	}, [target]);

	// Returning to the displayed tab cancels its fade immediately, even mid-exit.
	const fadingOut = target !== displayedPanel && readyPanel === target;
	useLayoutEffect(() => {
		if (!fadingOut) return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setDisplayedPanel(target);
			return;
		}
		const timer = window.setTimeout(
			() => setDisplayedPanel(target),
			PANEL_EXIT_MS,
		);
		return () => window.clearTimeout(timer);
	}, [fadingOut, target]);

	return { displayedPanel, fadingOut };
}

function WatchingCollections({
	theme,
	label,
}: {
	theme: Theme;
	label: string;
}) {
	const { t } = useI18n();

	return (
		<div className="space-y-20 sm:space-y-24">
			{WATCHING_COLLECTIONS.map((collection, collectionIndex) => (
				<section
					key={collection.year}
					aria-labelledby={`watching-year-${collection.year}`}
				>
					<h2
						id={`watching-year-${collection.year}`}
						className="mb-9 flex items-center gap-4 sm:mb-11"
					>
						<span
							className="font-mono text-[13px] tracking-[0.12em]"
							style={{ color: theme.text }}
						>
							{collection.year}
						</span>
						<span
							aria-hidden="true"
							className="h-px flex-1"
							style={{ backgroundColor: theme.border }}
						/>
						<span
							className="text-[10px] tracking-[0.16em] uppercase"
							style={{ color: theme.textSec }}
						>
							{label}
						</span>
					</h2>
					<ol>
						{collection.series.map((series, seriesIndex) => {
							const isFirst = collectionIndex === 0 && seriesIndex === 0;
							const isLast = seriesIndex === collection.series.length - 1;
							const posterOnRight = series.posterSide === "right";

							return (
								<li
									key={series.id}
									className="relative pb-16 pl-9 last:pb-0 sm:pb-20 sm:pl-14"
								>
									{!isLast && (
										<span
											aria-hidden="true"
											className="absolute -bottom-[12px] left-[5px] top-3 w-px"
											style={{ backgroundColor: theme.border }}
										/>
									)}
									<span
										aria-hidden="true"
										className="absolute left-0 top-[7px] h-[11px] w-[11px] rounded-full border"
										style={{
											borderColor: isFirst ? theme.accent : theme.textSec,
											backgroundColor: isFirst ? theme.accent : theme.bg,
											boxShadow: isFirst
												? `0 0 0 5px ${theme.accentLight}`
												: undefined,
										}}
									/>
									<p
										className="mb-5 text-[11px] font-medium leading-6 tracking-[0.16em] uppercase sm:mb-6"
										style={{ color: isFirst ? theme.accent : theme.textSec }}
									>
										{t(
											isFirst ? "about.watching.now" : "about.watching.earlier",
										)}
									</p>
									<figure
										aria-labelledby={`watching-${collection.year}-${series.id}`}
										data-source={series.sourceUrl}
										className={`grid gap-7 md:items-end md:gap-10 ${posterOnRight ? "md:grid-cols-[minmax(0,6fr)_minmax(0,7fr)]" : "md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"}`}
									>
										<div
											className={`flex min-h-[15rem] items-center justify-center p-4 sm:min-h-[20rem] sm:p-6 ${posterOnRight ? "md:order-2" : ""}`}
											style={{
												backgroundColor: theme.bgDeep,
												border: `1px solid ${theme.borderLight}`,
											}}
										>
											<img
												src={resolvePersonalImage(series.src)}
												alt={t(series.altKey)}
												className={`block h-auto w-full rounded-[2px] ${series.width > series.height ? "" : "max-w-[16rem]"}`}
												width={series.width}
												height={series.height}
												decoding="async"
												loading={isFirst ? "eager" : "lazy"}
												fetchPriority={isFirst ? "high" : "low"}
												draggable={false}
											/>
										</div>
										<figcaption
											className={`pb-2 md:pb-6 ${posterOnRight ? "md:order-1" : ""}`}
										>
											<p
												className="flex items-baseline gap-3 text-[10px] font-semibold tracking-[0.16em] sm:text-[11px]"
												style={{ color: theme.accent }}
											>
												{t(series.categoryKey)}
											</p>
											<h3
												id={`watching-${collection.year}-${series.id}`}
												lang={series.language}
												className="mt-4 max-w-2xl text-[clamp(2.5rem,6vw,5rem)] font-semibold leading-[1.02] tracking-[-0.06em]"
												style={{ color: theme.text }}
											>
												{series.title}
											</h3>
										</figcaption>
									</figure>
								</li>
							);
						})}
					</ol>
				</section>
			))}
		</div>
	);
}

type RecentLifeContent = {
	label: string;
	wish: {
		dateTime: string;
		dateLabel: string;
		text: string;
	};
	cat: {
		alt: string;
		dateTime: string;
		dateLabel: string;
		src: string;
		title: string;
	};
};

function RecentLifeNotes({
	theme,
	content,
}: {
	theme: Theme;
	content: RecentLifeContent;
}) {
	return (
		<ol
			aria-label={content.label}
			className="mx-auto grid w-full max-w-4xl gap-y-14 md:gap-y-20 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-start lg:gap-x-[clamp(3.5rem,7vw,6.5rem)] lg:gap-y-0"
		>
			<li className="flex min-h-[16rem] items-center sm:min-h-[19rem] lg:min-h-[30rem] lg:items-end lg:pb-[12%]">
				<article className="max-w-[28rem]">
					<time
						dateTime={content.wish.dateTime}
						className="font-mono text-[10px] font-medium tracking-[0.13em] sm:text-[11px]"
						style={{ color: theme.accent }}
					>
						{content.wish.dateLabel}
					</time>
					<p
						className="mt-6 text-[clamp(1.75rem,4.5vw,2.75rem)] font-medium leading-[1.42] tracking-[-0.035em]"
						style={{ color: theme.text }}
					>
						{content.wish.text}
					</p>
				</article>
			</li>

			<li className="w-full max-w-[31rem] sm:ml-auto lg:ml-0 lg:justify-self-end">
				<article>
					<figure>
						<div
							className="aspect-square w-full overflow-hidden rounded-[2px]"
							style={{
								backgroundColor: theme.bgDeep,
								border: `1px solid ${theme.borderLight}`,
							}}
						>
							<img
								src={`${import.meta.env.BASE_URL}${content.cat.src}`}
								alt={content.cat.alt}
								className="block h-full w-full object-cover"
								width={960}
								height={960}
								decoding="async"
								fetchPriority="high"
								draggable={false}
							/>
						</div>
						<figcaption className="mt-4 flex items-baseline justify-between gap-6">
							<p
								className="text-base font-medium tracking-[-0.01em] sm:text-lg"
								style={{ color: theme.text }}
							>
								{content.cat.title}
							</p>
							<time
								dateTime={content.cat.dateTime}
								className="shrink-0 font-mono text-[10px] font-medium tracking-[0.13em] sm:text-[11px]"
								style={{ color: theme.textSec }}
							>
								{content.cat.dateLabel}
							</time>
						</figcaption>
					</figure>
				</article>
			</li>
		</ol>
	);
}

function LifeTabs<T extends PersonalSectionId | EntertainmentSectionId>({
	theme,
	order,
	active,
	secondary = false,
	onActivate,
	onPrepare,
}: {
	theme: Theme;
	order: readonly T[];
	active: T;
	secondary?: boolean;
	onActivate: (id: T) => void;
	onPrepare: (id: T) => void;
}) {
	const { t } = useI18n();
	const prefix = secondary ? "life-entertainment" : "life";
	return (
		<div
			role="tablist"
			aria-label={t(
				secondary
					? "about.personal.entertainment.index"
					: "about.personal.index",
			)}
			data-index-treatment={secondary ? undefined : "wash"}
			className={
				secondary
					? "mx-auto grid w-full max-w-sm grid-cols-3 gap-2"
					: "grid w-full grid-cols-3 pb-8"
			}
		>
			{order.map((id) => {
				const selected = active === id;
				const anchor = id === "beliefs";
				const prepare = () => onPrepare(id);

				return (
					<button
						key={id}
						id={`${prefix}-tab-${id}`}
						type="button"
						role="tab"
						aria-selected={selected}
						aria-controls={`${prefix}-panel`}
						tabIndex={selected ? 0 : -1}
						onPointerEnter={prepare}
						onFocus={prepare}
						onTouchStart={prepare}
						onClick={() => onActivate(id)}
						onKeyDown={focusAdjacentTab}
						className={`flex min-w-0 cursor-pointer items-center justify-center rounded-full outline-none transition-[background-color,color] duration-[180ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none ${
							secondary
								? "min-h-9 px-3 text-[11px] tracking-[0.06em] sm:text-xs"
								: "min-h-10 w-[88%] max-w-[13rem] justify-self-center px-2 text-xs tracking-[0.045em] sm:w-[78%] sm:text-[13px]"
						} ${
							!secondary && (selected || anchor)
								? "font-semibold"
								: "font-medium"
						} ${
							selected
								? "bg-[var(--life-index-active)] text-[var(--life-index-accent)]"
								: "bg-transparent text-[var(--life-index-idle)] hover:bg-[var(--life-index-hover)] hover:text-[var(--life-index-accent)] focus-visible:bg-[var(--life-index-hover)] focus-visible:text-[var(--life-index-accent)]"
						}`}
						style={
							{
								"--life-index-active": secondary
									? theme.bgDeep
									: theme.accentLight,
								"--life-index-hover": secondary ? theme.bgCard : theme.bgDeep,
								"--life-index-accent": theme.accent,
								"--life-index-idle": anchor ? theme.text : theme.textSec,
								outlineColor: theme.accent,
							} as CSSProperties
						}
					>
						<span className="truncate">{t(`about.personal.tab.${id}`)}</span>
					</button>
				);
			})}
		</div>
	);
}

export default function PersonalLifePage({
	theme,
	activeSection,
	onActiveSectionChange,
	entertainmentSection,
	onEntertainmentSectionChange,
}: {
	theme: Theme;
	activeSection: PersonalSectionId;
	onActiveSectionChange: (section: PersonalSectionId) => void;
	entertainmentSection: EntertainmentSectionId;
	onEntertainmentSectionChange: (section: EntertainmentSectionId) => void;
}) {
	const { t } = useI18n();
	const principleGroups = [
		{
			title: t("about.personal.group.together"),
			items: [
				t("about.personal.principle.commonGoal"),
				t("about.personal.principle.excellence"),
			],
		},
		{
			title: t("about.personal.group.contribution"),
			items: [
				t("about.personal.principle.reliability"),
				t("about.personal.principle.responsibility"),
				t("about.personal.principle.legacy"),
			],
		},
		{
			title: t("about.personal.group.growth"),
			items: [
				t("about.personal.principle.support"),
				t("about.personal.principle.effort"),
				t("about.personal.principle.pause"),
			],
		},
	];
	const inspirationCaption = t("about.personal.inspiration.caption");
	const recentContent: RecentLifeContent = {
		label: t("about.personal.recent.label"),
		wish: {
			dateTime: "2026-08-16",
			dateLabel: "2026 · 08 · 16",
			text: t("about.personal.recent.wish"),
		},
		cat: {
			alt: t("about.personal.recent.cat.alt"),
			dateTime: "2026-08-07",
			dateLabel: "2026 · 08 · 07",
			src: PERSONAL_IMAGE_PATHS.recent,
			title: t("about.personal.recent.cat"),
		},
	};
	const musicTitle = t("about.favorites.music");
	const song = {
		label: t("about.favorites.song.homeToMama"),
		title: t("about.favorites.song.homeToMama.title"),
		credit: t("about.favorites.song.homeToMama.artist"),
		src: PERSONAL_IMAGE_PATHS.listening,
		width: 640,
		height: 640,
	};
	const targetPanel: LifePanelId =
		activeSection === "entertainment" ? entertainmentSection : activeSection;
	const { displayedPanel, fadingOut } = useLifePanel(targetPanel);
	const [beliefsLayer, setBeliefsLayer] = useState<BeliefsLayer>("overview");
	const panelRef = useRef<HTMLElement>(null);
	const displayedPrimarySection: PersonalSectionId = isEntertainmentPanel(
		displayedPanel,
	)
		? "entertainment"
		: displayedPanel;

	const activatePrimarySection = (section: PersonalSectionId) => {
		if (
			section === "beliefs" &&
			section === activeSection &&
			beliefsLayer === "service"
		) {
			setBeliefsLayer("overview");
			return;
		}
		if (section !== activeSection) onActiveSectionChange(section);
	};

	const showBeliefsLayer = (layer: BeliefsLayer) => {
		setBeliefsLayer(layer);
		window.requestAnimationFrame(() => {
			panelRef.current?.focus({ preventScroll: true });
			panelRef.current?.scrollIntoView({
				behavior: getPreferredScrollBehavior(),
				block: "start",
			});
		});
	};

	useEffect(() => {
		preloadPersonalImages();
	}, []);

	useEffect(() => {
		if (displayedPanel !== "beliefs") setBeliefsLayer("overview");
	}, [displayedPanel]);

	return (
		<div className="pb-20">
			<LifeTabs
				theme={theme}
				order={personalSectionOrder}
				active={activeSection}
				onActivate={activatePrimarySection}
				onPrepare={(section) =>
					preparePersonalPanel(
						section === "entertainment" ? entertainmentSection : section,
					)
				}
			/>

			<section
				ref={panelRef}
				id="life-panel"
				role="tabpanel"
				aria-labelledby={`life-tab-${displayedPrimarySection}`}
				aria-busy={targetPanel !== displayedPanel}
				aria-live="polite"
				data-active-section={displayedPanel}
				tabIndex={-1}
				className="mt-9 min-h-[31rem] scroll-mt-20 sm:mt-11"
			>
				{displayedPrimarySection === "entertainment" && (
					<LifeTabs
						secondary
						theme={theme}
						order={entertainmentSectionOrder}
						active={entertainmentSection}
						onActivate={onEntertainmentSectionChange}
						onPrepare={preparePersonalPanel}
					/>
				)}

				<div
					id={
						displayedPrimarySection === "entertainment"
							? "life-entertainment-panel"
							: undefined
					}
					role={
						displayedPrimarySection === "entertainment" ? "tabpanel" : undefined
					}
					aria-labelledby={
						displayedPrimarySection === "entertainment"
							? `life-entertainment-tab-${displayedPanel}`
							: undefined
					}
					className={`transition-opacity ease-out motion-reduce:transition-none ${
						displayedPrimarySection === "entertainment" ? "mt-8" : ""
					}`}
					style={{
						opacity: fadingOut ? 0 : 1,
						transitionDuration: fadingOut ? `${PANEL_EXIT_MS}ms` : "240ms",
					}}
				>
					{displayedPanel === "recent" && (
						<RecentLifeNotes theme={theme} content={recentContent} />
					)}

					{displayedPanel === "beliefs" && beliefsLayer === "overview" && (
						<div className="mx-auto max-w-3xl">
							<div>
								{principleGroups.map((group) => (
									<section
										key={group.title}
										className="grid gap-4 border-t py-6 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-8 sm:py-7"
										style={{ borderColor: theme.border }}
									>
										<h3
											className="text-[15px] font-medium leading-7 sm:text-base"
											style={{ color: theme.accent }}
										>
											{group.title}
										</h3>
										<div className="space-y-3">
											{group.items.map((item) => (
												<p
													key={item}
													className="text-[15px] leading-[1.8] sm:text-[17px]"
													style={{ color: theme.textSec }}
												>
													{item}
												</p>
											))}
										</div>
									</section>
								))}
							</div>

							<button
								type="button"
								aria-label={inspirationCaption}
								onClick={() => showBeliefsLayer("service")}
								className="mx-auto mt-12 block aspect-[1629/513] w-[clamp(10rem,26vw,13rem)] cursor-pointer rounded-sm opacity-90 outline-none transition-opacity duration-200 ease-out hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 active:opacity-80 motion-reduce:transition-none"
								style={{ outlineColor: SERVE_PEOPLE_RED }}
							>
								<ServePeopleMark
									color={SERVE_PEOPLE_RED}
									className="block h-full w-full"
								/>
							</button>
						</div>
					)}

					{displayedPanel === "beliefs" && beliefsLayer === "service" && (
						<div className="mx-auto max-w-3xl">
							<section
								lang="zh-CN"
								className="flex min-h-[31rem] flex-col px-4 py-8 sm:px-8 sm:py-10"
							>
								<h2 className="sr-only">{inspirationCaption}</h2>
								<div className="mx-auto flex w-full max-w-[38rem] flex-1 flex-col">
									<blockquote cite="https://dangjian.people.com.cn/n/2013/0313/c117092-20778945.html">
										<div
											className="space-y-1 text-[15px] font-normal leading-[1.7] tracking-[0.06em] sm:text-base sm:tracking-[0.08em]"
											style={{ color: theme.text }}
										>
											<p className="indent-[2em]">
												世界是你们的，也是我们的，但是归根结底是你们的。
											</p>
											<p className="indent-[2em]">
												你们青年人朝气蓬勃，正在兴旺时期，好像早晨八、九点钟的太阳。
											</p>
											<p className="indent-[2em]">希望寄托在你们身上。</p>
											<p className="indent-[2em]">
												世界是你们的。中国的前途是属于你们的。
											</p>
										</div>
									</blockquote>
									<button
										type="button"
										aria-label={t("about.personal.back")}
										onClick={() => showBeliefsLayer("overview")}
										className="mx-auto mt-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border outline-none transition-colors duration-150 ease-out hover:bg-[var(--belief-back-hover-bg)] hover:text-[var(--belief-back-hover-color)] focus-visible:outline-2 focus-visible:outline-offset-4 motion-reduce:transition-none"
										style={
											{
												"--belief-back-hover-bg": theme.bgDeep,
												"--belief-back-hover-color": theme.text,
												backgroundColor: theme.bgCard,
												borderColor: theme.border,
												color: theme.textSec,
												outlineColor: theme.accent,
											} as CSSProperties
										}
									>
										<svg
											aria-hidden="true"
											viewBox="0 0 24 24"
											fill="none"
											className="h-4 w-4"
										>
											<path
												d="M19 12H5m6-6-6 6 6 6"
												stroke="currentColor"
												strokeWidth="1.6"
												strokeLinecap="round"
												strokeLinejoin="round"
											/>
										</svg>
									</button>
								</div>
							</section>
						</div>
					)}

					{displayedPanel === "playing" && (
						<GamePosterCarousel
							posters={GAME_POSTERS}
							theme={theme}
							label={t("about.personal.tab.playing")}
						/>
					)}

					{displayedPanel === "watching" && (
						<WatchingCollections
							theme={theme}
							label={t("about.personal.tab.watching")}
						/>
					)}

					{displayedPanel === "listening" && (
						<figure className="grid min-h-[31rem] gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-end lg:gap-16">
							<figcaption className="order-2 pb-2 lg:order-1 lg:pb-10">
								<p
									className="text-[10px] font-semibold tracking-[0.16em] sm:text-[11px]"
									style={{ color: theme.accent }}
								>
									{musicTitle}
								</p>
								<h2
									className="mt-6 text-[clamp(3.4rem,10vw,7.4rem)] font-semibold leading-[0.9] tracking-[-0.065em]"
									style={{ color: theme.text }}
								>
									{song.title}
								</h2>
								{song.credit && (
									<p className="mt-3 text-sm" style={{ color: theme.textSec }}>
										{song.credit}
									</p>
								)}
							</figcaption>
							<div
								className="order-1 flex min-h-[24rem] items-center justify-center p-5 sm:p-8 lg:order-2 lg:min-h-[31rem]"
								style={{
									backgroundColor: theme.bgDeep,
									border: `1px solid ${theme.borderLight}`,
								}}
							>
								<img
									src={`${import.meta.env.BASE_URL}${song.src}`}
									alt={song.label}
									className="block h-auto w-full max-w-[26rem] rounded-[2px]"
									width={song.width}
									height={song.height}
									decoding="async"
									fetchPriority="high"
								/>
							</div>
						</figure>
					)}
				</div>
			</section>
		</div>
	);
}
