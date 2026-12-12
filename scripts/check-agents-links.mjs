import assert from "node:assert/strict";
import { checkNoteLinks } from "./check-note-links.mjs";

function validateNote({ file, note, headings }) {
	assert.deepEqual(
		headings.filter(({ level }) => level === 1).map(({ title }) => title),
		[note.title],
		`${file} must have a single H1 matching its title`,
	);
	assert.doesNotMatch(note.content, /^\s*<Question\b/m, `${file} contains MDX`);

	// Course self-tests are local. The final tests link out to Hugging Face.
	if (!/\/quiz\d*\.md$/.test(file)) return;
	const blocks = note.documentTree.children.filter((node) => node.tagName);
	const starts = blocks.flatMap((node, i) =>
		node.tagName === "h2" ? [i] : [],
	);
	assert.ok(starts.length, `${file} has no questions`);
	for (const [i, start] of starts.entries()) {
		const section = blocks.slice(start + 1, starts[i + 1]);
		const choices = section.findIndex((node) => node.tagName === "ol");
		const answers = section.filter((node) => node.tagName === "details");
		const question = `${file}#${blocks[start].properties.id}`;
		assert.ok(
			choices > 0 &&
				section.slice(0, choices).some((node) => node.tagName === "p") &&
				section[choices].children.filter((node) => node.tagName === "li")
					.length >= 2,
			`${question} needs a prompt and at least two ordered choices`,
		);
		assert.equal(answers.length, 1, `${question} needs one answer`);
		const [answer] = answers;
		assert.ok(
			section.indexOf(answer) > choices &&
				answer.properties.className?.includes("markdown-answer") &&
				!answer.properties.open,
			`${question} needs a collapsed answer after its choices`,
		);
	}
}

await checkNoteLinks({ subject: "agents", label: "Agents", validateNote });
