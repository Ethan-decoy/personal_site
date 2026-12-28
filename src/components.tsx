import {
	type CSSProperties,
	type ReactNode,
	type Ref,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { useI18n } from "./i18n";
import { useThemeMode } from "./theme-mode";
import type { Section, Theme } from "./themes";
import "./navigation.css";

export function LoadingIndicator({
	label,
	theme,
	compact = false,
}: { label: string; theme: Theme; compact?: boolean }) {
	return (
		<output
			className={`loading-indicator${compact ? " loading-indicator-compact" : ""}`}
			style={{
				backgroundColor: compact ? theme.bg : undefined,
				borderColor: compact ? theme.border : undefined,
			}}
		>
			<svg
				aria-hidden="true"
				className="loading-indicator-icon"
				viewBox="0 0 32 32"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
				style={{ color: theme.accent }}
			>
				<circle cx="16" cy="16" r="11" opacity="0.16" />
				<path d="M16 5a11 11 0 0 1 11 11" strokeLinecap="round" />
			</svg>
			<span className="sr-only">{label}</span>
		</output>
	);
}

export function SectionTitle({
	children,
	theme,
}: { children: ReactNode; theme: Theme }) {
	return (
		<div className="mb-12 flex min-h-10 items-center gap-4">
			<h2
				className="text-2xl font-bold tracking-tight"
				style={{ color: theme.text }}
			>
				{children}
			</h2>
			<div
				className="flex-1 h-px"
				style={{ backgroundColor: theme.borderLight }}
			/>
		</div>
	);
}

const sections: readonly Section[] = [
	"home",
	"about",
	"projects",
	"notes",
	"contact",
];

export function NavBar({
	theme,
	active,
	inNote = false,
	onNavigate,
	onPrefetch,
	notesSearchRef,
}: {
	theme: Theme;
	active: Section;
	inNote?: boolean;
	onNavigate: (s: Section, fromMenu: boolean) => void;
	onPrefetch?: (s: Section) => void;
	notesSearchRef?: Ref<HTMLDivElement>;
}) {
	const { t } = useI18n();
	const [expanded, setExpanded] = useState(false);
	const linksId = useId();
	const menu = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		if (!expanded) return;
		const close = () => setExpanded(false);
		const closeOutside = (event: Event) => {
			if (event.target instanceof Node && !menu.current?.contains(event.target))
				close();
		};
		const dismiss = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.isComposing || event.defaultPrevented)
				return;
			close();
			trigger.current?.focus({ preventScroll: true });
		};
		const desktop = window.matchMedia("(min-width: 48rem)");
		desktop.addEventListener("change", close);
		document.addEventListener("pointerdown", closeOutside);
		document.addEventListener("focusin", closeOutside);
		document.addEventListener("keydown", dismiss);
		window.addEventListener("hashchange", close);
		return () => {
			desktop.removeEventListener("change", close);
			document.removeEventListener("pointerdown", closeOutside);
			document.removeEventListener("focusin", closeOutside);
			document.removeEventListener("keydown", dismiss);
			window.removeEventListener("hashchange", close);
		};
	}, [expanded]);

	const navigate = (section: Section) => {
		setExpanded(false);
		onNavigate(section, expanded);
	};

	return (
		<nav
			aria-label={t("nav.menu")}
			className="site-nav fixed top-0 left-0 right-0 z-40 motion-safe:transition-colors motion-safe:duration-300 motion-safe:ease-out"
			style={
				{
					backgroundColor: `${theme.bg}ee`,
					backdropFilter: "blur(12px)",
					"--nav-bg": theme.bg,
					"--nav-muted": theme.textSec,
					"--nav-wash": theme.accentLight,
					"--nav-border": theme.border,
				} as CSSProperties
			}
		>
			<div className="max-w-5xl mx-auto flex items-center justify-between px-4 md:px-8 py-4">
				<button
					type="button"
					className="text-base font-bold tracking-widest cursor-pointer select-none shrink-0 max-[23rem]:text-sm max-[23rem]:tracking-normal"
					aria-label={`Ethan C. · ${t("nav.home")}`}
					onClick={() => navigate("home")}
				>
					ETHAN C.
				</button>
				{active === "notes" && (
					<div className="notes-nav-search-slot" ref={notesSearchRef} />
				)}
				<div className="ml-2 mr-24 max-[23rem]:mr-20 shrink-0" ref={menu}>
					<button
						type="button"
						className="site-nav-trigger"
						ref={trigger}
						aria-controls={linksId}
						aria-expanded={expanded}
						aria-label={`${t("nav.menu")} · ${t(`nav.${active}`)}`}
						onClick={() => setExpanded(!expanded)}
					>
						{t(`nav.${active}`)}
						<svg
							aria-hidden="true"
							width="14"
							height="14"
							viewBox="0 0 16 16"
							fill="none"
						>
							<path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" />
						</svg>
					</button>
					<div id={linksId} className="site-nav-links">
						{sections.map((section) => {
							const toShelf = section === "notes" && inNote;
							const current = toShelf ? "true" : "page";
							return (
								<button
									key={section}
									type="button"
									aria-current={active === section ? current : undefined}
									onPointerEnter={() => onPrefetch?.(section)}
									onFocus={() => onPrefetch?.(section)}
									onTouchStart={() => onPrefetch?.(section)}
									onClick={() => navigate(section)}
								>
									{toShelf && expanded
										? t("nav.notesHome")
										: t(`nav.${section}`)}
								</button>
							);
						})}
					</div>
				</div>
			</div>
		</nav>
	);
}

