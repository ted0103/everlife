import { useEffect, useRef, useState } from "react";
import { frame, number } from "./chapters";
import { Arrow, CTA, MonthSwitch, Star, Title, type View } from "./ui";

export function Archive({ go, chapters, sample, chapter, index }: View) {
	return (
		<section className="archive page">
			<span className="label">
				{sample ? "Volume one · 2026" : "Your autobiography"}
			</span>
			<h1>
				{sample ? (
					<>
						A summer <em>in Japan.</em>
					</>
				) : (
					<>
						Chapter <em>archive.</em>
					</>
				)}
			</h1>
			<div className="spines">
				{chapters.map((ch, i) => (
					<button type="button" key={ch.id} onClick={() => go("chapter", i)}>
						<img loading="lazy" src={frame(ch)} alt="" />
						<span className="label">
							{number(i)} &nbsp; / &nbsp; {sample ? ch.month : ch.period}
						</span>
						<span className="spine-title">
							{ch.title[0]} <em>{ch.title[1]}</em>
						</span>
						<span className="label">{ch.place}</span>
						<Arrow angle={-35} />
					</button>
				))}
			</div>
			<div className="actions archive-links">
				{!sample && (
					<button
						className="text-link"
						type="button"
						onClick={() => go("library")}
					>
						Photos &amp; backups <Arrow />
					</button>
				)}
				{chapters.some((c) => c.shots.length > 0) && (
					<button
						type="button"
						className="text-link"
						onClick={() =>
							go(
								"studio",
								chapter.shots.length
									? index
									: chapters.findLastIndex((c) => c.shots.length > 0),
							)
						}
					>
						Bookmark studio <Arrow />
					</button>
				)}
			</div>
		</section>
	);
}

export function ChapterView({
	chapters,
	sample,
	chapter,
	index,
	go,
	focusId,
}: View & { focusId?: string }) {
	useEffect(() => {
		if (!focusId) return;
		const target = document.getElementById(`memory-${focusId}`);
		const id = requestAnimationFrame(() => {
			target?.focus({ preventScroll: true });
			target?.scrollIntoView({ block: "start" });
		});
		return () => cancelAnimationFrame(id);
	}, [focusId]);
	return (
		<article className="chapter">
			<section className="book-cover">
				<div className="book-info">
					<span className="label">
						Chapter {number(index)} &nbsp; / &nbsp; {chapter.period}
					</span>
					<Title chapter={chapter} />
					<div className="actions">
						<CTA
							play={!!chapter.shots.length}
							onClick={() => go(chapter.shots.length ? "film" : "library")}
						>
							{chapter.shots.length ? "Play premiere" : "Choose photos"}
						</CTA>
						<button
							type="button"
							className="text-link"
							onClick={() => go("character")}
						>
							Meet your character <Arrow />
						</button>
					</div>
				</div>
				<img
					src={frame(chapter)}
					alt={chapter.scenes[chapter.cover]?.[0] || chapter.period}
				/>
			</section>
			<section className="journal">
				<div className="section-title">
					<h2>Journal</h2>
					<span className="label">
						{chapter.place} &nbsp; · &nbsp; {chapter.date} {chapter.period}
					</span>
				</div>
				<div className="entries">
					{chapter.scenes.map(([alt, title, note], i) => (
						<figure
							id={sample ? undefined : `memory-${chapter.photoIds[i]}`}
							tabIndex={-1}
							key={chapter.photoIds[i] || title}
						>
							<img loading="lazy" alt={alt} src={frame(chapter, i)} />
							<figcaption>
								<span className="label">
									{sample ? number(i) : chapter.labels[i]}
								</span>
								<h3>{title}</h3>
								<p>{note}</p>
								{!sample && (
									<button
										className="text-link"
										type="button"
										onClick={() => go("library", index, chapter.photoIds[i])}
									>
										Edit memory <Arrow angle={-35} />
									</button>
								)}
							</figcaption>
						</figure>
					))}
				</div>
			</section>
			{chapter.shots.length > 0 && (
				<section className="fiction">
					<Star />
					<h2 className="label">Fictional chronicle</h2>
					<p>{chapter.fiction}</p>
					<div className="actions">
						<button
							type="button"
							className="text-link"
							onClick={() => go("discoveries")}
						>
							{chapter.discovery} <Arrow angle={-35} />
						</button>
						<button
							type="button"
							className="text-link"
							onClick={() => go("studio")}
						>
							Make a bookmark <Arrow angle={-35} />
						</button>
					</div>
				</section>
			)}
			<MonthSwitch
				chapters={chapters}
				index={index}
				onChange={(n) => go("chapter", n)}
			/>
		</article>
	);
}

