import { useEffect, useRef } from "react";
import { Atmosphere } from "./Atmosphere";
import { Arrow, CTA, MonthSwitch, Star, Title, type View } from "./ui";
import { frame, number } from "./chapters";

export function Prologue({ go, stopped }: View & { stopped: boolean }) {
	useEffect(() => {
		if (stopped || matchMedia("(prefers-reduced-motion: reduce)").matches)
			return;
		const timer = setTimeout(() => go("library"), 7800);
		return () => clearTimeout(timer);
	}, [go, stopped]);
	return (
		<section className="prologue fullscreen">
			<div className="landscape" />
			<Atmosphere />
			<span className="label">Prologue &nbsp; / &nbsp; Your first chapter</span>
			<h1>
				<span>For everything you have been,</span>{" "}
				<em>and everything you have yet to become.</em>
			</h1>
			<button type="button" className="text-link" onClick={() => go("library")}>
				Continue <Arrow />
			</button>
		</section>
	);
}
export function Memories({ go, sample, chapters }: View) {
	return (
		<section className="memories page">
			<span className="label">
				Memory garden &nbsp; / &nbsp; {sample ? "Sample" : "Your photographs"}
			</span>
			<h1>
				Choose a <em>memory.</em>
			</h1>
			<p>
				{sample
					? "Step into a fictional summer in Japan. Each photograph opens a different film."
					: "Revisit a month through its photographs."}
			</p>
			<div className="prints">
				{chapters.map((ch, i) => (
					<button
						type="button"
						key={ch.id}
						onClick={() => go(ch.shots.length ? "film" : "chapter", i)}
					>
						<img
							loading="lazy"
							src={frame(ch, sample && i === 2 ? 1 : ch.cover)}
							alt={
								ch.scenes[sample && i === 2 ? 1 : ch.cover]?.[0] || ch.period
							}
						/>
						<span className="label">
							{sample ? `${ch.date} ${ch.month}` : ch.period} &nbsp; / &nbsp;{" "}
							{ch.place}
						</span>
						<span className="print-title">
							{ch.prompt} <Arrow angle={-35} />
						</span>
					</button>
				))}
			</div>
			<button type="button" className="text-link" onClick={() => go("archive")}>
				Browse the archive <Arrow />
			</button>
		</section>
	);
}

export function World({ chapters, chapter, index, go }: View) {
	return (
		<section className={`world fullscreen ${chapter.month}`}>
			<div className="landscape" />
			<Atmosphere />
			<div className="world-title">
				<div className="label">Genesis &nbsp; / &nbsp; Chronicle Gate</div>
				<MonthSwitch
					chapters={chapters}
					index={index}
					onChange={(n) => go("world", n)}
				/>
			</div>
			<button
				type="button"
				className="portal"
				onClick={() => go(chapter.shots.length ? "film" : "library")}
				aria-label="Open the Chronicle Gate"
			>
				<span />
			</button>
			<button
				type="button"
				className="side-identity"
				onClick={() => go("character")}
			>
				<img src="./art/character.jpg" alt="" />
				<span>
					<span className="label">Character</span>
					{chapter.identity}
				</span>
			</button>
			<div className="gate-cta">
				<Title chapter={chapter} />
				<div className="actions">
					<CTA
						onClick={() => go(chapter.shots.length ? "film" : "library")}
						play={!!chapter.shots.length}
					>
						{chapter.shots.length ? "Play premiere" : "Choose photos"}
					</CTA>
					<button
						type="button"
						className="text-link"
						onClick={() => go("chapter")}
					>
						Read chapter <Arrow />
					</button>
				</div>
			</div>
			<nav className="places" aria-label="Explore Genesis">
				<button type="button" onClick={() => go("memories")}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M12 22V11m0 0C3 11 4 3 4 3l5 2 3-3 3 3 5-2s1 8-8 8Zm0 10C12 14 2 14 2 14s2 7 10 7Zm0-2c0-6 10-6 10-6s-3 6-10 6Z" />
					</svg>
					Memory garden
				</button>
				<button type="button" onClick={() => go("letters")}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<rect x="2" y="5" width="20" height="14" rx="2" />
						<path d="m3 6 9 7 9-7" />
					</svg>
					Letters
				</button>
				<button type="button" onClick={() => go("discoveries")}>
					<Star />
					Discoveries
				</button>
			</nav>
		</section>
	);
}
export function Character({ chapters, sample, go, chapter, index }: View) {
	const timeline = useRef<HTMLElement>(null);
	useEffect(() => {
		const el = timeline.current;
		const item = el?.children[index];
		if (el && item instanceof HTMLElement)
			el.scrollLeft =
				item.offsetLeft -
				(el.clientWidth >= item.clientWidth * 2.9 ? item.clientWidth : 0);
	}, [index]);
	return (
		<section className="character">
			<div className="traveler" />
			<Atmosphere />
			<div className="character-copy">
				<span className="label">
					Character &nbsp; / &nbsp; {chapter.period}
				</span>
				<h1>
					The <em>{chapter.identity.slice(4)}</em>
				</h1>
				<p>
					{chapter.trait}
					{sample ? " That’s what gave this fictional traveler a name." : ""}
				</p>
				<nav ref={timeline} className="timeline" aria-label="Character history">
					{chapters.map((ch, i) => (
						<button
							type="button"
							key={ch.id}
							onClick={() => go("character", i)}
							aria-current={index === i ? "step" : undefined}
						>
							<span className="label">
								{number(i)} &nbsp; {sample ? ch.month : ch.period}
							</span>
							<span>{ch.identity.replace("The ", "")}</span>
						</button>
					))}
				</nav>
				<div className="actions">
					<CTA onClick={() => go("world")}>Enter Genesis</CTA>
					<button
						type="button"
						className="text-link"
						onClick={() => go("letters")}
					>
						Read letter <Arrow />
					</button>
				</div>
			</div>
		</section>
	);
}
