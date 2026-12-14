import { useEffect, useEffectEvent, useRef, useState } from "react";

// A glass bell with two lighter notes that spread across the stereo field.
function makeChime(audio: AudioContext, output: AudioNode) {
	const chime = audio.createBuffer(2, audio.sampleRate * 0.6, audio.sampleRate);
	const left = chime.getChannelData(0);
	const right = chime.getChannelData(1);
	function bell(t: number, hz: number, decay: number) {
		if (t <= 0) return 0;
		const phase = 2 * Math.PI * hz * t;
		const tone = Math.sin(phase) + 0.22 * Math.sin(phase * 2.007);
		return tone * Math.min(1, t / 0.003) * Math.exp(-decay * t);
	}
	for (let i = 0; i < chime.length; i++) {
		const t = i / audio.sampleRate;
		const strike = 0.078 * bell(t, 880, 16);
		const fifth = 0.033 * bell(t - 0.042, 1320, 13);
		const octave = 0.019 * bell(t - 0.094, 1760, 12);
		left[i] = strike + fifth + 0.55 * octave;
		right[i] = strike + 0.55 * fifth + octave;
	}
	let note = 0;
	return (melody: number[]) => {
		const midi = melody[note++ % melody.length];
		const source = audio.createBufferSource();
		source.buffer = chime;
		source.playbackRate.value = 2 ** ((midi - 81) / 12);
		source.connect(output);
		source.start();
	};
}

function resume(audio: AudioContext) {
	if (audio.state !== "running" && !document.hidden) {
		// A browser may defer playback until a gesture, or reject it if muted first.
		void audio.resume().catch(() => {});
	}
}

// A slow chord cycle with a felt bell melody and filtered wind.
export function useScore(transpose: number, hidden: boolean) {
	const [enabled, setEnabled] = useState(true);
	const context = useRef<AudioContext | null>(null);
	const currentKey = useEffectEvent(() => transpose);

	useEffect(() => {
		if (!enabled) return;
		const unmuting = !!context.current;
		const audio = context.current ?? new AudioContext();
		context.current = audio;
		const master = audio.createGain();
		master.connect(audio.destination);
		const chime = makeChime(audio, master);
		const out = audio.createGain();
		out.gain.value = 0;
		out.gain.linearRampToValueAtTime(0.36, audio.currentTime + 0.8);
		out.connect(master);
		const wind = audio.createBufferSource();
		wind.buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
		const samples = wind.buffer.getChannelData(0);
		for (let i = 0; i < samples.length; i++)
			samples[i] = (Math.random() - 0.5) * 0.24;
		const filter = audio.createBiquadFilter();
		filter.frequency.value = 540;
		wind.loop = true;
		wind.connect(filter).connect(out);
		wind.start();
		function note(
			midi: number,
			when: number,
			length: number,
			volume: number,
			attack: number,
		) {
			const osc = audio.createOscillator(),
				level = audio.createGain();
			osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
			level.gain.value = 0;
			level.gain.setValueAtTime(0, when);
			level.gain.linearRampToValueAtTime(volume, when + attack);
			level.gain.exponentialRampToValueAtTime(0.0001, when + length);
			osc.connect(level).connect(out);
			osc.start(when);
			osc.stop(when + length);
		}
		const chords = [
			[50, 57, 64, 66, 81, 78, 76],
			[45, 52, 59, 61, 76, 73, 71],
			[47, 54, 62, 66, 74, 78, 81],
			[43, 50, 59, 62, 83, 81, 74],
		];
		let bar = 0;
		let next = audio.currentTime;
		let melody: number[] = [];
		function play() {
			// The audio clock pauses with the tab. Change keys only between bars.
			if (next > audio.currentTime + 1) return;
			const time = Math.max(next, audio.currentTime + 0.04);
			next = time + 6;
			const key = currentKey();
			const chord = chords[bar++ % chords.length].map((pitch) => pitch + key);
			melody = chord.slice(4);
			chord.slice(0, 4).forEach((pitch, i) => {
				note(pitch, time + i * 0.19, 12, 0.064, 2.7);
			});
			melody.forEach((pitch, i) => {
				const at = time + [0.03, 1.65, 3.9][i];
				note(pitch, at, 5, 0.043, 0.018);
				note(pitch + 12, at, 1.6, 0.009, 0.01);
				note(pitch, at + 0.51, 3, 0.012, 0.08);
			});
		}
		play();
		const id = setInterval(play, 1000);
		if (unmuting) chime(melody);

		function interact(event: Event) {
			const target = event.target;
			if (!(target instanceof Element) || target.closest(".audio")) return;
			resume(audio);
			if (
				event.type === "click" &&
				target.closest(
					"button:enabled, input[type=checkbox]:enabled, input[type=radio]:enabled",
				)
			)
				chime(melody);
		}
		const gestures = ["pointerdown", "touchend", "keydown", "click"];
		for (const event of gestures)
			document.addEventListener(event, interact, true);
		return () => {
			context.current = null;
			for (const event of gestures)
				document.removeEventListener(event, interact, true);
			clearInterval(id);
			master.gain.setTargetAtTime(0, audio.currentTime, 0.025);
			setTimeout(() => void audio.close(), 300);
		};
	}, [enabled]);

	useEffect(() => {
		const audio = context.current;
		if (!audio) return;
		if (hidden) void audio.suspend();
		else resume(audio);
	}, [hidden]);

	function toggleSound() {
		// Create the context inside the gesture on browsers that require it.
		if (!enabled) {
			context.current = new AudioContext();
			resume(context.current);
		}
		setEnabled(!enabled);
	}
	return [enabled, toggleSound] as const;
}
