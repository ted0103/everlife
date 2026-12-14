import { z } from "zod";
import { type Chapter, samples } from "./chapters.ts";

export const activities = [
	"",
	"Exploring",
	"Learning",
	"Creating",
	"Gathering",
	"Persevering",
	"Planning",
	"Experimenting",
] as const;
export const choices = ["Auto", "Highlight", "Archive only"] as const;
const day = z.union([
	z.literal(""),
	z.iso.date().refine((d) => !d.startsWith("0000")),
]);
export const recordSchema = z.object({
	id: z.string().regex(/^[a-f0-9]{64}$/),
	name: z.string().min(1).max(512),
	added: z.number().int().nonnegative(),
	date: day,
	cameraDate: day,
	time: z.string().regex(/^(?:[0-2]\d:[0-5]\d:[0-5]\d)?$/),
	caption: z.string().max(120),
	note: z.string().max(4000),
	activity: z.enum(activities),
	choice: z.enum(choices),
});
export const profileSchema = z.object({
	name: z.string().max(40),
	interests: z.string().max(140),
	values: z.string().max(140),
	hope: z.string().max(140),
});
export const emptyProfile = { name: "", interests: "", values: "", hope: "" };
export type Profile = z.infer<typeof profileSchema>;
export type Details = z.infer<typeof recordSchema>;
export type Photo = Details & {
	preview: Blob;
	size: number;
	fingerprint: number[];
};
export type Memory = Photo & { src: string };
export const monthId = (p: Details) => p.date.slice(0, 7) || "undated";
const dateFormat = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: "UTC",
});
const monthFormat = new Intl.DateTimeFormat("en-GB", {
	month: "long",
	year: "numeric",
	timeZone: "UTC",
});
export function dateLabel(date: string) {
	return date ? dateFormat.format(new Date(`${date}T12:00:00Z`)) : "Undated";
}
export function monthLabel(id: string) {
	return id === "undated"
		? "Undated"
		: monthFormat.format(new Date(`${id}-01T12:00:00Z`));
}
export const photoCount = (n: number) => (n === 1 ? "1 photo" : `${n} photos`);
export const excerpt = (text: string, n: number) =>
	Array.from(text).length <= n
		? text
		: `${Array.from(text)
				.slice(0, n - 1)
				.join("")
				.trimEnd()}…`;

export function chronological(a: Details, b: Details) {
	return (
		Number(!a.date) - Number(!b.date) ||
		a.date.localeCompare(b.date) ||
		a.time.localeCompare(b.time) ||
		a.added - b.added ||
		a.id.localeCompare(b.id)
	);
}
function similar(a: Photo, b: Photo) {
	let distance = 0;
	for (let i = 0; i < a.fingerprint.length; i++)
		distance += Math.abs(a.fingerprint[i] - b.fingerprint[i]);
	return distance < 13 * a.fingerprint.length;
}
// Keep every highlight. Prefer annotated memories, different days and visually distinct frames.
export function selectShots(photos: Photo[]) {
	const shots: number[] = [];
	const candidates: number[] = [];
	photos.forEach((p, i) => {
		if (p.choice === "Highlight") shots.push(i);
		else if (p.choice === "Auto") candidates.push(i);
	});
	const score = (p: Photo) =>
		Number(!!p.caption) + Number(!!p.note) + Number(!!p.activity);
	candidates.sort((a, b) => score(photos[b]) - score(photos[a]));
	const days = new Set(shots.map((i) => photos[i].date));
	for (const uniqueDay of [true, false]) {
		for (const i of candidates) {
			if (shots.length >= 10) break;
			const p = photos[i];
			if (uniqueDay && days.has(p.date)) continue;
			if (shots.some((j) => similar(photos[j], p))) continue;
			shots.push(i);
			days.add(p.date);
		}
	}
	return shots.sort((a, b) => a - b);
}

