import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { refreshContributions } from "./refresh-contributions.mjs";

const outputPath = fileURLToPath(
	new URL("../src/data/github-contributions.json", import.meta.url),
);

await refreshContributions({
	username: process.env.GITHUB_USERNAME?.trim() || "Ethan-decoy",
	token: process.env.GITHUB_TOKEN?.trim(),
	request: fetch,
	readExisting: async () => JSON.parse(await readFile(outputPath, "utf8")),
	writeSnapshot: async (snapshot) => {
		await mkdir(dirname(outputPath), { recursive: true });
		await writeFile(
			outputPath,
			`${JSON.stringify(snapshot, null, 2)}\n`,
			"utf8",
		);
		console.log(
			`Wrote ${snapshot.totalContributions} contributions across ${snapshot.weeks.length} weeks to ${outputPath}`,
		);
	},
});