export function Letters({ chapters, chapter, index, go }: View) {
	const [open, setOpen] = useState(false);
	return (
		<section className={`letters page ${open ? "unfolded" : ""}`}>
			<MonthSwitch
				chapters={chapters}
				filmsOnly
				index={index}
				onChange={(n) => go("letters", n)}
			/>
			{open ? (
				<article className="paper">
					<img src={frame(chapter, chapter.letterPhoto)} alt="" />
					<span className="label">
						{chapter.place} &nbsp; / &nbsp; {chapter.period}
					</span>
					<h1>Dear {chapter.recipient},</h1>
					<p>{chapter.letter}</p>
					<em>— {chapter.identity}</em>
					<button
						type="button"
						className="text-link"
						onClick={() =>
							go("chapter", index, chapter.photoIds[chapter.letterPhoto])
						}
					>
						Revisit the memory <Arrow />
					</button>
				</article>
			) : (
				<>
					<button
						className="envelope"
						type="button"
						aria-label="Open letter"
						onClick={() => setOpen(true)}
					>
						<span>
						<img src="./mark.svg" alt="" />
						</span>
					</button>
					<h1>
						A letter from <em>{chapter.identity}.</em>
					</h1>
					<button
						type="button"
						className="text-link"
						onClick={() => setOpen(true)}
					>
						Break the seal <Arrow />
					</button>
				</>
			)}
		</section>
	);
}

export function Discoveries({ chapters, chapter, go, index }: View) {
	const [revealed, reveal] = useState(false);
	return (
		<section className={`discover page ${revealed ? "revealed" : ""}`}>
			<span className="label">
				Discoveries &nbsp; / &nbsp; {chapter.period}
			</span>
			<button
				type="button"
				className="constellation"
				aria-label="Reveal discovery"
				onClick={() => reveal(!revealed)}
			>
				<img src={frame(chapter, chapter.discoveryPhoto)} alt="" />
				<svg viewBox="0 0 300 220" aria-hidden="true">
					<path
						d={
							[
								"M20 141L92 94L132 160L200 136L230 49L92 94",
								"M18 123L82 65L121 155L175 98L227 170L277 68",
								"M28 89L177 54L208 166L100 118L177 54L257 85",
							][index % 3]
						}
						markerStart="url(#light)"
						markerMid="url(#light)"
						markerEnd="url(#light)"
						fill="none"
						stroke="currentColor"
						strokeWidth="1"
					/>
					<defs>
						<marker
							id="light"
							markerWidth="16"
							markerHeight="16"
							refX="8"
							refY="8"
						>
							<path
								d="M8 0Q9 8 16 8Q9 9 8 16Q7 9 0 8Q7 7 8 0Z"
								fill="#fff5cb"
							/>
						</marker>
					</defs>
				</svg>
			</button>
			<h1>{revealed ? chapter.discovery : <em>{chapter.clue}</em>}</h1>
			{revealed && chapter.photoIds.length > 0 && (
				<span className="label">{chapter.labels[chapter.discoveryPhoto]}</span>
			)}
			<button
				type="button"
				className="text-link"
				onClick={() =>
					revealed
						? go("chapter", index, chapter.photoIds[chapter.discoveryPhoto])
						: reveal(true)
				}
			>
				{revealed ? "See the memory" : "Reveal discovery"} <Arrow />
			</button>
			<MonthSwitch
				chapters={chapters}
				filmsOnly
				index={index}
				onChange={(n) => go("discoveries", n)}
			/>
		</section>
	);
}

