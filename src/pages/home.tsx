import { useI18n } from "../i18n";
import type { Theme, ThemeMode } from "../themes";
import SmileyAvatar from "./smiley-avatar";
import "./home.css";

const HOME_COLOR_ROLES: Record<
	ThemeMode,
	{
		inkMuted: string;
		accentInk: string;
		markOpacity: number;
	}
> = {
	light: {
		inkMuted: "#42574E",
		accentInk: "#2F5A4E",
		markOpacity: 0.105,
	},
	dark: {
		inkMuted: "#94A79D",
		accentInk: "#7FB69F",
		markOpacity: 0.18,
	},
};

export default function HomePage({
	theme,
	mode = "light",
}: {
	theme: Theme;
	mode?: ThemeMode;
}) {
	const { t } = useI18n();
	const status = t("home.status");
	const homeColors = HOME_COLOR_ROLES[mode];
	return (
		<div className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-center overflow-hidden py-24 md:min-h-[calc(100svh-5rem)] md:py-20">
			<div className="page-frame relative z-10">
				<div className="home-hero-composition">
					<div className="home-hero-copy motion-safe:[animation:fade-in_280ms_ease-out_both]">
						<p
							className="text-[13px] font-semibold tracking-[0.13em]"
							style={{ color: homeColors.accentInk }}
						>
							{t("home.role")}
						</p>
						<h1
							className="home-hero-title mt-6 font-semibold leading-none tracking-[-0.045em]"
							style={{ color: theme.text }}
						>
							{t("home.name")}
						</h1>

						<div className="mt-12 grid max-w-lg gap-8 sm:grid-cols-2 sm:gap-12">
							<div>
								<p
									className="text-[11px] font-semibold tracking-[0.16em]"
									style={{ color: homeColors.inkMuted }}
								>
									{t("home.focusLabel")}
								</p>
								<p
									className="mt-2 text-[15px] font-medium leading-6"
									style={{ color: theme.text }}
								>
									{t("home.focus")}
								</p>
							</div>
							<div>
								<p
									className="text-[11px] font-semibold tracking-[0.16em]"
									style={{ color: homeColors.inkMuted }}
								>
									{t("home.nowLabel")}
								</p>
								<div
									className="mt-2 flex min-h-6 items-center gap-2.5 text-[15px] leading-6"
									style={{ color: theme.text }}
								>
									<span
										aria-hidden="true"
										className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center"
									>
										<span
											className="absolute inline-flex h-full w-full rounded-full motion-safe:animate-ping"
											style={{
												backgroundColor: theme.accent,
												opacity: mode === "dark" ? 0.5 : 0.65,
											}}
										/>
										<span
											className="relative inline-flex h-2 w-2 rounded-full"
											style={{ backgroundColor: theme.accent }}
										/>
									</span>
									{status && <p>{status}</p>}
								</div>
							</div>
						</div>
					</div>

					<div className="home-avatar-stage motion-safe:[animation:fade-in_360ms_ease-out_40ms_both]">
						<SmileyAvatar
							accent={theme.accent}
							opacity={homeColors.markOpacity}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}
