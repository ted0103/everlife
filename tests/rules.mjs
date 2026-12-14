import assert from "node:assert/strict";
import {
	chronological,
	compose,
	dateLabel,
	emptyProfile,
	recordSchema,
	selectShots,
} from "../src/story.ts";

const image = (id, date, activity = "", choice = "Auto", color = id * 40) => ({
	...recordSchema.parse({
		id: String(id).padStart(64, "0"),
		name: id + ".png",
		added: id,
		date,
		cameraDate: "",
		time: "",
		caption: "",
		note: "",
		activity,
		choice,
	}),
	src: "blob:example-" + id,
	fingerprint: Array(192).fill(color),
	size: 50,
	preview: new Blob(),
});
const photos = [
	image(1, "2019-02-15", "Learning"),
	image(2, "2019-02-15", "Exploring", "Auto", 41),
	image(3, "2020-01-19", "Exploring"),
	image(4, "2019-02-15", "Exploring", "Highlight", 45),
	image(5, "2021-04-01", "Exploring", "Archive only"),
	image(6, "", "Creating"),
	image(7, "2021-09-30", "Exploring"),
];
const chapters = compose(photos.sort(chronological), emptyProfile);
assert.deepEqual(
	chapters.map((c) => c.id),
	["2019-02", "2020-01", "2021-04", "2021-09", "undated"],
);
assert.deepEqual(
	chapters.map((c) => c.identity),
	[
		"The Wizard",
		"The Wizard",
		"The Wizard",
		"The Wandering Wizard",
		"The Bard",
	],
);
assert.equal(chapters[0].shots.length, 1);
assert.equal(chapters[0].cover, 2);
assert.equal(chapters[2].shots.length, 0);
assert.equal(chapters[2].scenes.length, 1);
assert.equal(chapters[2].cover, -1);
assert.equal(dateLabel("2000-02-29"), "29 Feb 2000");
assert.throws(() => image(1, "2001-02-29"));
const all = Array.from({ length: 15 }, (_, i) =>
	image(i, "", "", "Highlight", 0),
);
assert.equal(selectShots(all).length, 15);
const repeated = [
	image(0, ""),
	image(1, "", "", "Auto", 1),
	image(2, "", "", "Auto", 180),
];
repeated[1].caption = "My preferred frame";
assert.deepEqual(selectShots(repeated), [1, 2]);
assert.deepEqual(compose([], emptyProfile), []);
console.log(
	"Chronology, undated memories, repeated frames, exclusions, highlights and character history passed.",
);
