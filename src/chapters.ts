const summer = [
	{
		month: "June",
		place: "Kyoto",
		title: ["Under", "glass"],
		cover: 1,
		prompt: "An empty afternoon",
		date: "08",
		scenes: [
			[
				"A figure beneath the roof of a glasshouse",
				"I went in to get out of the heat.",
				"The greenhouse was about ten degrees hotter. I stayed anyway.",
			],
			[
				"Rain on a pair of poppies",
				"The poppies were almost transparent.",
				"I thought the streaks on the white one were tears in the petal. Up close, just water.",
			],
			[
				"A drawing of a flower on a garden bench",
				"One flower took me forty minutes.",
				"I dug the pencil out of the bottom of my bag. First drawing since February.",
			],
			[
				"Swallows over Kyoto at sunset",
				"I missed the bus by a minute.",
				"Walked up the hill instead. I counted three swallows before I lost track of which was which.",
			],
		],
		fiction:
			"There was a glass house where the clocks grew leaves. A visitor drew the smallest flower there, and for forty minutes not one hand moved.",
		discovery: "The still hour",
		clue: "A page as white as a petal. A pencil that knows how to stop a clock.",
		identity: "The Observer",
		trait: "The patience to draw a single flower.",
		closing: "I’d forgotten what an hour could hold.",
		letter:
			"You left a page blank beside the poppy. I like that about the drawing. There’s room for whatever catches your eye next.\n\nIf the pencil is still in your bag, leave it there.",
		accent: "#e6d7a5",
		ink: "#14251b",
		key: 0,
	},
	{
		month: "July",
		place: "Kamakura",
		title: ["A pocket", "of sea"],
		cover: 2,
		prompt: "A pocket of shells",
		date: "19",
		scenes: [
			[
				"Blue water from a coastal train window",
				"I took the slow train to the coast.",
				"Switched seats three times. Just past the station the whole window turned blue.",
			],
			[
				"A bicycle heading down a steep lane to the sea",
				"Every street seemed to end in water.",
				"Took the wrong turn by the hydrangeas. Followed a bicycle downhill until I could hear the waves.",
			],
			[
				"A barefoot runner crossing wet sand in the sun",
				"We left our shoes by the steps.",
				"Ren set the camera on a timer. There are eleven more shots of just the sand.",
			],
			[
				"Two shells in a palm at sundown",
				"Two shells. One for each of us.",
				"They rattled in my pocket all the way back. Even now there’s a fine line of sand in the seam.",
			],
		],
		fiction:
			"On the last train inland, a traveler heard the tide beneath the seats. In one pocket slept a shell. In the other, a whole sea was trying to get home.",
		discovery: "A borrowed tide",
		clue: "Hold a house without a door to your ear. A distant shore is still awake.",
		identity: "The Wanderer",
		trait: "A detour down an unfamiliar street to the sea.",
		closing: "Some places come home with us.",
		letter:
			"I keep thinking about the eleven pictures of empty sand. How long did the two of you stand there laughing before you tried again?\n\nI’d keep one of those, too. Just the water, and the space where you were about to be.",
		accent: "#cde7f4",
		ink: "#112533",
		key: 5,
	},
	{
		month: "August",
		place: "Tokyo",
		title: ["A little", "thunder"],
		cover: 2,
		prompt: "A table for two",
		date: "23",
		scenes: [
			[
				"A red umbrella beyond the rain-streaked glass",
				"The rain moved our plans indoors.",
				"From the café I watched for Ren’s red umbrella. Everyone in Tokyo seemed to have one.",
			],
			[
				"Two coffees and a croissant torn in half",
				"We split the last croissant.",
				"Ren asked what I’d been drawing. I showed her the poppy and she showed me a photo of her first tomato.",
			],
			[
				"A crowded lane lit by paper lanterns",
				"Then the lanterns came on.",
				"We followed the trail of paper lights to the river. My socks were wet through.",
			],
			[
				"A gold firework above the river",
				"We felt the first one in our ribs.",
				"We were mid-sentence when it happened. Neither of us can remember what we were saying.",
			],
		],
		fiction:
			"The city folded the rain into little paper suns. Two friends carried one to the river, where it opened with a sound that shook the stars loose.",
		discovery: "Shared light",
		clue: "When a hundred small suns rise, look for the one reflected in another pair of eyes.",
		identity: "The Starlit Wanderer",
		trait:
			"A summer of noticing small things, wandering and sharing them with Ren.",
		closing: "I remember who was beside me.",
		letter:
			"The sketch you made alone in June found its way to a table for two in August. I wonder what Ren remembers about that evening. The thunder over the river, perhaps. Or the tomato.\n\nOne day, ask her.",
		accent: "#fcc399",
		ink: "#29191c",
		key: -2,
	},
];
export const samples = summer.map((chapter, i) => ({
	...chapter,
	id: chapter.month.toLowerCase(),
	period: `${chapter.month} 2026`,
	images: chapter.scenes.map(
		(_, j) => `./art/${chapter.month.toLowerCase()}-${j}.jpg`,
	),
	shots: chapter.scenes.map((_, j) => j),
	photoIds: [] as string[],
	filmLabels: chapter.scenes.map(
		() => `${chapter.place} · ${chapter.date} ${chapter.month}`,
	),
	captions: chapter.scenes.map((scene) => scene[1]),
	labels: chapter.scenes.map(
		() => `${chapter.place} · ${chapter.date} ${chapter.month}`,
	),
	letterPhoto: [2, 2, 1][i],
	discoveryPhoto: [2, 3, 3][i],
	recipient: "traveler",
}));
export type Chapter = (typeof samples)[number];
export const frame = (chapter: Chapter, i = chapter.cover) =>
	chapter.images[i] || "./art/gate.jpg";
export const number = (n: number) => String(n + 1).padStart(2, "0");
