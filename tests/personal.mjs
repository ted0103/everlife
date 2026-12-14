import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { unzipSync, zipSync, strFromU8 } from "fflate";
import { chromium } from "playwright";
const url = process.env.EVERLIFE_URL || "http://localhost:4188";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
const name = "A path near the lake";
const detail = "Last walk before the move.\nA note in my own words.";
const file = (name, buffer, mimeType = "image/jpeg") => ({
	name,
	mimeType,
	buffer,
});
// Tiny EXIF block with a camera-local date just before midnight.
function stamped(jpeg, date) {
	const exif = Buffer.concat([
		Buffer.from("Exif\0\0"),
		Buffer.from(
			"49492a0008000000010069870400010000001a00000000000000010003900200140000002c00000000000000",
			"hex",
		),
		Buffer.from(date + " 23:58:00\0"),
	]);
	const head = Buffer.from([255, 225, 0, exif.length + 2]);
	return Buffer.concat([jpeg.subarray(0, 2), head, exif, jpeg.subarray(2)]);
}
const original = stamped(await readFile("public/art/june-0.jpg"), "2018:12:31");
const batch = [
	file("Lake.jpg", original),
	file("Copied.jpg", original),
	file("Damaged.jpg", Buffer.from("broken")),
];
for (let i = 0; i < 4; i++)
	batch.push(
		file(
			"Image " + i + ".jpg",
			await readFile("public/art/july-" + i + ".jpg"),
		),
	);
