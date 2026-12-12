import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const origin = process.env.NOTES_DEV_ORIGIN || "http://localhost:5173";
const fixture = new URL("/scripts/fixtures/note-callout-appearance.html", origin);
const browser = process.env.NOTES_VISUAL_BROWSER || (
	process.platform === "win32"
		? path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Microsoft", "Edge", "Application", "msedge.exe")
		: process.platform === "darwin"
			? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
			: "chromium"
);

const tempRoot = await realpath(tmpdir());
const profile = await mkdtemp(path.join(tempRoot, "personal-site-callouts-"));
let processHandle;
let connection;
let id = 0;

async function until(probe, failure, timeout = 12000) {
	const deadline = Date.now() + timeout;
	do {
		const value = await probe();
		if (value) return value;
		await delay(100);
	} while (Date.now() < deadline);
	throw new Error(failure);
}

function command(method, params, sessionId) {
	const requestId = ++id;
	return new Promise((resolve, reject) => {
		const timeout = setTimeout(() => {
			connection.removeEventListener("message", receive);
			reject(new Error("浏览器命令超时 " + method));
		}, 5000);
		function receive(event) {
			const reply = JSON.parse(event.data);
			if (reply.id !== requestId) return;
			clearTimeout(timeout);
			connection.removeEventListener("message", receive);
			if (reply.error) reject(new Error(reply.error.message));
			else resolve(reply.result);
		}
		connection.addEventListener("message", receive);
		connection.send(JSON.stringify({ id: requestId, method, params, sessionId }));
	});
}

// A line on the anchor paints through its children even if the code itself
// reports 'none'. Inspect both elements in the real light and dark samples.
async function checkLinkDecoration(sessionId) {
	const send = (method, params) => command(method, params, sessionId);
	await send("DOM.enable");
	await send("CSS.enable");
	const { root } = await send("DOM.getDocument");
	const { nodeIds } = await send("DOM.querySelectorAll", {
		nodeId: root.nodeId,
		selector: "#callout-fixtures a",
	});
	if (!nodeIds.length) throw new Error("缺少链接样本");
	const states = [
		[],
		["hover"],
		["focus", "focus-visible"],
		["hover", "active"],
		["focus"],
		[],
	];
	for (const forcedPseudoClasses of states) {
		for (const nodeId of nodeIds) {
			await send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses });
		}
		const { result } = await send("Runtime.evaluate", {
			expression: `Array.from(document.querySelectorAll("#callout-fixtures a, #callout-fixtures a *"))
				.some(element => getComputedStyle(element).textDecorationLine.includes("underline"))`,
			returnByValue: true,
		});
		if (result.value !== false) {
			const state = forcedPseudoClasses.join("+") || "默认";
			throw new Error(`链接或链接内代码存在下划线，状态为 ${state}`);
		}
	}
	console.log("PASS 明暗主题下链接与代码在交互前后均无下划线");
}

try {
	const response = await fetch(fixture, { signal: AbortSignal.timeout(30000) });
	if (!response.ok) throw new Error("提示框样本返回 HTTP " + response.status);
	await response.body?.cancel();

	processHandle = spawn(browser, [
		"--headless",
		"--no-first-run",
		"--no-default-browser-check",
		"--user-data-dir=" + profile,
		"--remote-debugging-port=0",
		"about:blank",
	], { windowsHide: true, stdio: "ignore" });
	await once(processHandle, "spawn");
	const [port, browserEndpoint] = await until(async () => {
		const info = await readFile(path.join(profile, "DevToolsActivePort"), "utf8").catch((error) => {
			if (error.code !== "ENOENT") throw error;
			return "";
		});
		const [port, endpoint] = info.trim().split(/\r?\n/u);
		return /^\d+$/u.test(port) && endpoint?.startsWith("/devtools/browser/") ? [port, endpoint] : null;
	}, "浏览器未启动调试端口");
	connection = new WebSocket("ws://127.0.0.1:" + port + browserEndpoint);
	await once(connection, "open", { signal: AbortSignal.timeout(5000) });
	const { targetId } = await command("Target.createTarget", { url: fixture.href });
	const { sessionId } = await command("Target.attachToTarget", { targetId, flatten: true });
	const payload = await until(async () => {
		const { result } = await command("Runtime.evaluate", {
			expression: 'document.getElementById("callout-appearance-result")?.textContent',
			returnByValue: true,
		}, sessionId).catch((error) => {
			if (!error.message.includes("context")) throw error;
			return {};
		});
		return result?.value;
	}, "浏览器未返回实测结果，请查看 " + fixture.href);
	const { failures, minimumByTheme, coreFillByTheme } = JSON.parse(payload);
	await checkLinkDecoration(sessionId);
	if (failures.length) {
		for (const failure of failures) console.error("FAIL " + failure);
		process.exitCode = 1;
	} else {
		console.log(
			"PASS 六种提示框的文字最低对比度：亮色 " +
			minimumByTheme.light + "∶1，深色 " + minimumByTheme.dark + "∶1",
		);
		console.log(
			"核心框底相对页面：亮色 " + coreFillByTheme.light + "∶1，深色 " + coreFillByTheme.dark + "∶1",
		);
	}
} catch (error) {
	if (error.code === "ENOENT") {
		console.error("未找到浏览器。可用 NOTES_VISUAL_BROWSER 指定 Edge 或 Chrome 的可执行文件。");
	} else {
		console.error(error.message);
	}
	process.exitCode = 1;
} finally {
	if (connection?.readyState === WebSocket.OPEN) {
		await command("Browser.close").catch(() => {});
		connection.close();
	}
	if (processHandle?.pid && processHandle.exitCode === null) {
		await once(processHandle, "exit", { signal: AbortSignal.timeout(3500) }).catch(() => {
			processHandle.kill();
		});
	}
	const resolvedProfile = await realpath(profile);
	if (path.dirname(resolvedProfile) !== tempRoot || !path.basename(resolvedProfile).startsWith("personal-site-callouts-")) {
		throw new Error("临时浏览器目录与预期不符");
	}
	await rm(resolvedProfile, { recursive: true, force: true, maxRetries: 3 });
}