const themes = {
	"": [
		"Keeper",
		"Quiet",
		"In the|stillness",
		"A small light",
		"Where does the light go when a page is turned?",
		"At the gate, a traveler slipped a photograph under the soil. By dusk a tree had grown, with a tiny lit window in place of every leaf.",
		"What would you want to remember outside the frame?",
	],
	Exploring: [
		"Wanderer",
		"Wandering",
		"Beyond the|bend",
		"The unmarked path",
		"Look where the map folds over on itself.",
		"A path unrolled from the edge of a photograph. Beyond the last mark on the map, the traveler found a gate that opened onto another morning.",
		"Which direction would you take if you went back?",
	],
	Learning: [
		"Wizard",
		"Curious",
		"An open|question",
		"The second page",
		"A question has taken root in the margin.",
		"A question fell from the traveler’s book. Where it touched the ground, a library rose, every volume open to a different sky.",
		"Which question stayed with you?",
	],
	Creating: [
		"Bard",
		"Lyrical",
		"Made by|hand",
		"A first stroke",
		"There is a world in the space before a mark.",
		"The traveler drew a single line across an empty sky. By morning, birds had settled on it, singing the first notes of a song.",
		"What would you make if you began again?",
	],
	Gathering: [
		"Weaver",
		"Kindred",
		"Threads of|light",
		"A shared thread",
		"Follow the thread between two points of light.",
		"A thread of gold slipped from the gate. Each time the traveler passed it from one hand to the other, a new constellation appeared.",
		"What small detail would you tell someone about?",
	],
	Persevering: [
		"Knight",
		"Steadfast",
		"Still|standing",
		"An ember",
		"Even in the rain, something glows.",
		"A traveler carried one ember across a river. When the wind died away, they saw a little sun floating in the palm of their hand.",
		"What helped you take the next step?",
	],
	Planning: [
		"Strategist",
		"Watchful",
		"A quiet|design",
		"The compass",
		"Listen for the click of a needle finding north.",
		"The traveler laid out the stars on a table. As the first piece moved, the paths of a hidden garden came into view.",
		"What would you leave open to chance?",
	],
	Experimenting: [
		"Alchemist",
		"Inventive",
		"A change of|state",
		"The prism",
		"What if a beam of light contained a whole sky?",
		"The traveler mixed a drop of moonlight with a pinch of dust. For one breath the whole garden was made of glass.",
		"What would you try a little differently?",
	],
};
type Activity = Details["activity"];

// Match the score and illustration palette to the light in the selected photograph.
function lighting(photo: Photo | undefined) {
	let red = 0,
		green = 0,
		blue = 0;
	const rgb = photo?.fingerprint ?? [];
	for (let i = 0; i < rgb.length; i += 3) {
		red += rgb[i];
		green += rgb[i + 1];
		blue += rgb[i + 2];
	}
	const pixels = rgb.length / 3;
	const brightness = (red + 2 * green + blue) / (4 * pixels || 1);
	const palette =
		green > red && green > blue ? 0 : red > blue + 10 * pixels ? 2 : 1;
	const title =
		brightness < 66
			? "A quiet|glow"
			: brightness > 186
				? "In full|light"
				: ["In the|stillness", "After|light", "A little|longer"][palette];
	return { palette, title };
}

