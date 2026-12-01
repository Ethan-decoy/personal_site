import type { ExtraProps } from "react-markdown";
import type rehypeRaw from "rehype-raw";

export type NoteDocument = Parameters<ReturnType<typeof rehypeRaw>>[0];

export interface NoteBody {
	content: string;
	documentTree: NoteDocument;
	codeHighlights: Readonly<Record<string, string>>;
}

type Element = NonNullable<ExtraProps["node"]>;
type Child = Element["children"][number];

export function noteTextContent(node: Child): string {
	if (node.type === "text") return node.value;
	if (node.type === "element") return node.children.map(noteTextContent).join("");
	return "";
}

export interface NoteSectionHeading {
	id: string;
	label: string;
	level: 2 | 3;
}

export function getNoteHeadings(tree: NoteDocument): NoteSectionHeading[] {
	const headings: NoteSectionHeading[] = [];
	for (const node of tree.children) {
		if (
			node.type !== "element" ||
			(node.tagName !== "h2" && node.tagName !== "h3")
		)
			continue;
		const id = node.properties.id;
		const label = noteTextContent(node).trim();
		if (typeof id === "string" && id && label) {
			headings.push({ id, label, level: node.tagName === "h2" ? 2 : 3 });
		}
	}
	return headings;
}

export function readMarkdownCodeBlock(pre?: Element) {
	const code = pre?.children.find(
		(child): child is Element =>
			child.type === "element" && child.tagName === "code",
	);
	const classes = code?.properties.className;
	const className = Array.isArray(classes) ? classes.join(" ") : classes;
	const language =
		typeof className === "string"
			? (/(?:^|\s)language-([^\s]+)/.exec(className)?.[1] ?? "")
			: "";
	const value = (code?.children ?? pre?.children ?? [])
		.map(noteTextContent)
		.join("")
		.replace(/\n$/, "");
	return { language, value };
}

export function codeHighlightKey(language: string, value: string): string {
	// The same source can be rendered from several excerpts, with different block indexes.
	return language.toLowerCase() + "\0" + value;
}
