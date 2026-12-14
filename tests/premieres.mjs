import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const url = process.env.EVERLIFE_URL || "http://localhost:4188";
try {
	await Promise.all(
		["june", "july", "august"].map(async (month) => {
			const mobile = month === "july";
			const page = await browser.newPage({
				viewport: mobile
					? { width: 390, height: 844 }
					: { width: 1366, height: 768 },
			});
			const errors = [];
			page.on("pageerror", (e) => errors.push(e.message));
			await page.goto(url + "/#film/" + month);
			const order = [];
			for (let shot = 0; shot <= 7; shot++) {
				const cut = page.locator(".cut-" + shot);
				await cut.waitFor({ timeout: 11500 });
				if (shot > 0) {
					const outgoing = page.locator(".screen.dissolving");
					await outgoing.waitFor({ state: "attached" });
					assert.equal(await outgoing.getAttribute("inert"), "");
					await outgoing.waitFor({ state: "detached", timeout: 3000 });
				}
				if (process.env.PREVIEWS) {
					await page.waitForTimeout(2100);
					await page.screenshot({
						path: "/tmp/everlife-inspect/" + month + shot + ".jpg",
						quality: 88,
					});
				}
				order.push(await cut.innerText());
			}
			assert.equal(new Set(order).size, 8);
			assert.equal(await page.getByRole("slider").inputValue(), "49");
			assert(await page.getByText("Replay").isVisible());
			assert.deepEqual(errors, []);
			console.log(
				month,
				"played through all scenes",
				await page.getByRole("slider").inputValue(),
			);
			await page.close();
		}),
	);
} finally {
	await browser.close();
}