export function Studio({ sample, chapters, chapter, index, go }: View) {
	const ref = useRef<HTMLCanvasElement>(null);
	const [selected, setPhoto] = useState(chapter.cover);
	const photo = chapter.shots.includes(selected) ? selected : chapter.cover;
	const [ready, setReady] = useState(false);
	const [error, setError] = useState(false);
	useEffect(() => {
		let active = true;
		const canvas = ref.current;
		const ctx = canvas?.getContext("2d");
		if (!canvas || !ctx) {
			setError(true);
			return;
		}
		const img = new Image();
		img.src = frame(chapter, photo);
		setReady(false);
		setError(false);
		Promise.all([
			img.decode(),
			document.fonts.load("italic 140px Instrument"),
			document.fonts.load("140px Instrument"),
			document.fonts.load("500 24px Sans"),
		])
			.then(() => {
				if (!active) return;
				const scale = Math.max(
					canvas.width / img.width,
					canvas.height / img.height,
				);
				const w = img.width * scale,
					h = img.height * scale;
				const focus =
					sample && chapter.month === "July" && photo === 2 ? 0.68 : 0.5;
				ctx.drawImage(
					img,
					(canvas.width - w) * focus,
					(canvas.height - h) / 2,
					w,
					h,
				);
				const shade = ctx.createLinearGradient(0, 0, 0, canvas.height);
				shade.addColorStop(0, "#090e1680");
				shade.addColorStop(0.4, "#090e1605");
				shade.addColorStop(1, chapter.ink);
				ctx.fillStyle = shade;
				ctx.fillRect(0, 0, canvas.width, canvas.height);
				ctx.fillStyle = "#fff9ed";
				ctx.textAlign = "center";
				ctx.font = "500 24px Sans";
				ctx.letterSpacing = "5px";
				ctx.fillText("EVERLIFE     ✧     VOL. 01", 450, 98);
				ctx.fillText(
					`${chapter.place.toUpperCase()}   /   ${chapter.period.toUpperCase()}`,
					450,
					1490,
				);
				ctx.letterSpacing = "-3px";
				ctx.font = "164px Instrument";
				ctx.fillText(chapter.title[0], 450, 1120, 800);
				ctx.font = "italic 190px Instrument";
				ctx.fillText(chapter.title[1], 450, 1280, 800);
				ctx.strokeStyle = "#fff9ed90";
				ctx.lineWidth = 2;
				ctx.strokeRect(33, 33, 834, 1534);
				setReady(true);
			})
			.catch(() => {
				if (active) setError(true);
			});
		return () => {
			active = false;
		};
	}, [chapter, photo, sample]);
	function download() {
		const a = document.createElement("a");
		if (!ref.current) return;
		a.href = ref.current.toDataURL("image/png");
		a.download = `Everlife-${chapter.id}.png`;
		a.click();
	}
	return (
		<section className="studio page">
			<canvas
				key={photo}
				width="900"
				height="1600"
				ref={ref}
				aria-label={`Bookmark preview, ${chapter.title.join(" ")}`}
			/>
			<div>
				<span className="label">Collectibles &nbsp; / &nbsp; 9 × 16</span>
				<h1>
					Bookmark <em>studio.</em>
				</h1>
				<MonthSwitch
					chapters={chapters}
					filmsOnly
					index={index}
					onChange={(n) => go("studio", n)}
				/>
				<div className="choices">
					{chapter.shots.map((i) => (
						<button
							type="button"
							key={chapter.photoIds[i] || chapter.images[i]}
							aria-pressed={photo === i}
							onClick={() => setPhoto(i)}
						>
							<img src={frame(chapter, i)} alt={chapter.scenes[i][0]} />
						</button>
					))}
				</div>
				{error ? (
					<p role="alert">Preview unavailable. Choose another photograph.</p>
				) : (
					<button
						type="button"
						className="cta"
						onClick={download}
						disabled={!ready}
					>
						Save PNG <Arrow angle={90} />
					</button>
				)}
			</div>
		</section>
	);
}
