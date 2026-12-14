import {
	useCallback,
	useEffect,
	useEffectEvent,
	useMemo,
	useRef,
	useState,
	type CSSProperties,
} from "react";
import { excerpt } from "./story";
import { frame, number } from "./chapters";
import { Arrow, CTA, Play, Star, Title, type View } from "./ui";

const clock = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export function Film({
	sample,
	chapter,
	index,
	go,
	stopped,
	paused,
	pause,
}: View & {
	stopped: boolean;
	paused: boolean;
	pause: (value: boolean) => void;
}) {
	const count = chapter.shots.length;
	const cuts = useMemo(() => {
		let time = 6;
		const starts = [0, time];
		chapter.shots.forEach((i, j) => {
			time +=
				7 +
				Number(j === count - 1) +
				(sample ? 0 : Math.min(3, Math.floor(chapter.captions[i].length / 28)));
			starts.push(time);
		});
		return [...starts, time + 7, time + 14];
	}, [chapter, sample, count]);
	const duration = cuts[cuts.length - 1];
	const [time, setTime] = useState(0);
	const [outgoing, setOutgoing] = useState<{
		shot: number;
		time: number;
	} | null>(null);
	const [still, setStill] = useState(
		matchMedia("(prefers-reduced-motion: reduce)").matches,
	);
	const cursor = useRef(0);
	const finished = time >= duration;
	const running = !paused && !stopped && !finished && !still;
	const shot = cuts.findLastIndex((value) => time >= value);
	const seek = useCallback(
		(value: number, dissolve = false) => {
			const next = Math.max(0, Math.min(duration, value));
			// Retain only the last frame while the next one appears. Scrubbing stays immediate.
			if (!dissolve) setOutgoing(null);
			else if (
				next >= cuts[shot + 1] &&
				!matchMedia("(prefers-reduced-motion: reduce)").matches
			) {
				setOutgoing({ shot, time: cursor.current });
			}
			cursor.current = next;
			setTime(next);
		},
		[cuts, duration, shot],
	);
	function toggle() {
		if (finished) seek(0);
		setStill(false);
		pause(running);
	}
	useEffect(() => {
		if (still || finished) pause(true);
		if (!running) return;
		let start = performance.now();
		const id = setInterval(() => {
			const now = performance.now();
			seek(cursor.current + (now - start) / 1000, true);
			start = now;
		}, 40);
		return () => clearInterval(id);
	}, [running, still, finished, pause, seek]);
	const key = useEffectEvent((e: KeyboardEvent) => {
		if (stopped || e.target instanceof HTMLInputElement) return;
		if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
			e.preventDefault();
			toggle();
		}
		if (e.key === "ArrowRight") seek(cuts[Math.min(shot + 1, cuts.length - 1)]);
		if (e.key === "ArrowLeft") seek(cuts[Math.max(shot - 1, 0)]);
	});
	useEffect(() => {
		const handle = (e: KeyboardEvent) => key(e);
		window.addEventListener("keydown", handle);
		return () => window.removeEventListener("keydown", handle);
	}, []);
	function renderScene(shot: number, at: number, leaving = false) {
		const scene = chapter.shots[shot - 1];
		const memory = chapter.scenes[scene];
		const layout =
			shot === 0 ? 0 : shot <= count ? 1 + ((shot - 1) % 4) : 4 + shot - count;
		const rate = (at - cuts[shot]) / (cuts[shot + 1] - cuts[shot] || 1);
		return (
			<div
				className={`screen cut-${layout}${leaving ? " dissolving" : ""}`}
				key={shot}
				style={{ "--rate": rate } as CSSProperties}
				inert={leaving}
				onAnimationEnd={(e) => {
					if (leaving && e.target === e.currentTarget) setOutgoing(null);
				}}
			>
				{memory ? (
					<>
						<img
							className="still"
							src={frame(chapter, scene)}
							alt={memory[0]}
						/>
						<div className="subtitle">
							<span className="label">
								{chapter.filmLabels[scene] || `Memory ${number(shot - 1)}`}
							</span>
							<h2>
								{sample ? memory[1] : excerpt(chapter.captions[scene], 64)}
							</h2>
						</div>
					</>
				) : shot === 0 ? (
					<>
						<img className="still" src={frame(chapter)} alt="" />
						<div className="slate">
							<span className="label">
								{sample ? "A summer in Japan" : "My chronicle"} &nbsp; · &nbsp;
								Chapter {number(index)}
							</span>
							<Title chapter={chapter} />
							<svg aria-hidden="true" className="orbit" viewBox="0 0 600 250">
								<ellipse
									cx="300"
									cy="125"
									rx="290"
									ry="78"
									transform="rotate(-14 300 125)"
									pathLength="1"
								/>
								<path
									d="M523 7Q523 23 539 23Q523 23 523 39Q523 23 507 23Q523 23 523 7Z"
									fill="currentColor"
								/>
							</svg>
							<span className="label">{chapter.period}</span>
						</div>
					</>
				) : layout === 5 ? (
					<div className="slate">
						<Star />
						<span className="label">Discovery</span>
						<h2>{chapter.discovery}</h2>
						<p>{chapter.clue}</p>
					</div>
				) : layout === 6 ? (
					<>
						<img
							className="still"
							src={frame(chapter, chapter.shots[count - 1])}
							alt=""
						/>
						<div className="slate">
							<h2>
								<em>{chapter.closing}</em>
							</h2>
						</div>
					</>
				) : (
					<div className="slate credits">
						<span className="label">End of chapter {number(index)}</span>
						<Title chapter={chapter} />
						<div className="actions">
							<CTA onClick={() => go("chapter")}>Read chapter</CTA>
							<button
								type="button"
								className="text-link"
								onClick={() => go("character")}
							>
								Meet your character <Arrow />
							</button>
						</div>
					</div>
				)}
			</div>
		);
	}
	return (
		<section
			style={{ "--progress": `${(time / duration) * 100}%` } as CSSProperties}
			className={`film fullscreen ${chapter.month}${running ? "" : " paused"}`}
		>
			{outgoing && renderScene(outgoing.shot, outgoing.time, true)}
			{renderScene(shot, time)}
			<div className="player">
				<div className="track">
					<input
						aria-label="Premiere position"
						aria-valuetext={clock(time)}
						type="range"
						value={time}
						min="0"
						max={duration}
						step=".1"
						onChange={(e) => seek(e.target.valueAsNumber)}
					/>
					{cuts.slice(1, -1).map((v) => (
						<i style={{ left: `${(v / duration) * 100}%` }} key={v} />
					))}
				</div>
				<div className="controls">
					<button type="button" className="text-link" onClick={toggle}>
						{running ? <span className="pause-icon" /> : <Play />}
						{finished ? "Replay" : running ? "Pause" : "Play"}
					</button>
					<span className="time">
						{clock(time)} &nbsp; / &nbsp; {clock(duration)}
					</span>
					{!finished && (
						<button
							type="button"
							aria-label="Next scene"
							onClick={(event) => seek(cuts[shot + 1], event.detail > 0)}
						>
							<svg
								width="18"
								height="16"
								viewBox="0 0 18 16"
								aria-hidden="true"
							>
								<path
									fill="currentColor"
									d="M2 1 L13 8 L2 15 Z M14 1 H16 V15 H14Z"
								/>
							</svg>
						</button>
					)}
					<button
						type="button"
						className="text-link"
						onClick={() => go(finished ? "world" : "chapter")}
					>
						{finished ? "Return to world" : "Read chapter"} <Arrow />
					</button>
				</div>
			</div>
		</section>
	);
}
