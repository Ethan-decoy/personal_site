declare module "virtual:notes-manifest" {
	interface SidebarGroup {
		title: string;
		directories: string[];
		groups?: SidebarGroup[];
		article?: string;
	}
	const manifest: Array<{
		file: string;
		title: string;
		date: string;
		order?: number;
		sidebarAfter?: string;
		sidebarGroups?: SidebarGroup[];
	}>;
	export const noteDraftPreviews: Readonly<
		Record<string, (typeof manifest)[number] | undefined>
	>;
	export const noteBodyLoaders: Readonly<
		Record<
			string,
			(() => Promise<import("./note-markdown").NoteBody>) | undefined
		>
	>;
	export default manifest;
}

declare module "virtual:notes-search-index" {
	function loadSearchIndex(): Promise<
		Array<{
			file: string;
			body: string;
		}>
	>;
	export default loadSearchIndex;
}
