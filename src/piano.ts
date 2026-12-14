// Morning in the Garden. Each pair is one bar of left and right hand
// eighth notes in MIDI pitches. Zero leaves space for the piano to ring.
// biome-ignore format: Keep the two hands together on one line per bar.
const music: [number[], number[]][] = [
	[[48, 55, 64, 0, 60, 0, 55], [67, 0, 72, 74, 76, 0, 0, 79]],
	[[47, 55, 62, 0, 67, 0, 62], [74, 0, 0, 0, 72, 0, 69, 67]],
	[[45, 52, 60, 0, 55, 0, 60], [69, 0, 72, 0, 76, 0, 72, 69]],
	[[43, 55, 60, 0, 64], [67, 0, 0, 0, 0, 64, 67]],
	[[53, 60, 65, 0, 57, 0, 60], [69, 0, 72, 0, 74, 76, 74]],
	[[52, 55, 60, 0, 64], [72, 0, 0, 67, 0, 69, 67, 64]],
	[[43, 50, 57, 0, 59, 0, 62], [62, 0, 67, 69, 74, 0, 72, 74]],
	[[48, 55, 64, 0, 67], [72]],

	[[53, 60, 64, 0, 57, 0, 60], [0, 69, 72, 76, 79, 0, 76]],
	[[55, 62, 67, 0, 59], [74, 0, 0, 72, 74, 0, 76, 79]],
	[[52, 59, 64, 0, 67, 0, 59], [76, 0, 74, 0, 0, 67, 72]],
	[[45, 52, 60, 0, 64], [69, 0, 0, 0, 0, 72, 74, 76]],
	[[53, 60, 69, 0, 65, 0, 60], [79, 0, 0, 76, 74, 0, 72]],
	[[48, 55, 64, 0, 60, 0, 55], [76, 0, 72, 0, 69, 67, 64]],
	[[50, 57, 60, 0, 65], [69, 0, 67, 0, 62, 0, 64, 67]],
	[[43, 50, 57, 0, 59, 0, 62], [67, 0, 0, 0, 0, 0, 0, 62]],

	[[48, 55, 64, 0, 60], [67, 0, 72, 74, 76, 0, 79]],
	[[47, 55, 62, 0, 67], [74, 0, 0, 76, 74, 72, 69, 67]],
	[[45, 52, 60, 0, 64, 0, 67], [69, 0, 72, 0, 76, 0, 79]],
	[[43, 55, 60, 0, 64], [76, 0, 74, 72, 0, 0, 67]],
	[[53, 60, 65, 0, 57], [69, 0, 72, 74, 76, 0, 72]],
	[[52, 55, 60, 0, 64], [67, 0, 0, 64, 0, 67, 69]],
	[[43, 50, 57, 0, 59], [72, 0, 69, 67, 62, 0, 67]],
	[[48, 55, 64, 0, 67], [72]],
];

// The recording holds four seconds per key, F#2 to C6 in minor thirds.
function strike(
	output: AudioNode,
	keys: AudioBuffer,
	pitch: number,
	start: number,
	release: number,
	strength: number,
) {
	const slot = Math.round((pitch - 42) / 3);
	const rate = 2 ** ((pitch - (42 + slot * 3)) / 12);
	const end = Math.min(release, start + 3.94 / rate);
	const note = output.context.createBufferSource();
	note.buffer = keys;
	note.playbackRate.value = rate;
	const volume = output.context.createGain();
	volume.gain.setValueAtTime(strength, start);
	volume.gain.setValueAtTime(strength, end - 0.58);
	volume.gain.linearRampToValueAtTime(0, end);
	note.connect(volume).connect(output);
	note.start(start, slot * 4);
	note.stop(end);
}

export function startPiano(
	output: AudioNode,
	keys: AudioBuffer,
	currentKey: () => number,
	onChord: (notes: number[]) => void,
) {
	const audio = output.context;
	let bar = 0;
	let next = 0;
	function play() {
		// The audio clock pauses with the tab. Change keys only between bars.
		if (next > audio.currentTime + 0.55) return;
		const time = Math.max(next, audio.currentTime + 0.04);
		const key = currentKey();
		const [left, right] = music[bar];
		// Ease into each cadence and let the melody sit just behind the bass.
		const step = [0.475, 0.46, 0.455, 0.49, 0.47, 0.46, 0.48, 0.51][bar % 8];
		next = time + 8 * step;
		const dynamics = bar < 8 ? 0.94 : bar < 16 ? 1 : 0.9;
		for (const hand of [left, right]) {
			hand.forEach((pitch, i) => {
				if (!pitch) return;
				const beat = time + i * step + (i % 2 ? 0.019 : 0);
				const at = hand === left ? beat : beat + (i % 4 ? 0.015 : 0.034);
				const accent = [1, 0.72, 0.85, 0.74, 0.92, 0.77, 0.81, 0.63][i];
				const gain = hand === left ? 0.205 : 0.41;
				strike(
					output,
					keys,
					pitch + key,
					at,
					next + 0.5,
					gain * accent * dynamics,
				);
			});
		}
		onChord(left.filter(Boolean).map((pitch) => 72 + ((pitch + key) % 12)));
		bar = (bar + 1) % music.length;
	}
	play();
	return window.setInterval(play, 400);
}
