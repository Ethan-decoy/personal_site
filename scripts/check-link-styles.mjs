import { readFile, readdir } from "node:fs/promises";
import remarkParse from "remark-parse";
import { unified } from "unified";

// Check authored styles before Tailwind expands its defaults. Do not scan
// generated bundles, math commands or Markdown examples as executable styles.
const markdown = unified().use(remarkParse);
const failures = [];
const rules = [
	[/(?<![\w-])underline(?![\w-])/i, "文字下划线"],
	[/<u(?=[\s>])/, "下划线标签"],
	[/text-?decoration(?:-?line)?\s*:\s*var\(/i, "未限定的文字装饰变量"],
	[
		/\b(?:hover|focus(?:-visible)?|active|visited|aria-selected):border-b\b/,
		"交互状态底边",
	],
	[
		/\babsolute\b[^"'`\n]*\bbottom-(?:px|0)\s+h-(?:px|0\.5|\[[12]px\])/,
		"文字下方的定位短线",
	],
	[
		/\.markdown-tab\b(?!-)[^{}]*\{[^{}]*\bborder-(?:bottom|block-end)(?:-color)?\s*:/,
		"选中标签底边",
	],
];

function inspect(file, source, firstLine = 1) {
	for (const [pattern, reason] of rules) {
		const match = pattern.exec(source);
		if (!match) continue;
		const line =
			firstLine + source.slice(0, match.index).split("\n").length - 1;
		failures.push(`${file}:${line} ${reason} (${match[0]})`);
	}
}

function inspectMarkup(file, source, firstLine = 1) {
	// Only tags and embedded styles/scripts can apply formatting. A prose
	// mention of a CSS property should not prevent a note from being published.
	const tags = /<(style|script)\b[^>]*>[\s\S]*?<\/\1>|<[^>]+>/gi;
	for (const match of source.matchAll(tags)) {
		if (!rules.some(([pattern]) => pattern.test(match[0]))) continue;
		const offset = source.slice(0, match.index).split("\n").length - 1;
		inspect(file, match[0], firstLine + offset);
	}
}

function inspectMarkdown(file, node) {
	if (node.type === "html")
		inspectMarkup(file, node.value, node.position.start.line);
	for (const child of node.children ?? []) inspectMarkdown(file, child);
}

async function checkFile(file) {
	const source = await readFile(file, "utf8");
	if (!rules.some(([pattern]) => pattern.test(source))) return;
	if (file.endsWith(".md")) {
		inspectMarkdown(file, markdown.parse(source));
	} else if (/\.(?:html|svg)$/.test(file)) {
		inspectMarkup(file, source);
	} else {
		inspect(file, source);
	}
}

async function checkDirectory(directory) {
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const file = `${directory}/${entry.name}`;
		if (entry.isDirectory()) {
			if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
			if (file.startsWith("src/notes/") && entry.name.startsWith("_")) continue;
			// MathJax implements TeX commands, including mathematical line notation.
			if (entry.name === "MathJax") continue;
			await checkDirectory(file);
		} else if (
			entry.isFile() &&
			/\.(?:[cm]?[jt]sx?|css|html|svg|md)$/i.test(file)
		) {
			await checkFile(file);
		}
	}
}

await checkFile("index.html");
await checkDirectory("src");
await checkDirectory("public");
if (failures.length) {
	throw new Error(
		`请按 docs/DESIGN.md 的「文字与链接」调整样式\n${failures.join("\n")}`,
	);
}
console.log("PASS site and note styles avoid text underlines");
