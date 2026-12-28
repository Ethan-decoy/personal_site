import {
	Component,
	type ReactNode,
	Suspense,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	Footer,
	LangToggle,
	LoadingIndicator,
	NavBar,
	SectionTitle,
	ThemeToggle,
} from "./components";
import { I18nProvider, useI18n } from "./i18n";
import { type NoteLocation, noteHref, readNoteLocation } from "./notes/location";
import {
	AboutPage,
	ContactPage,
	HomePage,
	NotesPage,
	ProjectsPage,
	preloadSection,
	scheduleCommonPagePreload,
} from "./page-modules";
import type {
	EntertainmentSectionId,
	PersonalSectionId,
	WorkSectionId,
} from "./pages/about";
import { ThemeModeProvider, useThemeMode } from "./theme-mode";
import { type Section, type ThemeKey, getAboutTheme, getTheme } from "./themes";

type AboutView = "personal" | "work";
type Route =
	| { section: "about"; view: AboutView }
	| { section: "notes"; note: NoteLocation | null }
	| { section: Exclude<Section, "about" | "notes"> };

function isAboutView(value: string | undefined): value is AboutView {
	return value === "work" || value === "personal";
}

function readRoute(): Route {
	const [section, ...rest] = window.location.hash.slice(1).split("/");
	if (section === "about") {
		const view = rest[0];
		return { section, view: isAboutView(view) ? view : "work" };
	}
	if (section === "notes") {
		return { section, note: readNoteLocation(rest.join("/")) };
	}
	return {
		section: section === "projects" || section === "contact" ? section : "home",
	};
}

function routeHref(route: Route): string {
	if (route.section === "about") return `#about/${route.view}`;
	if (route.section === "notes" && route.note) return noteHref(route.note);
	return `#${route.section}`;
}

class PageErrorBoundary extends Component<
	{ children: ReactNode; fallback: ReactNode },
	{ failed: boolean }
> {
	state = { failed: false };

	static getDerivedStateFromError() {
		return { failed: true };
	}

	render() {
		return this.state.failed ? this.props.fallback : this.props.children;
	}
}

const sectionMap = {
	home: HomePage,
	projects: ProjectsPage,
	contact: ContactPage,
};

const sectionTheme: Record<Section, ThemeKey> = {
	home: "sage",
	about: "sage",
	projects: "github",
	notes: "ocean",
	contact: "contact",
};