function ToggleButton({
	onClick,
	icon,
	label,
	theme,
}: { onClick: () => void; icon: ReactNode; label: string; theme: Theme }) {
	return (
		<button
			type="button"
			className="site-toggle flex items-center justify-center w-8 h-8 rounded-full cursor-pointer motion-safe:transition-colors duration-200 ease-out"
			style={
				{
					color: theme.textSec,
					backgroundColor: `${theme.bg}ee`,
					backdropFilter: "blur(12px)",
					"--toggle-border": theme.border,
					"--toggle-accent": theme.accent,
					boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
				} as CSSProperties
			}
			onClick={onClick}
			aria-label={label}
		>
			{icon}
		</button>
	);
}

export function LangToggle({ theme }: { theme: Theme }) {
	const { locale, setLocale, t } = useI18n();
	return (
		<ToggleButton
			theme={theme}
			label={t("nav.switchLanguage")}
			onClick={() => setLocale(locale === "zh" ? "en" : "zh")}
			icon={
				<svg
					aria-hidden="true"
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<circle cx="12" cy="12" r="10" />
					<path d="M2 12h20" />
					<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
				</svg>
			}
		/>
	);
}

export function ThemeToggle({ theme }: { theme: Theme }) {
	const { mode, setMode } = useThemeMode();
	const { t } = useI18n();
	return (
		<ToggleButton
			theme={theme}
			label={t(mode === "light" ? "nav.toDark" : "nav.toLight")}
			onClick={() => setMode(mode === "light" ? "dark" : "light")}
			icon={
				mode === "light" ? (
					<svg
						aria-hidden="true"
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
					>
						<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
					</svg>
				) : (
					<svg
						aria-hidden="true"
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
					>
						<circle cx="12" cy="12" r="5" />
						<line x1="12" y1="1" x2="12" y2="3" />
						<line x1="12" y1="21" x2="12" y2="23" />
						<line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
						<line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
						<line x1="1" y1="12" x2="3" y2="12" />
						<line x1="21" y1="12" x2="23" y2="12" />
						<line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
						<line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
					</svg>
				)
			}
		/>
	);
}

export function Footer({
	theme,
	showFontNotice,
	onNavigate,
	onPrefetch,
}: {
	theme: Theme;
	showFontNotice: boolean;
	onNavigate: (s: Section) => void;
	onPrefetch?: (s: Section) => void;
}) {
	const { t } = useI18n();
	return (
		<footer
			className="max-w-5xl mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-8"
			style={{ borderTop: `1px solid ${theme.borderLight}` }}
		>
			<div className="flex justify-between items-center gap-6">
				<p className="text-xs tracking-wide" style={{ color: theme.textSec }}>
					&copy; 2026 Ethan C.
				</p>
				<button
					type="button"
					className="text-action text-xs motion-safe:transition-colors"
					style={{ color: theme.textSec }}
					onClick={() => onNavigate("contact")}
					onPointerEnter={() => onPrefetch?.("contact")}
					onFocus={() => onPrefetch?.("contact")}
				>
					{t("footer.contact")}
				</button>
			</div>
			{showFontNotice && (
				<p className="mt-3 text-sm" style={{ color: theme.textSec }}>
					<a
						className="text-action"
						href={`${import.meta.env.BASE_URL}assets/fonts/harmonyos-sans-sc/LICENSE.txt`}
						target="_blank"
						rel="noopener noreferrer"
					>
						{t("footer.fontNotice")}
					</a>
				</p>
			)}
		</footer>
	);
}
