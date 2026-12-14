import { useEffect, useEffectEvent, useRef, useState } from "react";
import pianoUrl from "./piano.mp3";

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
		const session = new AbortController();
		const { signal } = session;
		let melody = [79, 72, 76];
		if (unmuting) chime(melody);

		async function playMusic() {
			const [{ startPiano }, response] = await Promise.all([
				import("./piano"),
				fetch(pianoUrl, { signal }),
			]);
			if (!response.ok)
				throw new Error(`Piano unavailable (${response.status})`);
			const keys = await audio.decodeAudioData(await response.arrayBuffer());
			if (signal.aborted) return;
			const timer = startPiano(
				master,
				keys,
				() => currentKey(),
				(notes) => {
					melody = notes;
				},
			);
			signal.addEventListener("abort", () => window.clearInterval(timer));
		}
		playMusic().catch((error) => {
			if (!signal.aborted) console.warn("Could not play the piano", error);
		});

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
			document.addEventListener(event, interact, { capture: true, signal });
		return () => {
			context.current = null;
			session.abort();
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
