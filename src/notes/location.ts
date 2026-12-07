export type NoteLocation = {
	file: string;
	anchor: string | null;
};

export function noteHref({ file, anchor }: NoteLocation): string {
	const path = file
		.replace(/^\.\//, "")
		.split("/")
		.map(encodeURIComponent)
		.join("/");
	const query = anchor ? `?anchor=${encodeURIComponent(anchor)}` : "";
	return `#notes/${path}${query}`;
}

export function readNoteLocation(route: string): NoteLocation | null {
	const [path, query] = route.split("?", 2);
	if (!path) return null;
	try {
		return {
			file: `./${decodeURIComponent(path)}`,
			anchor: new URLSearchParams(query).get("anchor"),
		};
	} catch {
		return null;
	}
}
