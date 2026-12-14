import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.EVERLIFE_URL || "http://localhost:4188";
const browser = await chromium.launch({ channel: "chrome" });
const failures = [];
async function open() {
	const page = await browser.newPage({ reducedMotion: "reduce" });
	page.on("pageerror", (e) => failures.push(e.message));
	await page.goto(url + "/#library");
	await page.getByText("Choose photos").waitFor();
	return page;
}
try {
	const page = await open();
	const images = await page.evaluate(() => {
		const canvas = document.createElement("canvas");
		canvas.width = canvas.height = 32;
		const ctx = canvas.getContext("2d");
		return Array.from({ length: 301 }, (_, i) => {
			ctx.fillStyle = `rgb(${i % 256},${Math.floor(i / 256) * 80},150)`;
			ctx.fillRect(0, 0, 32, 32);
			return canvas.toDataURL().split(",")[1];
		});
	});
	const start = performance.now();
	await page.locator("input[multiple]").setInputFiles(
		images.map((pic, i) => ({
			name: "Photo-" + i + ".png",
			mimeType: "image/png",
			buffer: Buffer.from(pic, "base64"),
		})),
	);
	await page.getByText(/301 photos added/).waitFor({ timeout: 45000 });
	await page.locator(".strip button").nth(300).waitFor({ state: "attached" });
	console.log(
		"301 small PNGs imported in",
		Math.round(performance.now() - start),
		"ms",
	);
	await page.getByText("Backup & restore", { exact: true }).click();
	const parts = [];
	for (const i of [1, 2]) {
		const pending = page.waitForEvent("download");
		await page.getByText("Download part " + i + " of 2").click();
		parts.push(await readFile(await (await pending).path()));
	}
	const fresh = await open();
	await fresh.getByText("Backup & restore", { exact: true }).click();
	for (const [i, buffer] of parts.reverse().entries()) {
		await fresh.locator("input[accept*='zip']").setInputFiles({
			name: "archive.zip",
			mimeType: "application/zip",
			buffer,
		});
		await fresh.getByText("Restore backup", { exact: true }).click();
		await fresh
			.getByText(i === 0 ? /1 photo added/ : /300 photos added/)
			.waitFor();
	}
	await fresh.getByRole("button", { name: "Close" }).click();
	await fresh.locator(".strip button").nth(300).waitFor({ state: "attached" });
	assert.equal(await fresh.locator(".strip button").count(), 301);
	assert.deepEqual(failures, []);
	console.log("Two independent backup parts restored in reverse order.");
} finally {
	await browser.close();
}
