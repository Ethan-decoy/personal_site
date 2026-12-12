import { lazy } from "react";
import { scheduleIdlePreload } from "./idle-preload";
import HomePage from "./pages/home";
import type { Section } from "./themes";

const loadAboutPage = () => import("./pages/about");
const loadProjectsPage = () => import("./pages/projects");
const loadNotesPage = () => import("./pages/notes");
const loadContactPage = () => import("./pages/contact");
const preloadAboutPage = () =>
	loadAboutPage().then((page) => {
		page.preloadPersonalImages();
	});

export const AboutPage = lazy(loadAboutPage);
export const ProjectsPage = lazy(loadProjectsPage);
export const NotesPage = lazy(loadNotesPage);
export const ContactPage = lazy(loadContactPage);
export { HomePage };

export function preloadSection(section: Section): Promise<void> {
	switch (section) {
		case "about":
			return preloadAboutPage();
		case "projects":
			return loadProjectsPage().then(() => undefined);
		case "notes":
			return loadNotesPage().then(() => undefined);
		case "contact":
			return loadContactPage().then(() => undefined);
		default:
			return Promise.resolve();
	}
}

export function scheduleCommonPagePreload() {
	return scheduleIdlePreload(() => {
		void Promise.allSettled([
			preloadAboutPage(),
			loadProjectsPage(),
			loadContactPage(),
		]);
	});
}