function titleFor(photo: Memory | undefined, fallback: string) {
	if (!photo) return ["Quiet", "pages"];
	const words = photo.caption.trim().split(/\s+/);
	// Preserve short captions verbatim when they fit the two lines on a cover.
	for (let i = 1; i < words.length; i++) {
		const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
		if (lines.every((line) => line.length <= 9)) return lines;
	}
	return fallback.split("|");
}
export function compose(memories: Memory[], profile: Profile): Chapter[] {
	const groups = new Map<string, Memory[]>();
	for (const p of memories) {
		const id = monthId(p);
		if (!groups.has(id)) groups.set(id, []);
		groups.get(id)?.push(p);
	}
	let base: Activity = "",
		modifier: Activity = "";
	const evidence = new Map<Activity, Set<string>>();
	const previous = new Map<Activity, string>();
	return Array.from(groups, ([id, photos]) => {
		const period = monthLabel(id);
		const shots = selectShots(photos);
		const eligible = photos.filter((p) => p.choice !== "Archive only");
		for (const p of eligible) {
			if (!p.activity || !p.date) continue;
			if (!base) base = p.activity;
			if (!evidence.has(p.activity)) evidence.set(p.activity, new Set());
			const days = evidence.get(p.activity);
			days?.add(p.date);
			if (!modifier && p.activity !== base && days?.size === 3)
				modifier = p.activity;
		}
		const cover =
			shots.find((i) => photos[i].choice === "Highlight") ?? shots[0] ?? -1;
		const focus =
			shots.find(
				(i) => photos[i].activity && photos[i].choice === "Highlight",
			) ??
			shots.find((i) => photos[i].activity) ??
			cover;
		const letterPhoto =
			shots.find(
				(i) =>
					photos[i].choice === "Highlight" &&
					(photos[i].caption || photos[i].note),
			) ??
			shots.find((i) => photos[i].caption || photos[i].note) ??
			focus;
		const subject = photos[letterPhoto];
		const activity: Activity = photos[focus]?.activity || "";
		const core = id === "undated" ? activity : base;
		const extra = id === "undated" ? "" : modifier;
		const identity = `The ${extra ? `${themes[extra][1]} ` : ""}${themes[core][0]}`;
		const [, , name, discovery, clue, fiction, question] = themes[activity];
		const light = lighting(photos[cover]);
		const { month, accent, ink, key } = samples[light.palette];
		const title = titleFor(photos[cover], activity ? name : light.title);
		const earlier =
			activity && id !== "undated" ? previous.get(activity) : undefined;
		if (activity) previous.set(activity, period);
		const echo = earlier
			? `You marked a moment in ${earlier} with the same tag, ${activity.toLowerCase()}. What has changed since then?`
			: "";
		const words = subject?.caption || subject?.note;
		const context = profile.hope || profile.values || profile.interests;
		const sentence = words
			? `You wrote “${excerpt(words, 165)}” beside this photograph. I’ve kept your words with it.`
			: `I’m sending back one frame from ${id === "undated" ? "your undated pages" : period}. Take a moment with it before you turn the page.`;
		const inscription = photos[focus]?.caption?.trim();
		const ending = subject?.note.trim();
		return {
			id,
			period,
			month,
			accent,
			ink,
			key,
			title,
			cover,
			shots,
			date: "",
			place: photoCount(photos.length),
			prompt: title.join(" "),
			photoIds: photos.map((p) => p.id),
			captions: photos.map(
				(p) => p.caption.trim() || p.activity || dateLabel(p.date),
			),
			images: photos.map((p) => p.src),
			filmLabels: photos.map((p) =>
				p.caption.trim() || p.activity ? dateLabel(p.date) : "",
			),
			labels: photos.map((p) =>
				[dateLabel(p.date), p.activity, p.choice === "Auto" ? "" : p.choice]
					.filter(Boolean)
					.join(" · "),
			),
			scenes: photos.map((p) => [
				p.caption || p.name,
				p.caption.trim() || p.activity || p.name,
				p.note,
			]),
			discoveryPhoto: focus,
			letterPhoto,
			recipient: profile.name || "traveler",
			identity,
			trait: core
				? `Your ${core.toLowerCase()} tag gave this traveler a name.${extra ? ` Three days of ${extra.toLowerCase()} added a new title.` : ""}`
				: "This traveler keeps your photographs. A tag on a dated memory will give them a calling.",
			discovery,
			clue,
			fiction:
				inscription && inscription.length <= 48
					? `Above the gate, someone had written “${inscription}”. ${fiction}`
					: fiction,
			closing: ending && ending.length <= 55 ? ending : question,
			letter: `${sentence}\n\n${echo || (context ? `You told me about “${context}”. Does it change what you see here?` : question)}`,
		};
	});
}
