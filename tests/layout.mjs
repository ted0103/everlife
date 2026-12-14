import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.EVERLIFE_URL || "http://localhost:4188";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
	reducedMotion: "reduce",
	viewport: { width: 390, height: 844 },
	isMobile: true,
	hasTouch: true,
});
const errors = [];
page.setDefaultTimeout(6000);
page.on("pageerror", (e) => errors.push(e.message));
const click = (name) => page.getByRole("button", { name, exact: true }).click();
async function check(title, selector, full = false) {
	await page.locator(selector).first().waitFor();
	await page.evaluate(() => document.fonts.ready);
	const [width, height, w, h] = await page.evaluate(() => [
		innerWidth,
		innerHeight,
		document.documentElement.scrollWidth,
		document.documentElement.scrollHeight,
	]);
	if (w > width || (full && h > height + 1))
		errors.push({ title, width, height, w, h });
	if (process.env.PREVIEWS)
		await page.screenshot({
			path: `/tmp/everlife-inspect/${title}-${width}.jpg`,
			quality: 88,
		});
}
try {
	await page.goto(url + "/#library");
	const files = await Promise.all(
		["june-0", "june-1", "july-0", "july-2", "july-3", "august-2"].map(
			async (n) => ({
				name: n + ".jpg",
				mimeType: "image/jpeg",
				buffer: await readFile("public/art/" + n + ".jpg"),
			}),
		),
	);
	await page.locator("input[multiple]").setInputFiles(files);
	await page.getByText(/6 photos added/).waitFor();
	for (const [i, p] of files.entries()) {
		await click(p.name);
		await page.getByLabel("Date", { exact: true }).fill(`201${i}-09-01`);
		await page
			.getByRole("combobox", { name: "Activity tag" })
			.selectOption(i === 0 ? "Experimenting" : "Persevering");
		await page
			.getByLabel("Caption", { exact: true })
			.fill(i === 5 ? "Wandering Waterfall" : "Light".repeat(24));
		await click("Save changes");
		await page.getByText("Changes saved.").waitFor();
	}
	for (const [width, height] of [
		[320, 620],
		[390, 844],
		[844, 390],
		[1024, 768],
		[1440, 900],
	]) {
		await page.setViewportSize({ width, height });
		for (const [view, selector] of [
			["library", ".editor"],
			["world", ".world"],
			["archive", ".spines"],
			["character", ".timeline"],
			["film", ".film"],
			["chapter", ".journal"],
		]) {
			await page.goto(url + "/#" + view + "/2015-09");
			await check("long-" + view, selector, view === "world" && height > 720);
		}
		await page.goto(url + "/#film/2014-09");
		await page.locator(".film").waitFor();
		await click("Next scene");
		await check("long-shot", ".subtitle", true);
		const overlap = await page.evaluate(() => {
			const b = document.querySelector(".subtitle").getBoundingClientRect();
			return (
				b.bottom >
					document.querySelector(".track").getBoundingClientRect().top ||
				b.top < document.querySelector(".brand").getBoundingClientRect().bottom
			);
		});
		if (overlap) errors.push({ width, overlap });
	}
	assert.deepEqual(errors, []);
	console.log(
		"Long captions, evolving titles, six years, 320–1440px and landscape passed.",
	);
} finally {
	await browser.close();
}
