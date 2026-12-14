import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" });
try {
	const args = process.argv.slice(2);
	const screens = args[0].split(",").map((s) => s.split("x").map(Number));
	await Promise.all(
		screens.map(async ([width, height]) => {
			const p = await b.newPage({
				viewport: { width, height },
				reducedMotion: process.env.MOTION ? "no-preference" : "reduce",
			});
			p.on("pageerror", (e) => console.log(e.message));
			p.on("console", (m) => {
				if (m.type() === "error") console.log(m.text());
			});
			for (const route of args.slice(1)) {
				const [slug, scene] = route.split(":");
				await p.goto(
					"http://localhost:" +
						(process.env.PORT || "5188") +
						"/#" +
						slug +
						"/july",
				);
				await p.waitForSelector("h1,main section");
				if (scene)
					await p.locator(".cover-foot nav button").nth(Number(scene)).click();
				if (slug === "menu") await p.locator(".open-menu").click();
				await p.evaluate(() => document.fonts.ready);
				await p.waitForTimeout(process.env.MOTION ? 2500 : 220);
				const dim = await p.evaluate(() => [
					document.documentElement.scrollWidth,
					document.documentElement.scrollHeight,
				]);
				if (dim[0] > width || dim[1] > height) console.log(width, route, dim);
				await p.screenshot({
					path:
						"/tmp/everlife-inspect/" +
						route.replace(":", "-") +
						"-" +
						width +
						".jpg",
					quality: 90,
				});
			}
			await p.close();
		}),
	);
} finally {
	await b.close();
}