batch.push(file("Last.jpg", await readFile("public/art/august-1.jpg")));
const digest = (b) => createHash("sha256").update(b).digest("hex");
async function session(width) {
	const page = await browser.newPage({
		viewport: { width, height: width < 640 ? 844 : 900 },
		reducedMotion: "reduce",
		timezoneId: "Asia/Kuala_Lumpur",
		isMobile: width < 640,
		hasTouch: width < 640,
	});
	page.setDefaultTimeout(6200);
	page.on("request", (r) => {
		if (![url, "null"].includes(new URL(r.url()).origin)) errors.push(r.url());
	});
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	const click = (label) =>
		page.getByRole("button", { name: label, exact: true }).click();
	const text = (t) =>
		page
			.getByText(t, { exact: typeof t === "string" })
			.first()
			.waitFor();
	const input = (label) => page.getByLabel(label, { exact: true });
	const snap = async (label) => {
		await page.evaluate(() => document.fonts.ready);
		assert(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
			label + " overflows",
		);
		if (process.env.PREVIEWS)
			await page.screenshot({
				path: "/tmp/everlife-inspect/" + label + "-" + width + ".jpg",
				quality: 92,
				fullPage: true,
			});
	};
	const download = async (label) => {
		const [item] = await Promise.all([
			page.waitForEvent("download"),
			click(label),
		]);
		return readFile(await item.path());
	};
	const upload = async (items) =>
		page.locator("input[multiple]").setInputFiles(items);
	const restore = async (bytes) => {
		await page
			.locator('input[accept*="zip"]')
			.setInputFiles(file("test.zip", bytes, "application/zip"));
		await click("Restore backup");
	};
	await page.goto(url);
	await click("My photos");
	await text("Choose photos");
	return { page, click, text, input, snap, download, upload, restore };
}
let current;
try {
	const a = await session(1440);
	current = a.page;
	await a.click("About me");
	await a.input("What should I call you?").fill("Alex");
	await a.input("What do you hope to do?").fill("Return with a sketchbook");
	await a.click("Save introduction");
	await a.text("Introduction saved.");
	await a.upload(batch);
	await a.text(/6 photos added/);
	await a.text(/1 already in your archive/);
	await a.text("Review 1 skipped");
	await a.snap("edit");
	await a.click("Review 1 skipped");
	await a.text(/Damaged.jpg/);
	await a.click("Close");
	assert.equal(await a.input("Date").inputValue(), "2018-12-31");
	assert.equal(await current.locator(".strip button").count(), 6);
	await a.input("Caption").fill(name);
	current.once("dialog", (dialog) => dialog.dismiss());
	await a.click("Image 0.jpg");
	assert.equal(await a.input("Caption").inputValue(), name);
	await a.input("Date").fill("2002-01-01");
	await a.click("Use date");
	assert.equal(await a.input("Date").inputValue(), "2018-12-31");
	await current
		.getByRole("combobox", { name: "Activity tag" })
		.selectOption("Learning");
	await current.getByRole("textbox", { name: "Reflection" }).fill(detail);
	await a.input("Highlight").check();
	await a.click("Save changes");
	await a.text("Changes saved.");
	await a.click("Image 0.jpg");
	await a.click("Date 5 undated");
	await current.locator(".sheet input[type=date]").fill("2021-06-15");
	await a.click("Apply date");
	await a.text(/Date saved for 5/);
	assert.equal(await a.input("Date").inputValue(), "2021-06-15");
	await a.snap("many");
	await a.click("Lake.jpg");
	await a.click("World");
	await current
		.locator(".world .switcher")
		.getByText("December 2018")
		.waitFor();
	await a.snap("personal-world");
	await a.click("Next month");
	await a.click("My photos");
	await current.locator(".editor").waitFor();
	await a.click("Play film");
	await current.locator(".film").waitFor();
	assert(Number(await current.locator("input").getAttribute("max")) >= 56);
	for (let i = 0; i < 5; i++) await a.click("Next scene");
	await a.snap("multifilm");
	await a.click("Read chapter");
	await current.locator(".journal").waitFor();
	assert.equal(await current.locator(".entries figure").count(), 5);
	await a.click("Previous month");
	await a.text(name);
	assert.equal(await current.locator(".entries figure").count(), 1);
	assert((await current.locator(".entries").textContent()).includes(detail));
	await a.click("Play premiere");
	await current.locator(".film").waitFor();
	assert.equal(await current.locator("input").getAttribute("max"), "28");
	await a.click("Next scene");
	await a.text(name);
	await a.snap("onefilm");
	await a.click("Next scene");
	await a.text("The second page");
	await a.click("Next scene");
	await a.click("Next scene");
	await a.text("Replay");
	await a.click("Meet your character");
	await current.locator("h1").getByText("Wizard").waitFor();
	await a.click("Read letter");
	await a.click("Open letter");
	await a.text("Dear Alex,");
	const letter = await current.locator(".paper").innerText();
	assert(letter.includes(name) && letter.includes("Return with a sketchbook"));
	await a.click("Revisit the memory");
	await a.click("Make a bookmark");
	const png = await a.download("Save PNG");
	assert.equal(png.readUInt32BE(16), 900);
	await a.click("My photos");
	assert.deepEqual(await a.download("Original"), original);
	await current.reload();
	await current.locator(".editor").waitFor();
	assert.equal(await a.input("Caption").inputValue(), name);
	await a.click("Backup & restore");
	await a.snap("backup");
	const zip = await a.download("Download backup");
	const contents = unzipSync(zip);
	assert.equal(
		JSON.parse(strFromU8(contents["everlife.json"])).photos.length,
		6,
	);
	assert(strFromU8(contents["journal.txt"]).includes(detail));
	const key = "originals/" + digest(original) + ".jpeg";
	assert.deepEqual(Buffer.from(contents[key]), original);
	assert.equal(
		Object.keys(contents).filter((k) => k.startsWith("originals/")).length,
		6,
	);
	await a.click("Close");
	await a.click("Menu");
	await a.click("Explore sample");
	await a.text(/fictional summer in Japan/);
	assert(!(await current.locator("main").innerText()).includes(name));
	await current.close();
	console.log(
		"Camera date, duplicate handling, review, group dates, 1/5 shot films, identity, letter, journal, bookmark, reload and ZIP passed.",
	);
	const b = await session(390);
	current = b.page;
	await b.click("Backup & restore");
	await b.restore(Buffer.from("not a zip"));
	await current.getByRole("alert").waitFor();
	contents["journal.txt"][0] ^= 1;
	await b.restore(Buffer.from(zipSync(contents, { level: 0 })));
	await current.getByRole("alert").waitFor();
	contents["journal.txt"][0] ^= 1;
	contents[key][25] ^= 1;
	await b.restore(Buffer.from(zipSync(contents, { level: 0 })));
	await current.getByRole("alert").waitFor();
	assert.equal(await current.locator(".strip button").count(), 0);
	await b.restore(zip);
	await b.text(/6 photos added/);
	await b.click("Close");
	await current.locator(".editor").waitFor();
	assert.equal(await b.input("Caption").inputValue(), name);
	assert.equal(
		await current.getByRole("textbox", { name: "Reflection" }).inputValue(),
		detail,
	);
	await b.snap("restored");
	assert.deepEqual(await b.download("Original"), original);
	await b.input("Caption").fill("A newer caption");
	await b.click("Save changes");
	await b.text("Changes saved.");
	await b.click("Backup & restore");
	await b.restore(zip);
	await b.text(/0 photos added/);
	await b.click("Close");
	assert.equal(await b.input("Caption").inputValue(), "A newer caption");
	await b.click("Backup & restore");
	await current
		.locator('input[accept*="zip"]')
		.setInputFiles(file("test.zip", zip, "application/zip"));
	await current.getByRole("checkbox").check();
	await b.click("Restore and replace details");
	await b.text(/6 photos restored/);
	await b.click("Close");
	assert.equal(await b.input("Caption").inputValue(), name);
	await b.input("Caption").fill("A newer caption");
	await b.click("Save changes");
	await b.text("Changes saved.");
	await current.evaluate(async () => {
		await navigator.serviceWorker.ready;
	});
	await current.context().setOffline(true);
	await current.reload();
	await current.locator(".editor").waitFor();
	assert.equal(await b.input("Caption").inputValue(), "A newer caption");
	await b.click("World");
	await current.locator(".world").waitFor();
	await b.snap("personal-world");
	await b.click("Play premiere");
	await b.click("Next scene");
	await b.text("A newer caption");
	await b.snap("onefilm");
	await b.click("Read chapter");
	await b.text("Fictional chronicle");
	await b.snap("chapter");
	await b.click("The second page");
	await current.locator(".constellation").click();
	await b.click("See the memory");
	await current.locator(".journal figure:focus").waitFor();
	await b.click("Edit memory");
	await b.input("Archive only").check();
	await b.click("Save changes");
	await b.text("Changes saved.");
	await current
		.locator(".play-row")
		.getByText("Play film")
		.waitFor({ state: "detached" });
	await b.click("Journal");
	await b.text("A newer caption");
	assert.equal(await current.locator(".fiction").count(), 0);
	await b.click("Edit memory");
	await b.click("Replace");
	await current
		.locator('input[aria-label="Replacement photo"]')
		.setInputFiles(file("New.jpg", await readFile("public/art/june-1.jpg")));
	await b.text(/Photo replaced/);
	await current
		.locator(".strip button[aria-label='New.jpg'][aria-pressed=true]")
		.waitFor();
	assert.equal(await b.input("Caption").inputValue(), "A newer caption");
	await b.click("Remove");
	await b.click("Remove permanently");
	await b.text("Photo removed.");
	await b.input("Filter by month").selectOption("");
	await b.input("Search memories").fill("A newer caption");
	assert.equal(await current.locator(".strip button").count(), 1);
	assert.deepEqual(await b.download("Original"), original);
	assert.deepEqual(errors, []);
	console.log(
		"Phone restore, rejection of broken backups, merge, byte-exact originals, offline reload, exclusions, replacement, delete and search passed.",
	);
} catch (e) {
	console.log(current?.url(), errors);
	if (current && !current.isClosed()) {
		console.log((await current.locator("body").innerText()).slice(0, 900));
		await current.screenshot({
			path: "/tmp/everlife-inspect/personal-failure.jpg",
			fullPage: true,
		});
	}
	throw e;
} finally {
	await browser.close();
}
