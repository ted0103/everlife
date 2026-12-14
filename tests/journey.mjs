import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { url, origin } from "./site.mjs";

const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
async function exercise(width, height, reduced) {
	const page = await browser.newPage({
		viewport: { width, height },
		reducedMotion: reduced ? "reduce" : "no-preference",
		isMobile: width < 600,
		hasTouch: width < 600,
	});
	page.setDefaultTimeout(7200);
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (new URL(r.url()).origin !== origin) errors.push(r.url());
	});
	page.on("response", (r) => {
		if (r.status() >= 400) errors.push(r.url());
	});
	await page.addInitScript(() => {
		window.contexts = [];
		window.chimes = [];
		window.pianoNotes = [];
		window.AudioContext = class extends AudioContext {
			constructor() {
				super();
				window.contexts.push(this);
			}
			createBufferSource() {
				const source = super.createBufferSource();
				const start = source.start.bind(source);
				source.start = (...args) => {
					const buffer = source.buffer;
					if (buffer.duration > 1) {
						window.pianoNotes.push({
							time: args[0],
							offset: args[1],
							loop: source.loop,
						});
					} else if (
						!source.loop &&
						buffer.numberOfChannels === 2 &&
						buffer
							.getChannelData(0)
							.subarray(buffer.sampleRate * 0.1)
							.some((v) => Math.abs(v) > 0.01)
					)
						window.chimes.push(source.playbackRate.value);
					return start(...args);
				};
				return source;
			}
		};
	});
	const chimes = () => page.evaluate(() => window.chimes.length);
	const musicTime = () =>
		page.evaluate(() =>
			window.contexts.length === 1 && window.contexts[0].state === "running"
				? window.contexts[0].currentTime
				: -1,
		);
	const button = (name) =>
		page.getByRole("button", { name, exact: typeof name === "string" });
	const click = async (name) => button(name).click();
	const route = async (name) => {
		await page.locator(".page-" + name).waitFor();
		assert(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
			name + " overflows",
		);
	};
	const snap = async (name) => {
		if (process.env.PREVIEWS) {
			await page.waitForTimeout(reduced ? 180 : 1350);
			await page.screenshot({
				path: "/tmp/everlife-inspect/" + name + "-" + width + ".jpg",
				quality: 90,
			});
		}
	};
	try {
		await page.goto(url);
		await route("home");
		await page.locator(".brand img").evaluate((image) => image.decode());
		await page.evaluate(() => document.fonts.ready);
		await snap("cover");
		assert.equal(
			await button("Mute sound").getAttribute("aria-pressed"),
			"true",
		);
		await page.waitForFunction(() => window.contexts.length === 1);
		assert.equal(await chimes(), 0, "Loading the page should not chime");
		if (reduced) await button("Everlife cover").tap();
		else await click("Everlife cover");
		await page.waitForFunction(
			() =>
				window.contexts.at(-1)?.state === "running" &&
				window.pianoNotes.length > 1,
		);
		assert.equal(await chimes(), 1);
		const firstBar = await page.evaluate(() => window.pianoNotes);
		assert(
			firstBar.every((n) => !n.loop && n.offset % 4 === 0 && n.offset < 60),
		);
		assert(new Set(firstBar.map((n) => n.offset)).size >= 4);
		if (!reduced) {
			const top = () => page.locator(".cover").evaluate((el) => el.scrollTop);
			await page.mouse.move(width / 2, height / 2);
			await page.mouse.wheel(0, 100);
			await page.waitForFunction(
				() => document.querySelector(".cover").scrollTop > 0,
			);
			assert((await top()) < 100);
			await page.waitForFunction(
				() => document.querySelector(".cover").scrollTop === 0,
			);
			await page.mouse.wheel(0, height * 3);
			await page.waitForTimeout(300);
			const partial = await top();
			assert(
				partial > 0 && partial < height * 0.5,
				"Should ease through the first scene",
			);
			await page.waitForFunction(
				() => document.querySelector(".cover").scrollTop === innerHeight,
			);
			await page.waitForTimeout(250);
			assert.equal(
				await top(),
				height,
				"A single flick should only advance one scene",
			);
			console.log("Wheel at 300ms and rest", partial, await top());
			await click("Everlife cover");
			await page.waitForFunction(
				() => document.querySelector(".cover").scrollTop === 0,
			);
		} else {
			await page.emulateMedia({ reducedMotion: "no-preference" });
			const session = await page.context().newCDPSession(page);
			for (let y = 670; y >= 340; y -= 30) {
				await session.send("Input.dispatchTouchEvent", {
					type: y === 670 ? "touchStart" : "touchMove",
					touchPoints: [{ x: 150, y }],
				});
			}
			await session.send("Input.dispatchTouchEvent", {
				type: "touchEnd",
				touchPoints: [],
			});
			await page.waitForFunction(
				() => document.querySelector(".cover").scrollTop === innerHeight,
			);
			await page.emulateMedia({ reducedMotion: "reduce" });
			await click("The garden");
			assert.equal(
				await page.locator(".cover").evaluate((el) => el.scrollTop),
				0,
			);
		}
		await page.keyboard.press("ArrowDown");
		await page.locator(".synopsis.in-view").waitFor();
		await click("The character");
		await page.locator(".meet.in-view").waitFor();
		await click("Back to top");
		await page.waitForFunction(
			() => document.querySelector(".cover").scrollTop === 0,
		);
		await click("Begin your story");
		await route("prologue");
		if (!reduced) {
			const fade = await page.evaluate(
				() =>
					getComputedStyle(
						document.documentElement,
						"::view-transition-new(root)",
					).animationDuration,
			);
			assert.equal(fade, "0.85s");
		}
		await click("Continue");
		await route("library");
		await click("Explore sample");
		await route("memories");
		await page
			.locator(".prints img")
			.evaluateAll((images) =>
				Promise.all(images.map((image) => image.decode())),
			);
		await click(/A pocket of shells/);
		await route("film");
		const timeline = page.getByRole("slider");
		if (reduced) {
			assert.equal(await timeline.inputValue(), "0");
			await click("Play");
		}
		await page.waitForFunction(
			() => document.querySelector("input").valueAsNumber > 0.5,
		);
		await click("Pause");
		const frozen = await timeline.inputValue();
		const pausedAt = await musicTime();
		await page.waitForTimeout(300);
		assert.equal(await timeline.inputValue(), frozen);
		assert(
			(await musicTime()) > pausedAt,
			"Pausing a film interrupted the score",
		);
		await click("Next scene");
		await page.getByText("I took the slow train to the coast.").waitFor();
		const previous = page.locator(".screen.dissolving");
		if (reduced) {
			assert.equal(await previous.count(), 0);
		} else {
			await page.waitForFunction(() => {
				const el = document.querySelector(".screen.dissolving");
				if (!el) return false;
				const opacity = Number(getComputedStyle(el).opacity);
				const oldText = el.querySelector(".slate");
				const newText = document.querySelector(".cut-1 .subtitle");
				return (
					opacity < 0.85 &&
					opacity > 0.15 &&
					oldText &&
					newText &&
					Number(getComputedStyle(oldText).opacity) < 0.1 &&
					Number(getComputedStyle(newText).opacity) < 0.1
				);
			});
			assert.equal(
				await previous.evaluate((el) => getComputedStyle(el).animationDuration),
				"1.35s",
			);
			if (process.env.PREVIEWS)
				await page.screenshot({
					path: "/tmp/everlife-inspect/dissolve.jpg",
					quality: 90,
				});
		}
		await page.keyboard.press("ArrowRight");
		await page.locator(".cut-2").waitFor();
		assert.equal(await previous.count(), 0);
		await snap("film2");
		const beforeKey = await chimes();
		await button("Next scene").press("Enter");
		assert.equal(await chimes(), beforeKey + 1);
		await snap("film3");
		await click("Play");
		const beforeMenu = await chimes();
		await click("Menu");
		const dialog = page.getByRole("dialog");
		await dialog.waitFor();
		assert.equal(await chimes(), beforeMenu + 1);
		const openedAt = await musicTime();
		const menuTime = await timeline.inputValue();
		await page.waitForTimeout(340);
		assert.equal(await timeline.inputValue(), menuTime);
		assert(
			(await musicTime()) > openedAt,
			"Opening a menu interrupted the score",
		);
		await page.keyboard.press("Escape");
		await dialog.waitFor({ state: "detached" });
		await click("Pause");
		await timeline.focus();
		await page.keyboard.press("End");
		await click("Replay");
		await page.locator(".cut-0").waitFor();
		await click("Read chapter");
		await route("chapter");
		assert.equal(await page.locator(".entries figure").count(), 4);
		await page.getByText("Fictional chronicle").waitFor();
		await click("Meet your character");
		await route("character");
		await click(/Starlit Wanderer/);
		await snap("starlit");
		await click("Enter Genesis");
		await route("world");
		await page.getByText("A little thunder").waitFor();
		await click("Previous month");
		await page.getByText("A pocket of sea").waitFor();
		await click("Letters");
		await route("letters");
		await click("Open letter");
		await page.getByText(/eleven pictures/).waitFor();
		await snap("open");
		await click("Revisit the memory");
		await route("chapter");
		await click("A borrowed tide");
		await route("discoveries");
		await page.locator(".discover .text-link").click();
		await snap("reveal");
		await click("See the memory");
		await route("chapter");
		await click("Make a bookmark");
		await route("studio");
		await page.locator(".choices button").first().click();
		const download = page.waitForEvent("download");
		await click("Save PNG");
		const png = await readFile(await (await download).path());
		assert.equal(png.readUInt32BE(16), 900);
		assert.equal(png.readUInt32BE(20), 1600);
		assert(png.length > 90000);
		await click("Menu");
		const beforeLink = await chimes();
		await dialog.getByRole("button", { name: /Chapter archive/ }).click();
		await route("archive");
		assert.equal(await chimes(), beforeLink + 1);
		await page.locator(".spines button").first().click();
		await page.getByText("Under glass").waitFor();
		await click("World");
		await route("world");
		await click("Open the Chronicle Gate");
		await route("film");
		await page.getByText("Under glass").waitFor();
		await click("Everlife cover");
		await route("home");
		assert((await musicTime()) > openedAt, "Navigation restarted the score");
		assert(
			(await page.evaluate(() => window.pianoNotes.length)) > firstBar.length,
		);
		assert(
			await page.evaluate(() => new Set(window.chimes).size >= 3),
			"Chimes should follow the melody",
		);
		await click("Mute sound");
		await page.waitForFunction(() => window.contexts.at(-1).state === "closed");
		const muted = await chimes();
		await click("Menu");
		assert.equal(await chimes(), muted);
		assert.equal(await page.evaluate(() => window.contexts.length), 1);
		await click("Close");
		const beforeUnmute = await page.evaluate(() => window.pianoNotes.length);
		await click("Enable sound");
		await page.waitForFunction(
			(count) =>
				window.contexts.at(-1).state === "running" &&
				window.pianoNotes.length > count,
			beforeUnmute,
		);
		assert.equal(await chimes(), muted + 1);
		await click("Mute sound");
		await page.waitForFunction(() =>
			window.contexts.every((audio) => audio.state === "closed"),
		);
		assert.deepEqual(errors, []);
		console.log(
			width,
			height,
			"journey, motion preference, controls, audio, local-only assets, PNG passed",
		);
	} catch (e) {
		console.log(page.url(), width, errors);
		await page.screenshot({
			path: "/tmp/everlife-inspect/failure-" + width + ".jpg",
		});
		throw e;
	} finally {
		await page.close();
	}
}
try {
	await Promise.all([exercise(1440, 900, false), exercise(390, 844, true)]);
} finally {
	await browser.close();
}