function AppInner() {
	const { t } = useI18n();
	const { mode } = useThemeMode();
	const [route, setRoute] = useState(readRoute);
	const [readingFile, setReadingFile] = useState<string | null>(null);
	const active = route.section;
	const inNote = route.section === "notes" && route.note !== null;
	const [notesSearchMount, setNotesSearchMount] = useState<HTMLDivElement | null>(
		null,
	);
	const [aboutView, setAboutView] = useState<AboutView>(
		route.section === "about" ? route.view : "work",
	);
	const [workSection, setWorkSection] = useState<WorkSectionId>("experience");
	const [personalSection, setPersonalSection] =
		useState<PersonalSectionId>("beliefs");
	const [entertainmentSection, setEntertainmentSection] =
		useState<EntertainmentSectionId>("playing");
	const navigationRequestRef = useRef(0);
	const contentRef = useRef<HTMLElement>(null);
	const focusTarget = useRef<Route | null>(null);
	const theme =
		active === "about"
			? getAboutTheme(aboutView, mode)
			: getTheme(sectionTheme[active], mode);

	useEffect(() => scheduleCommonPagePreload(), []);

	useLayoutEffect(() => {
		if (focusTarget.current === route) {
			contentRef.current?.focus({ preventScroll: true });
		}
		focusTarget.current = null;
	}, [route]);

	const showRoute = useCallback((next: Route) => {
		setRoute(next);
		if (next.section === "about") setAboutView(next.view);
	}, []);

	useEffect(() => {
		const onHashChange = () => {
			navigationRequestRef.current++;
			showRoute(readRoute());
			window.scrollTo({ top: 0, behavior: "instant" });
		};
		window.addEventListener("hashchange", onHashChange);
		return () => window.removeEventListener("hashchange", onHashChange);
	}, [showRoute]);

	const replaceRoute = useCallback(
		(next: Route) => {
			window.history.replaceState(null, "", routeHref(next));
			showRoute(next);
		},
		[showRoute],
	);

	const prefetch = useCallback((section: Section) => {
		void preloadSection(section).catch(() => undefined);
	}, []);

	const navigate = useCallback(
		(section: Section, sub?: AboutView, focusContent = false) => {
			const requestId = ++navigationRequestRef.current;
			const next: Route =
				section === "about"
					? { section, view: sub ?? aboutView }
					: section === "notes"
						? { section, note: null }
						: { section };
			const commitNavigation = () => {
				if (requestId !== navigationRequestRef.current) return;
				if (focusContent) focusTarget.current = next;
				replaceRoute(next);
				window.scrollTo({ top: 0, behavior: "instant" });
			};

			if (section === "home" || section === "notes") {
				commitNavigation();
				return;
			}

			void preloadSection(section).then(commitNavigation, commitNavigation);
		},
		[aboutView, replaceRoute],
	);

	const navigateToNote = useCallback(
		(note: NoteLocation | null) => {
			navigationRequestRef.current++;
			replaceRoute({ section: "notes", note });
		},
		[replaceRoute],
	);

	let pageContent: ReactNode;
	if (route.section === "about") {
		pageContent = (
			<AboutPage
				theme={theme}
				onNavigate={navigate}
				aboutView={aboutView}
				workSection={workSection}
				onWorkSectionChange={setWorkSection}
				personalSection={personalSection}
				onPersonalSectionChange={setPersonalSection}
				entertainmentSection={entertainmentSection}
				onEntertainmentSectionChange={setEntertainmentSection}
			/>
		);
	} else if (route.section === "notes") {
		pageContent = (
			<NotesPage
				theme={theme}
				mode={mode}
				location={route.note}
				searchMount={notesSearchMount}
				onReadingFileChange={setReadingFile}
				onLocationChange={navigateToNote}
			/>
		);
	} else {
		const Page = sectionMap[route.section];
		pageContent = <Page theme={theme} mode={mode} />;
	}

	return (
		<div
			className="min-h-screen flex flex-col motion-safe:transition-colors motion-safe:duration-300 motion-safe:ease-out"
			style={{ backgroundColor: theme.bg, color: theme.text }}
		>
			<NavBar
				theme={theme}
				active={active}
				inNote={inNote}
				onNavigate={(section, fromMenu) => {
					const reselectNotes = active === "notes" && section === "notes";
					if (reselectNotes && !inNote) {
						navigationRequestRef.current++;
						if (fromMenu) contentRef.current?.focus({ preventScroll: true });
						return;
					}
					navigate(section, undefined, fromMenu || reselectNotes);
				}}
				onPrefetch={prefetch}
				notesSearchRef={setNotesSearchMount}
			/>
			<div className="fixed top-[18px] right-5 z-50 flex items-center gap-2">
				<ThemeToggle theme={theme} />
				<LangToggle theme={theme} />
			</div>
			<main
				ref={contentRef}
				tabIndex={-1}
				aria-label={t(`nav.${active}`)}
				className="flex-1"
			>
				<PageErrorBoundary
					key={active}
					fallback={
						<div className="section-page-frame pb-16">
							<SectionTitle theme={theme}>{t(`nav.${active}`)}</SectionTitle>
							<p role="alert" className="mb-3 text-sm">
								{t("page.loadFailed")}
							</p>
							<button
								type="button"
								className="rounded-lg border px-3 py-2 text-sm"
								style={{ color: theme.accent, borderColor: theme.border }}
								onClick={() => window.location.reload()}
							>
								{t("page.reload")}
							</button>
						</div>
					}
				>
					<Suspense
						fallback={
							active === "notes" ? (
								<div className="section-page-frame notes-loading-page pb-16 sm:pb-24 md:pb-32">
									<SectionTitle theme={theme}>{t("nav.notes")}</SectionTitle>
									<LoadingIndicator theme={theme} label={t("notes.loading")} />
								</div>
							) : (
								<div aria-busy="true" className="min-h-[calc(100svh-4.75rem)]">
									<span className="sr-only">{t("page.loading")}</span>
								</div>
							)
						}
					>
						{pageContent}
					</Suspense>
				</PageErrorBoundary>
			</main>
			<Footer
				theme={theme}
				showFontNotice={
					active === "notes" && readingFile === "./essays/_index.md"
				}
				onNavigate={navigate}
				onPrefetch={prefetch}
			/>
		</div>
	);
}

export default function App() {
	return (
		<I18nProvider>
			<ThemeModeProvider>
				<AppInner />
			</ThemeModeProvider>
		</I18nProvider>
	);
}
