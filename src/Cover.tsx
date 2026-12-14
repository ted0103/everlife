import { useEffect, useRef, useState } from "react";
import { Atmosphere } from "./Atmosphere";
import { Arrow, CTA, Star, type View } from "./ui";
import { samples, frame, number } from "./chapters";

export function Cover({
	go,
	jump,
	chapter,
	chapters,
}: View & { jump: (index: number, instant?: boolean) => void }) {
	const personal = !!chapters.length;
	const film =
		chapter.shots.length && personal
			? chapter
			: chapters.findLast((ch) => ch.shots.length);
	const frames = personal
		? chapters.flatMap((ch) => ch.shots.map((i) => frame(ch, i))).slice(-4)
		: [
				frame(samples[0], 0),
				frame(samples[1], 0),
				frame(samples[2], 0),
				frame(samples[1], 2),
			];
	const scroller = useRef<HTMLDivElement>(null);
	const [active, setActive] = useState(0);
	useEffect(() => {
		const el = scroller.current;
		if (!el) return;
		const scroll = () => {
			const fraction = el.scrollTop / el.clientHeight;
			setActive(Math.round(Math.max(0, Math.min(2, fraction))));
			el.style.setProperty("--travel", String(fraction));
		};
		scroll();
		const key = (e: KeyboardEvent) => {
			if (document.querySelector("dialog[open]")) return;
			const step = ["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)
				? 1
				: ["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)
					? -1
					: 0;
			if (step) {
				e.preventDefault();
				jump(Math.round(el.scrollTop / el.clientHeight) + step, true);
			}
		};
		el.addEventListener("scroll", scroll);
		window.addEventListener("resize", scroll);
		window.addEventListener("keydown", key);
		return () => {
			el.removeEventListener("scroll", scroll);
			window.removeEventListener("resize", scroll);
			window.removeEventListener("keydown", key);
		};
	}, [jump]);
	return (
		<>
			<div className="cover" ref={scroller}>
				<section className="garden">
					<div className="landscape" />
					<Atmosphere garden />
					<div className="invitation">
						<div className="ornament">
							<Star />
							<Star />
							<Star />
						</div>
						<h1>
							<span>A universe</span> <em>shaped by you.</em>
						</h1>
						<CTA onClick={() => go(personal ? "world" : "prologue")}>
							{personal ? "Return to your world" : "Begin your story"}
						</CTA>
					</div>
				</section>
				<section className={`synopsis ${active === 1 ? "in-view" : ""}`}>
					<div className="reel-pictures" aria-hidden="true">
						{frames.map((src) => (
							<img key={src} src={src} alt="" />
						))}
					</div>
					<div className="synopsis-copy">
						<span className="label">The monthly chronicle</span>
						<h2>
							Your life,
							<br />
							<em>in chapters.</em>
						</h2>
						<p>
							{personal
								? film
									? `Return to ${film.period}. Your photographs and reflections, gathered into one short film.`
									: "Choose a memory to include in your next film."
								: "A train window. A pocket full of shells. See one summer day become a short film."}
						</p>
						<CTA
							play
							onClick={() =>
								personal
									? film
										? go("film", film.id)
										: go("library")
									: go("film", "july")
							}
						>
							{personal
								? film
									? "Play premiere"
									: "Choose photos"
								: "Watch sample film"}
						</CTA>
					</div>
				</section>
				<section className={`meet ${active === 2 ? "in-view" : ""}`}>
					<div className="traveler" />
					<Atmosphere />
					<div className="synopsis-copy">
						<span className="label">The character</span>
						<h2>
							Someone
							<br />
							<em>takes shape.</em>
						</h2>
						<p>
							From the things you notice and the paths you take, a companion
							emerges.
						</p>
						<CTA
							onClick={() => go("character", personal ? chapter.id : "august")}
						>
							{personal ? "Meet your character" : "Meet a sample character"}
						</CTA>
					</div>
				</section>
			</div>
			<div className="cover-foot">
				<nav aria-label="Cover scenes">
					<span>{number(active)}</span>
					{["The garden", "Monthly chronicle", "The character"].map(
						(label, i) => (
							<button
								type="button"
								key={label}
								aria-label={label}
								onClick={() => jump(i)}
								aria-current={active === i ? "step" : undefined}
							/>
						),
					)}
					<span>03</span>
				</nav>
				<button
					type="button"
					className="scroll-link"
					onClick={() => jump(active === 2 ? 0 : active + 1)}
				>
					{active === 2 ? "Back to top" : "Scroll to explore"}
					<Arrow angle={active === 2 ? -90 : 90} />
				</button>
				<button
					type="button"
					className="text-link"
					onClick={() => (personal ? go("archive") : go("memories", "july"))}
				>
					{personal ? "Open archive" : "Explore sample"} <Arrow angle={-45} />
				</button>
			</div>
		</>
	);
}
