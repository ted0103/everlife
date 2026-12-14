import { useEffect, useRef, type ReactNode } from "react";
import { frame, number, type Chapter } from "./chapters";
export const pages = [
	"home",
	"library",
	"prologue",
	"memories",
	"world",
	"film",
	"chapter",
	"archive",
	"character",
	"letters",
	"discoveries",
	"studio",
] as const;
export type Page = (typeof pages)[number];
export type Go = (
	page: Page,
	index?: number | string,
	photoId?: string,
) => void;
export type View = {
	go: Go;
	chapter: Chapter;
	chapters: Chapter[];
	sample: boolean;
	index: number;
};
export function Arrow({ angle = 0 }: { angle?: number }) {
	return (
		<svg
			className="arrow"
			style={{ rotate: `${angle}deg` }}
			viewBox="0 0 28 18"
			width="26"
			height="18"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.3"
			aria-hidden="true"
		>
			<path d="M1 9H26M18 1L26 9L18 17" />
		</svg>
	);
}
export function Star() {
	return (
		<svg
			viewBox="0 0 32 32"
			width="24"
			height="24"
			fill="currentColor"
			aria-hidden="true"
		>
			<path d="M16 0C17 13 19 15 32 16C19 17 17 19 16 32C15 19 13 17 0 16C13 15 15 13 16 0" />
		</svg>
	);
}
export function Play() {
	return (
		<svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
			<path fill="currentColor" d="M2 1.5L15 9 2 16.5z" />
		</svg>
	);
}
export function CTA({
	children,
	onClick,
	play = false,
}: {
	children: ReactNode;
	onClick: () => void;
	play?: boolean;
}) {
	return (
		<button type="button" className="cta" onClick={onClick}>
			{play && <Play />}
			{children}
			{!play && <Arrow />}
		</button>
	);
}
export function Title({ chapter }: { chapter: Chapter }) {
	return (
		<h1>
			{chapter.title[0]} <em>{chapter.title[1]}</em>
		</h1>
	);
}
export function MonthSwitch({
	chapters,
	filmsOnly = false,
	index,
	onChange,
}: {
	chapters: Chapter[];
	filmsOnly?: boolean;
	index: number;
	onChange: (n: number) => void;
}) {
	const options = chapters
		.map((_, i) => i)
		.filter((i) => !filmsOnly || chapters[i].shots.length);
	const position = options.indexOf(index);
	return (
		<div className="switcher" data-single={options.length === 1}>
			<button
				type="button"
				aria-label="Previous month"
				onClick={() =>
					onChange(options[(position + options.length - 1) % options.length])
				}
			>
				<Arrow angle={180} />
			</button>
			<span className="label" aria-live="polite">
				{chapters[index].period}
			</span>
			<button
				type="button"
				aria-label="Next month"
				onClick={() => onChange(options[(position + 1) % options.length])}
			>
				<Arrow />
			</button>
		</div>
	);
}
const destinations: [Page, string, string?][] = [
	["world", "My world"],
	["archive", "Chapter archive"],
	["memories", "Memory garden"],
	["character", "Character"],
	["letters", "Letters"],
	["discoveries", "Discoveries"],
	["studio", "Bookmark studio"],
];
export function Menu({
	chapters,
	sample,
	go,
	index,
	chapter,
	close,
	page,
}: View & { close: () => void; page: Page }) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const dialog = ref.current;
		if (!dialog) return;
		dialog.showModal();
		return () => dialog.close();
	}, []);
	return (
		<dialog
			className="menu"
			aria-label="Explore Everlife"
			ref={ref}
			onCancel={close}
		>
			<div className="menu-top">
				<span className="label">
					Everlife &nbsp; / &nbsp; {sample ? "Fictional sample" : "My archive"}
				</span>
				<button className="text-link" type="button" onClick={close}>
					Close <span className="cross" />
				</button>
			</div>
			<div className="menu-body">
				<nav>
					{(
						[
							["library", sample ? "Use my photos" : "My photos"],
							...(chapters.length
								? destinations
								: [
										["prologue", "Prologue"],
										["memories", "Sample memories", "july"],
										["world", "Sample world", "august"],
									]),
						] as [Page, string, string?][]
					).map(([key, label, period], i) => (
						<button
							style={{ animationDelay: `${i * 16}ms` }}
							aria-current={page === key ? "page" : undefined}
							key={key}
							type="button"
							onClick={() => go(key, period)}
						>
							<span className="label">{number(i)}</span>
							{label}
							<Arrow angle={-35} />
						</button>
					))}
				</nav>
				<button
					type="button"
					className="menu-feature"
					onClick={() =>
						chapters.length
							? go(chapter.shots.length ? "film" : "chapter")
							: go("film", "august")
					}
				>
					<img src={frame(chapter)} alt="" />
					<span className="label">
						{chapters.length
							? `Chapter ${number(index)} · ${chapter.period}`
							: "A fictional summer in Japan"}
					</span>
					<strong>{chapter.title.join(" ")}</strong>
					<span className="text-link">
						<Play />{" "}
						{chapters.length
							? chapter.shots.length
								? "Play premiere"
								: "Read chapter"
							: "Watch sample film"}
					</span>
				</button>
			</div>
			<div className="menu-end">
				<button type="button" className="text-link" onClick={() => go("home")}>
					<Arrow angle={180} /> Back to cover
				</button>
				{sample ? (
					<p>This sample follows a fictional summer in Japan.</p>
				) : (
					<button
						type="button"
						className="text-link"
						onClick={() => go("memories", "july")}
					>
						Explore sample <Arrow angle={-35} />
					</button>
				)}
			</div>
		</dialog>
	);
}
