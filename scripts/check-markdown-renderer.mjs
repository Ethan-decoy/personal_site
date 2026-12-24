import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const vite = await createServer({
	base: "/reader-test/",
	server: { middlewareMode: true },
	appType: "custom",
	logLevel: "silent",
});

try {
	const { MarkdownPreview, markdownThemeVariables } = await vite.ssrLoadModule(
		"/src/notes-renderer.tsx",
	);
	const { prepareNoteBody, prepareNoteDocument } = await vite.ssrLoadModule(
		"/scripts/notes-highlighting.ts",
	);
	const { readNoteLocation } = await vite.ssrLoadModule("/src/notes/location.ts");
	const { getFigureExcerpt } = await vite.ssrLoadModule("/src/note-excerpt.ts");
	const title = "Markdown renderer fixture";
	const cjkStrongMarkdown =
		"**在这里的 `int` 对象初始化中，新对象取得源对象当时的值，随后彼此独立；赋值只改变已经存在的对象。**这种数值初始化不会在两个对象之间建立自动同步关系。";
	const cjkStrongHtml =
		'<strong>在这里的 <code class="markdown-inline-code">int</code> 对象初始化中，新对象取得源对象当时的值，随后彼此独立；赋值只改变已经存在的对象。</strong>这种数值初始化不会在两个对象之间建立自动同步关系。';
	const fixtureTheme = { name: "fixture", accent: "#1B3A5C" };
	const renderMarkdown = (body, options = {}) =>
		renderToStaticMarkup(
			React.createElement(MarkdownPreview, {
				...(typeof body === "string"
					? { documentTree: prepareNoteDocument(body) }
					: body),
				theme: fixtureTheme,
				isDark: false,
				...options,
			}),
		);
	const noteLink = renderMarkdown("[阅读章节](chapter.md#说明)", {
		resolveNoteHref: () => ({
			file: "./目录/新 笔记.md",
			anchor: "小节 #1",
		}),
		onNoteOpen: () => undefined,
	});
	const noteHash = /href="#notes\/([^"]+)"/.exec(noteLink)?.[1];
	const noteLocation = noteHash ? readNoteLocation(noteHash) : null;
	const preparedFixture = await prepareNoteBody(
		[
			`# ${title}`,
			"",
			"Paragraph with `inline code`.",
			"",
			"```js",
			"// Comments must remain readable and visually distinct.",
			"const answer = 42;",
			"const markup = '<script></script>';",
			"```",
			"",
			"```",
			"plain text",
			"```",
			"",
			"| Item | Value |",
			"| --- | --- |",
			"| answer | 42 |",
			"",
			"$$",
			"x^2 + y^2",
			"$$",
			"",
			"```plot",
			"sin(x)",
			"```",
			"",
			cjkStrongMarkdown,
		].join("\n"),
	);
	const html = renderMarkdown(preparedFixture);
	const darkHtml = renderMarkdown(preparedFixture, { isDark: true });
	const firstHighlightedCode = (rendered) =>
		/<code[^>]+data-code-theme="(?:light|dark)"[^>]*>([\s\S]*?)<\/code>/.exec(
			rendered,
		)?.[1];
	const commentStyle =
		/<span style="([^"]+)">\/\/ Comments must remain readable/.exec(
			html,
		)?.[1] ?? "";
	// Simulate the UI being imported under different URLs after a dev hot update.
	const { CodeReferenceProvider } = await vite.ssrLoadModule(
		"/src/code-reference.tsx?context-fixture",
	);
	const preparedReference = await prepareNoteBody(
		"```cpp\nint value = 1;\n```\n\n```\nplain text\n```",
	);
	const pinnedCodeHtml = renderToStaticMarkup(
		React.createElement(
			CodeReferenceProvider,
			{
				theme: { name: "fixture", accent: "#1B3A5C" },
				isDark: false,
				note: { file: "./fixture.md", title: "Code reference fixture" },
				onOpenSource: () => undefined,
			},
			React.createElement(MarkdownPreview, {
				...preparedReference,
				theme: { name: "fixture", accent: "#1B3A5C" },
				isDark: false,
			}),
		),
	);
	const renderIllustration = (hint = "") =>
		renderMarkdown(
			[
				'<figure class="markdown-illustration">',
				'<div class="markdown-illustration-scroll" tabindex="0" role="region" aria-label="Diagram states">',
				'<img src="/assets/notes/diagram.svg" alt="Diagram states" width="760" height="470" />',
				"</div>",
				hint,
				"<figcaption>Diagram states and their conditions.</figcaption>",
				"</figure>",
			].join("\n"),
		);
	const illustrationHtml = renderIllustration();
	const customHintHtml = renderIllustration(
		'<p class="markdown-illustration-hint">Scroll to see both states.</p>',
	);
	const externalImageHtml = renderMarkdown(
		"![External diagram](https://example.com/diagram.svg)",
	);
	const attachmentHtml = renderMarkdown(
		[
			"[Handout](/assets/notes/handout.pdf?v=2#page=5)",
			'<a href="/assets/notes/data.csv" download>Data</a>',
			"[Source](https://example.com/assets/notes/handout.pdf)",
		].join("\n\n"),
		{
			resolveNoteHref: () => {
				throw new Error("Attachments must bypass note navigation");
			},
		},
	);
	const calloutHtml = [
		["NOTE", "说明"],
		["TIP", "提示"],
		["PRACTICE", "工程实践"],
		["IMPORTANT", "核心"],
		["WARNING", "易错"],
		["CAUTION", "注意"],
	].map(([type, label]) => ({
		type,
		label,
		html: renderMarkdown(`> [!${type}]\n> ${type} 的首行正文。`),
	}));
	const richCalloutHtml = renderMarkdown(
		await prepareNoteBody(
			[
				"> [!IMPORTANT] 记住 **表达式类别** 与 `std::move`",
				"> 首行正文包含 **粗体** 和 `value`。",
				">",
				"> 第二段包含 [标准参考](https://example.com/reference) 与 $x^2$。",
				">",
				"> - 保留列表第一项",
				">   - 保留嵌套列表",
				">",
				"> ```cpp",
				"> auto moved = std::move(value);",
				"> ```",
				">",
				"> $$",
				"> x^2 + y^2",
				"> $$",
				">",
				"> > 普通嵌套引用。",
			].join("\n"),
		),
	);
	const ordinaryQuoteHtml = renderMarkdown(
		[
			"> 普通引用保留 **强调**。",
			"",
			"> [!UNKNOWN] 未知标记",
			"> 未知类型的正文。",
			"",
			"> 前文不是提示标记。",
			"> [!TIP] 出现在后面的标记。",
			"",
			"> `[!WARNING]` 行内代码中的标记。",
			"",
			"> ```",
			"> [!CAUTION]",
			"> 代码中的标记。",
			"> ```",
		].join("\n"),
	);

	const excerptSource = [
		"# Excerpt fixture",
		"",
		"Opening explanation.",
		"",
		"## Repeated `value`",
		"",
		"FIRST_SECTION_BODY",
		"",
		"Repeated *value*",
		"---",
		"",
		"SECOND_SECTION_BODY",
		"",
		"```cpp",
		"// ## Following is code, not a heading.",
		"int first_line = 1;",
		"int final_line = 2;",
		"```",
		"",
		"| Item | Value |",
		"| --- | --- |",
		"| last_row | 42 |",
		"",
		"$$",
		"x^2 + y^2",
		"$$",
		"",
		"> [!NOTE]",
		"> COMPLETE_CALLOUT_BODY",
		"",
		'### Nested detail<span id="sec-detail"></span>',
		"",
		'Before <span id="term">TERM_DEFINITION</span> after.',
		"",
		'<a href="#term" aria-describedby="term" aria-labelledby="term">Local reference</a>',
		"",
		"[Nested reference](#nested-detail)",
		"",
		"[Outside reference](#following)",
		"",
		"#### Detail example",
		"",
		"DETAIL_EXAMPLE_BODY",
		"",
		"### Peer detail",
		"",
		"PEER_DETAIL_BODY",
		"",
		"## Following",
		"",
		"EXCLUDED_NEXT_SECTION",
	].join("\n");
	const renderExcerpt = (body, anchor, idPrefix = ":preview:") =>
		renderMarkdown(body, { excerpt: { anchor, idPrefix } });
	const figureSource = prepareNoteDocument(
		[
			'## Section<span id="fig-heading"></span>',
			"",
			'<p id="fig-text">BEFORE_FIGURE</p>',
			"",
			'<figure class="markdown-illustration" id="示意图">',
			'<div class="markdown-illustration-scroll" data-compact="square" role="region" tabindex="0" aria-label="Broadcasting">',
			'<img src="/assets/notes/diagram.svg" alt="Two vectors" width="800" height="300">',
			"</div>",
			"<figcaption>FIGURE_CAPTION</figcaption>",
			"</figure>",
			"",
			"AFTER_FIGURE",
		].join("\n"),
	);
	const figureTree = getFigureExcerpt(figureSource, encodeURIComponent("示意图"));
	const figurePreview = renderExcerpt({ documentTree: figureTree }, "示意图");
	const preparedExcerpt = await prepareNoteBody(excerptSource);
	const anchoredExcerpt = renderExcerpt(preparedExcerpt, "repeated-value-1");
	const detailExcerpt = renderExcerpt(preparedExcerpt, "nested-detail");
	const linkedSection = readNoteLocation("chapter.md?anchor=sec-detail");
	const linkedExcerpt = renderExcerpt(preparedExcerpt, linkedSection?.anchor);
	const termExcerpt = renderExcerpt(preparedExcerpt, "term");
	const fullExcerptSource = renderMarkdown(preparedExcerpt);
	const introductorySource = [
		"# Introduction",
		"",
		"USEFUL_OPENING",
		"",
		"## First section",
		"",
		"```",
		"## heading-like code",
		"WHOLE_CODE_BLOCK_END",
		"```",
		"",
		"| Item | Value |",
		"| --- | --- |",
		"| INTRO_TABLE_END | 42 |",
		"",
		"$$",
		"x^2",
		"$$",
		"",
		"> [!TIP]",
		"> INTRO_CALLOUT",
		"",
		"LAST_INCLUDED_PARAGRAPH",
		"",
		"EXCLUDED_SEVENTH_BLOCK",
	].join("\n");
	const introductoryExcerpt = renderExcerpt(introductorySource, null);
	const missingExcerpt = renderExcerpt(introductorySource, "missing-section");
	const encodedExcerpt = renderExcerpt(
		"# Document\n\n## 结构体\n\nENCODED_ANCHOR_BODY\n\n## Next\n\nEXCLUDED",
		encodeURIComponent("结构体"),
	);
	const footnoteExcerpt = renderExcerpt(
		"# Short note\n\nDefinition[^term].\n\n[^term]: Footnote definition.",
		null,
	);
	const exerciseSource = [
		"# Exercise fixture",
		"",
		"## Practice",
		"",
		"1. First question.",
		"",
		"   > [!ANSWER]",
		"   > **A reason** and $x^2$.",
		"   >",
		"   > - An item in the answer",
		"   >",
		"   > ```python",
		"   > result = True",
		"   > ```",
		"",
		"2. Second question.",
		"",
		"   > [!ANSWER] Second answer text.",
	].join("\n");
	const exerciseRenders = [
		renderMarkdown(exerciseSource),
		renderExcerpt(exerciseSource, "practice"),
	];
	const tabDefault = ' data-note-tabs-default="二分查找"';
	const tabSource = [
		"## Search example",
		"",
		`<div data-note-tabs="查找方式"${tabDefault}>`,
		"",
		'<div data-note-tab="线性扫描">',
		"",
		"```python",
		"items.index(target)",
		"```",
		"",
		"</div>",
		"",
		'<div data-note-tab="二分查找">',
		"",
		"```python",
		"from bisect import bisect_left",
		"```",
		"",
		"</div>",
		"",
		"</div>",
	].join("\n");
	const tabRenders = [
		{ html: renderMarkdown(tabSource), selected: 1 },
		{ html: renderExcerpt(tabSource, "search-example"), selected: 1 },
		{ html: renderMarkdown(tabSource.replace(tabDefault, "")), selected: 0 },
	];
	const partLabels = ["1 数据基础", "02 · 数据应用", "附录"];
	const partHtml = renderMarkdown([
		'<div data-note-tabs="章目" data-book-part-picker="章目">',
		...partLabels.map((label) => `<div data-note-tab="${label}">正文</div>`),
		"</div>",
	].join("\n"));
	const partTabs = [...partHtml.matchAll(/<button\b[^>]*role="tab"[^>]*>(.*?)<\/button>/g)];

	const checks = [
		{
			name: "book tabs and compact selects preserve authored part numbers and titles",
			pass: partTabs.length === partLabels.length && partLabels.every((label, index) =>
				partTabs[index][1].replace(/<[^>]+>/g, "") === label &&
				partTabs[index][0].includes(`aria-label="${label}"`) &&
				partHtml.includes(`>${label}</option>`),
			),
		},
		{
			name: "rendered note links round-trip the public URL with a Unicode path and fragment",
			pass:
				noteLocation?.file === "./目录/新 笔记.md" &&
				noteLocation?.anchor === "小节 #1",
		},
		{
			name: "note tabs use author-defined labels and defaults in both notes and excerpts",
			pass: tabRenders.every(({ html, selected }) => {
				const panels = [
					...html.matchAll(/<div\b([^>]*\brole="tabpanel"[^>]*)>/g),
				];
				const tabs = [
					...html.matchAll(
						/<button\b([^>]*\brole="tab"[^>]*)>([^<]+)<\/button>/g,
					),
				];
				return (
					html.includes('role="tablist" aria-label="查找方式"') &&
					tabs.length === 2 &&
					panels.length === 2 &&
					tabs[0][2] === "线性扫描" &&
					tabs[1][2] === "二分查找" &&
					(html.match(/<pre\b/g) ?? []).length === 2 &&
					tabs.every(([, attributes, label], index) => {
						const id = /\bid="([^"]+)"/.exec(attributes)?.[1];
						const panelId = /aria-controls="([^"]+)"/.exec(attributes)?.[1];
						const active = index === selected;
						return (
							id &&
							panelId &&
							attributes.includes(`aria-selected="${active}"`) &&
							panels[index][1].includes('hidden=""') === !active &&
							panels[index][1].includes(`data-note-tab-panel="${label}"`) &&
							panels[index][1].includes(`id="${panelId}"`) &&
							panels[index][1].includes(`aria-labelledby="${id}"`)
						);
					})
				);
			}),
		},
		{
			name: "notes and excerpts render answers immediately after their own question, closed and independent",
			pass: exerciseRenders.every((rendered) => {
				const answers = [
					...rendered.matchAll(
						/<li>\s*<p>(First|Second) question\.<\/p>\s*<details([^>]*)>\s*<summary>参考解答<\/summary>\s*<div class="markdown-answer-body">([\s\S]*?)<\/details>\s*<\/li>/g,
					),
				];
				return (
					answers.length === 2 &&
					answers.every(
						([, , attributes]) => attributes === ' class="markdown-answer"',
					) &&
					answers[1][3].includes("<p>Second answer text.</p>") &&
					!rendered.includes("[!ANSWER]")
				);
			}),
		},
		{
			name: "answer bodies preserve Markdown formatting, lists, math, and fenced code",
			pass: exerciseRenders.every(
				(rendered) =>
					rendered.includes("<strong>A reason</strong>") &&
					rendered.includes("<li>An item in the answer</li>") &&
					rendered.includes('class="katex"') &&
					rendered.includes("markdown-code-block") &&
					rendered.includes("markdown-code-copy"),
			),
		},
		{
			name: "code pin controls share note context across independently loaded UI modules",
			pass:
				(pinnedCodeHtml.match(/aria-label="固定代码"/g) ?? []).length === 2 &&
				pinnedCodeHtml.includes('data-code-theme="light"') &&
				!html.includes('aria-label="固定代码"'),
		},
		{
			name: "figures have one scroll hint and preserve custom instructions",
			pass:
				(illustrationHtml.match(/class="markdown-illustration-hint"/g) ?? []).length === 1 &&
				(customHintHtml.match(/class="markdown-illustration-hint"/g) ?? []).length === 1 &&
				customHintHtml.includes("Scroll to see both states."),
		},
		{
			name: "textbook figures preserve the keyboard scroll region, dimensions, alternative text and caption",
			pass:
				illustrationHtml.includes('<figure class="markdown-illustration">') &&
				illustrationHtml.includes('class="markdown-illustration-scroll"') &&
				illustrationHtml.includes('tabindex="0"') &&
				illustrationHtml.includes('role="region"') &&
				illustrationHtml.includes('width="760" height="470"') &&
				illustrationHtml.includes('alt="Diagram states"') &&
				illustrationHtml.includes(
					"<figcaption>Diagram states and their conditions.</figcaption>",
				),
		},
		{
			name: "note images follow the site base path and load lazily without rewriting external URLs",
			pass:
				illustrationHtml.includes(
					`src="${vite.config.base}assets/notes/diagram.svg"`,
				) &&
				illustrationHtml.includes('loading="lazy"') &&
				illustrationHtml.includes('decoding="async"') &&
				externalImageHtml.includes('src="https://example.com/diagram.svg"'),
		},
		{
			name: "attachment links use the deployment base and preserve queries, fragments and external links",
			pass:
				attachmentHtml.includes(
					'href="/reader-test/assets/notes/handout.pdf?v=2#page=5"',
				) &&
				attachmentHtml.includes('href="/reader-test/assets/notes/data.csv"') &&
				attachmentHtml.includes(
					'href="https://example.com/assets/notes/handout.pdf"',
				),
		},
		{
			name: "figure references isolate the diagram and caption and leave the original anchor intact",
			pass:
				figureTree.children.length === 1 &&
				figurePreview.includes('id=":preview:示意图"') &&
				figurePreview.includes('data-compact="square"') &&
				figurePreview.includes('alt="Two vectors"') &&
				figurePreview.includes(`src="${vite.config.base}assets/notes/diagram.svg"`) &&
				figurePreview.includes("<figcaption>FIGURE_CAPTION</figcaption>") &&
				!figurePreview.includes("BEFORE_FIGURE") &&
				!figurePreview.includes("AFTER_FIGURE") &&
				renderMarkdown({ documentTree: figureSource }).includes('id="示意图"') &&
				!getFigureExcerpt(figureSource, "fig-text") &&
				!getFigureExcerpt(figureSource, "fig-heading") &&
				!getFigureExcerpt(figureSource, null),
		},
		{
			name: "anchored excerpts preserve full-document duplicate slugs for inline and setext headings",
			pass:
				anchoredExcerpt.includes('id=":preview:repeated-value-1"') &&
				anchoredExcerpt.includes("SECOND_SECTION_BODY") &&
				!anchoredExcerpt.includes("FIRST_SECTION_BODY") &&
				!anchoredExcerpt.includes('id=":preview:repeated-value"'),
		},
		{
			name: "anchored excerpts include subheadings and stop before the next peer section",
			pass:
				anchoredExcerpt.includes('id=":preview:nested-detail"') &&
				!anchoredExcerpt.includes("EXCLUDED_NEXT_SECTION") &&
				!anchoredExcerpt.includes('id=":preview:following"'),
		},
		{
			name: "a cross-note anchor inside a heading selects the same section as its generated slug",
			pass:
				linkedExcerpt === detailExcerpt &&
				linkedExcerpt.includes('id=":preview:sec-detail"') &&
				linkedExcerpt.includes("TERM_DEFINITION") &&
				linkedExcerpt.includes("DETAIL_EXAMPLE_BODY") &&
				!linkedExcerpt.includes("SECOND_SECTION_BODY") &&
				!linkedExcerpt.includes("PEER_DETAIL_BODY") &&
				!linkedExcerpt.includes("EXCLUDED_NEXT_SECTION"),
		},
		{
			name: "an inline anchor outside a heading selects only its complete paragraph",
			pass:
				termExcerpt.includes(
					'Before <span id=":preview:term">TERM_DEFINITION</span> after.',
				) &&
				!termExcerpt.includes("Nested detail") &&
				!termExcerpt.includes("Local reference"),
		},
		{
			name: "heading-like code does not truncate excerpts and code, tables, math, and callouts remain whole",
			pass:
				anchoredExcerpt.includes("Following is code, not a heading.") &&
				anchoredExcerpt.includes("final_line") &&
				(anchoredExcerpt.match(/<pre\b/g) ?? []).length === 1 &&
				anchoredExcerpt.includes('data-code-theme="light"') &&
				firstHighlightedCode(anchoredExcerpt) ===
					firstHighlightedCode(fullExcerptSource) &&
				anchoredExcerpt.includes("last_row") &&
				anchoredExcerpt.includes("</table>") &&
				anchoredExcerpt.includes("katex-display") &&
				anchoredExcerpt.includes("COMPLETE_CALLOUT_BODY"),
		},
		{
			name: "excerpt IDs and local href and ARIA references are isolated from the original document",
			pass:
				anchoredExcerpt.includes('id=":preview:term"') &&
				anchoredExcerpt.includes('href="#:preview:term"') &&
				anchoredExcerpt.includes('aria-describedby=":preview:term"') &&
				anchoredExcerpt.includes('aria-labelledby=":preview:term"') &&
				anchoredExcerpt.includes('href="#:preview:nested-detail"') &&
				anchoredExcerpt.includes('href="#following"') &&
				!Array.from(
					anchoredExcerpt.matchAll(/\bid="([^"]+)"/g),
					(match) => match[1],
				).some((id) => fullExcerptSource.includes(`id="${id}"`)),
		},
		{
			name: "unanchored excerpts keep a useful introduction and first section with a bounded block count",
			pass:
				introductoryExcerpt.includes("USEFUL_OPENING") &&
				introductoryExcerpt.includes('id=":preview:first-section"') &&
				introductoryExcerpt.includes("WHOLE_CODE_BLOCK_END") &&
				introductoryExcerpt.includes("INTRO_TABLE_END") &&
				introductoryExcerpt.includes("katex-display") &&
				introductoryExcerpt.includes("INTRO_CALLOUT") &&
				introductoryExcerpt.includes("LAST_INCLUDED_PARAGRAPH") &&
				!introductoryExcerpt.includes("EXCLUDED_SEVENTH_BLOCK") &&
				!introductoryExcerpt.includes("note-excerpt-notice"),
		},
		{
			name: "missing excerpt anchors show an explicit notice and the complete opening blocks",
			pass:
				missingExcerpt.includes('class="note-excerpt-notice"') &&
				missingExcerpt.includes("未找到该小节") &&
				missingExcerpt.includes("USEFUL_OPENING") &&
				missingExcerpt.includes("WHOLE_CODE_BLOCK_END") &&
				!missingExcerpt.includes("EXCLUDED_SEVENTH_BLOCK"),
		},
		{
			name: "encoded Unicode anchors resolve to the same section as document anchors",
			pass:
				encodedExcerpt.includes('id=":preview:结构体"') &&
				encodedExcerpt.includes("ENCODED_ANCHOR_BODY") &&
				!encodedExcerpt.includes("EXCLUDED") &&
				!encodedExcerpt.includes("note-excerpt-notice"),
		},
		{
			name: "footnote IDs and accessible relationships are namespaced along with headings",
			pass:
				footnoteExcerpt.includes('id=":preview:footnote-label"') &&
				footnoteExcerpt.includes(
					'aria-describedby=":preview:footnote-label"',
				) &&
				footnoteExcerpt.includes('href="#:preview:user-content-fn-term"') &&
				footnoteExcerpt.includes('id=":preview:user-content-fnref-term"'),
		},

		{
			name: "the Markdown module does not synthesize a metadata header",
			pass: !html.includes("<header") && !html.includes("<time"),
		},
		{
			name: "the canonical document title is rendered exactly once",
			pass: html.split(title).length - 1 === 1,
		},
		{
			name: "the canonical title keeps its document anchor",
			pass: /<h1[^>]*id="markdown-renderer-fixture"/.test(html),
		},
		{
			name: "the prose root exposes the stable markdown-prose hook",
			pass: html.includes("markdown-prose"),
		},
		{
			name: "inline code has its own styling hook",
			pass: html.includes("markdown-inline-code"),
		},
		{
			name: "CJK strong emphasis supports nested inline code at a punctuation boundary",
			pass: html.includes(cjkStrongHtml),
		},
		{
			name: "each rendered fenced block produces exactly one pre element",
			pass: (html.match(/<pre\b/g) ?? []).length === 2,
		},
		{
			name: "pre never contains a block wrapper",
			pass: !/<pre[^>]*>\s*<(?:div|figure)\b/.test(html),
		},
		{
			name: "language and plain fenced blocks expose copy controls",
			pass:
				(html.match(/class="markdown-code-copy"/g) ?? []).length === 2 &&
				(html.match(/<pre\b[^>]*>[\s\S]*?<\/pre>/g) ?? []).every(
					(block) => !block.includes("markdown-code-copy"),
				),
		},
		{
			name: "custom code blocks opt out of prose styling",
			pass: html.includes("markdown-code-block") && html.includes("not-prose"),
		},
		{
			name: "the first render uses the same escaped Shiki output in both themes",
			pass:
				html.includes('data-code-theme="light"') &&
				darkHtml.includes('data-code-theme="dark"') &&
				firstHighlightedCode(html) === firstHighlightedCode(darkHtml) &&
				!/<script\b/.test(html) &&
				commentStyle.includes("--shiki-light:") &&
				commentStyle.includes("--shiki-dark:"),
		},
		{
			name: "code comments stay readable and chromatically distinct",
			pass: [false, true].every((dark) => {
				const mode = dark ? "dark" : "light";
				const color = new RegExp(`--shiki-${mode}:(#[a-f0-9]{6})`, "i").exec(
					commentStyle,
				)?.[1];
				const bg = markdownThemeVariables(fixtureTheme, dark)["--syntax-bg"];
				return (
					color &&
					contrastRatio(bg, color) >= 4.5 &&
					oklabChroma(color) >= 0.08 &&
					!commentStyle.includes("font-style")
				);
			}),
		},
		{
			name: "wide technical Markdown structures remain distinct",
			pass:
				html.includes("<table>") &&
				html.includes("katex-display") &&
				html.includes("markdown-plot-block"),
		},
		{
			name: "renderer does not inject component-local style tags",
			pass: !html.includes("<style>"),
		},
		{
			name: "supported callouts keep accessible type names without visible default titles",
			pass: calloutHtml.every(
				({ type, label, html: rendered }) =>
					/<aside\b[^>]*class="[^"]*\bmarkdown-callout\b/.test(rendered) &&
					rendered.includes(`data-callout="${type.toLowerCase()}"`) &&
					rendered.includes(`aria-label="${label}"`) &&
					rendered.includes("markdown-callout-compact") &&
					!rendered.includes("markdown-callout-title") &&
					!rendered.includes(`[!${type}]`),
			),
		},
		{
			name: "a marker and body in the same Markdown paragraph keep the complete first body line",
			pass: calloutHtml.every(({ type, html: rendered }) =>
				new RegExp(
					`class="markdown-callout-body"[^>]*>\\s*<p>${type} 的首行正文。<\\/p>`,
				).test(rendered),
			),
		},
		{
			name: "custom callout titles retain inline Markdown and do not consume body text",
			pass:
				/class="markdown-callout-title"[^>]*>[\s\S]*?记住 <strong>表达式类别<\/strong> 与 <code class="markdown-inline-code">std::move<\/code>[\s\S]*?<\/div>/.test(
					richCalloutHtml,
				) &&
				/class="markdown-callout-body"[^>]*>\s*<p>首行正文包含 <strong>粗体<\/strong> 和 <code class="markdown-inline-code">value<\/code>。<\/p>/.test(
					richCalloutHtml,
				) &&
				!richCalloutHtml.includes("[!IMPORTANT]"),
		},
		{
			name: "callout bodies retain separate paragraphs, links, nested lists, and ordinary nested quotes",
			pass:
				richCalloutHtml.includes(
					'<p>第二段包含 <a href="https://example.com/reference"',
				) &&
				richCalloutHtml.includes("保留列表第一项") &&
				richCalloutHtml.includes("保留嵌套列表") &&
				(richCalloutHtml.match(/<ul\b/g) ?? []).length === 2 &&
				/<blockquote>\s*<p>普通嵌套引用。<\/p>\s*<\/blockquote>/.test(
					richCalloutHtml,
				) &&
				(richCalloutHtml.match(/<aside\b/g) ?? []).length === 1,
		},
		{
			name: "fenced code inside callouts retains highlighting and its copy control outside pre",
			pass:
				(richCalloutHtml.match(/<pre\b/g) ?? []).length === 1 &&
				(richCalloutHtml.match(/class="markdown-code-copy"/g) ?? []).length ===
					1 &&
				richCalloutHtml.includes('data-code-theme="light"') &&
				!/<pre[^>]*>[\s\S]*?markdown-code-copy[\s\S]*?<\/pre>/.test(
					richCalloutHtml,
				),
		},
		{
			name: "inline and display math inside callouts retain their rendered formula structure",
			pass:
				(richCalloutHtml.match(/class="katex"/g) ?? []).length === 2 &&
				richCalloutHtml.includes('class="katex-display"'),
		},
		{
			name: "ordinary quotes, unknown markers, and markers outside the opening text remain ordinary Markdown",
			pass:
				!ordinaryQuoteHtml.includes("markdown-callout") &&
				(ordinaryQuoteHtml.match(/<blockquote>/g) ?? []).length === 5 &&
				ordinaryQuoteHtml.includes("普通引用保留 <strong>强调</strong>。") &&
				ordinaryQuoteHtml.includes("[!UNKNOWN] 未知标记") &&
				ordinaryQuoteHtml.includes("未知类型的正文。") &&
				ordinaryQuoteHtml.includes("[!TIP] 出现在后面的标记。") &&
				ordinaryQuoteHtml.includes(
					'<code class="markdown-inline-code">[!WARNING]</code>',
				) &&
				/<pre\b[^>]*>[\s\S]*?\[!CAUTION\][\s\S]*?<\/pre>/.test(
					ordinaryQuoteHtml,
				),
		},
		{
			name: "static callouts use readable labels and hide decorative icons without live alert semantics",
			pass: [
				...calloutHtml.map((fixture) => fixture.html),
				richCalloutHtml,
			].every(
				(rendered) =>
					!rendered.includes('role="alert"') &&
					!rendered.includes("aria-live=") &&
					/<svg\b[^>]*aria-hidden="true"[^>]*>/.test(rendered) &&
					/<svg\b[^>]*focusable="false"[^>]*>/.test(rendered),
			),
		},
		{
			name: "callouts do not introduce invalid paragraph or pre nesting",
			pass: [
				...calloutHtml.map((fixture) => fixture.html),
				richCalloutHtml,
			].every(
				(rendered) =>
					!/<p\b[^>]*>(?:(?!<\/p>)[\s\S])*?<(?:aside|div|p|ul|ol|pre|blockquote)\b/.test(
						rendered,
					) && !/<pre[^>]*>\s*<(?:div|figure)\b/.test(rendered),
			),
		},
	];

	for (const check of checks) {
		console.log(`${check.pass ? "PASS" : "FAIL"} ${check.name}`);
	}

	if (checks.some((check) => !check.pass)) process.exitCode = 1;
} finally {
	await vite.close();
}

function contrastRatio(first, second) {
	const [lighter, darker] = [
		relativeLuminance(first),
		relativeLuminance(second),
	].sort((left, right) => right - left);
	return (lighter + 0.05) / (darker + 0.05);
}

function relativeLuminance(hex) {
	const [red, green, blue] = linearRgb(hex);
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function oklabChroma(hex) {
	const [red, green, blue] = linearRgb(hex);
	const l = 0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue;
	const m = 0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue;
	const s = 0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue;
	const a =
		1.9779984951 * Math.cbrt(l) -
		2.428592205 * Math.cbrt(m) +
		0.4505937099 * Math.cbrt(s);
	const b =
		0.0259040371 * Math.cbrt(l) +
		0.7827717662 * Math.cbrt(m) -
		0.808675766 * Math.cbrt(s);
	return Math.hypot(a, b);
}

function linearRgb(hex) {
	return [1, 3, 5].map((offset) => {
		const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
		return channel <= 0.04045
			? channel / 12.92
			: ((channel + 0.055) / 1.055) ** 2.4;
	});
}
