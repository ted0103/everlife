import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { samples } from "./chapters";
import { useLibrary } from "./storage";
import { LibraryView } from "./Library";
import { pages, Menu, Arrow, type Go } from "./ui";
import { Cover } from "./Cover";
import { Film } from "./Film";
import { Prologue, Memories, World, Character } from "./World";
import { Archive, ChapterView, Letters, Discoveries, Studio } from "./Book";
import { useScroll } from "./useScroll";
import { useScore } from "./score";
import "./style.css";
import "./journey.css";
import "./book.css";
import "./library.css";

const views = {
	home: Cover,
	library: LibraryView,
	prologue: Prologue,
	memories: Memories,
	world: World,
	character: Character,
	film: Film,
	archive: Archive,
	chapter: ChapterView,
	letters: Letters,
	discoveries: Discoveries,
	studio: Studio,
};
function readRoute() {
	const [slug, id, photo] = location.hash.slice(1).split("/");
	const page = pages.find((p) => p === slug) ?? "home";
	const sample =
		page !== "home" && page !== "library" && samples.some((c) => c.id === id);
	return { page, id, photo, sample };
}
function App() {
	const library = useLibrary();
	const [{ page: requested, id, photo, sample }, route] = useState(readRoute);
	const chapters = sample ? samples : library.chapters;
	const [editingMonth, editing] = useState("");
	const current = requested === "library" && editingMonth ? editingMonth : id;
	const selected = chapters.findIndex((c) => c.id === current);
	const latest = chapters.findLastIndex((c) => c.id !== "undated");
	const index = selected >= 0 ? selected : Math.max(0, latest);
	const chapter = chapters[index] ?? samples[2];
	const empty = !chapters.length;
	const page =
		empty && requested !== "home" && requested !== "prologue"
			? "library"
			: !chapter.shots.length &&
					["film", "studio", "discoveries", "letters"].includes(requested)
				? "library"
				: requested;
	// Settle incomplete links before the first import changes the available pages.
	useEffect(() => {
		if (library.ready && page !== requested) {
			const next = id ? `library/${id}` : "library";
			history.replaceState(null, "", `#${next}`);
			route(readRoute());
		}
	}, [page, requested, id, library.ready]);
	const [menu, showMenu] = useState(false);
	const [hidden, hide] = useState(document.hidden);
	const [paused, pause] = useState(false);

	const cover = page === "home";
	const jump = useScroll(page);
	const isFilm = page === "film";
	const stopped = hidden || menu;
	const [audio, toggleSound] = useScore(cover ? 0 : chapter.key, hidden);
	useEffect(() => {
		const visibility = () => hide(document.hidden);
		const update = () => {
			const next = readRoute();
			function render() {
				flushSync(() => {
					route(next);
					editing("");
					pause(false);
					showMenu(false);
				});
				if (!(next.page === "chapter" && next.photo))
					window.scrollTo({ top: 0, behavior: "instant" });
				document.querySelector("main")?.focus({ preventScroll: true });
			}
			if (
				!document.querySelector(":focus-visible:not(main)") &&
				document.startViewTransition &&
				!matchMedia("(prefers-reduced-motion: reduce)").matches
			) {
				document.startViewTransition(render);
			} else render();
		};
		document.addEventListener("visibilitychange", visibility);
		window.addEventListener("hashchange", update);
		return () => {
			document.removeEventListener("visibilitychange", visibility);
			window.removeEventListener("hashchange", update);
		};
	}, []);
	const go: Go = useCallback(
		(next, i = index, photoId = "") => {
			if (
				["letters", "discoveries", "studio"].includes(next) &&
				typeof i === "number" &&
				!chapters[i]?.shots.length
			) {
				const playable = chapters.findLastIndex((c) => c.shots.length);
				if (playable >= 0) i = playable;
				else next = "library";
			}
			const target = typeof i === "string" ? i : chapters[i]?.id;
			const period =
				next === "home" || (sample && next === "library") ? undefined : target;
			const hash = [next, period, photoId].filter(Boolean).join("/");
			if (hash === location.hash.slice(1) || (next === "home" && cover)) {
				showMenu(false);
				jump(0);
				return;
			}
			location.hash = hash;
		},
		[chapters, index, jump, cover, sample],
	);
	const view = { chapter, chapters, sample, index, go };
	const View = views[page];
	useEffect(() => {
		document.title = cover
			? "Everlife — A universe shaped by you."
			: `Everlife — ${isFilm || page === "chapter" ? chapter.title.join(" ") : page[0].toUpperCase() + page.slice(1)}`;
	}, [page, cover, isFilm, chapter]);
	if (!library.ready && requested !== "home" && !sample)
		return (
			<main className="page" role="status">
				Opening your archive…
			</main>
		);
	return (
		<div
			className={`site page-${page} ${sample ? "sample" : "personal"}`}
			style={
				{ "--accent": chapter.accent, "--ink": chapter.ink } as CSSProperties
			}
		>
			<header className="mast">
				<button
					type="button"
					className="brand"
					onClick={() => go("home")}
					aria-label="Everlife cover"
				>
					<img src="./mark.svg" alt="" />
					Everlife
				</button>
				{sample && (
					<button
						type="button"
						className="label sample-link"
						onClick={() => go("library")}
					>
						Sample <span>· Use my photos</span>
					</button>
				)}
				{!cover && !empty && (
					<button
						type="button"
						className="world-link text-link"
						onClick={() => go(page === "world" ? "archive" : "world")}
					>
						<Arrow angle={page === "world" ? -45 : 180} />
						{page === "world" ? "Archive" : "World"}
					</button>
				)}
				<div className="utilities">
					{!sample && page !== "library" && !isFilm && (
						<button
							type="button"
							className="text-link library-link"
							onClick={() => go("library")}
							aria-label="My photos"
						>
							<svg
								width="20"
								height="20"
								viewBox="0 0 24 24"
								aria-hidden="true"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.5"
							>
								<path d="M4 12h16M12 4v16" />
							</svg>
							<span>Photos</span>
						</button>
					)}
					<button
						type="button"
						className="audio"
						title="Piano samples by Alexander Holm · Salamander Grand Piano V3 · CC BY 3.0"
						aria-label={audio ? "Mute sound" : "Enable sound"}
						aria-pressed={audio}
						onClick={toggleSound}
					>
						<span className="waves" aria-hidden="true">
							<i />
							<i />
							<i />
							<i />
							<i />
							<i />
							<i />
						</span>
						<span>Sound {audio ? "on" : "off"}</span>
					</button>
					<button
						type="button"
						className="open-menu"
						onClick={() => showMenu(true)}
						aria-haspopup="dialog"
						aria-label="Menu"
					>
						<span>Menu</span>
						<i />
					</button>
				</div>
			</header>
			<main key={`${page}/${id || ""}/${photo || ""}`} tabIndex={-1}>
				<View
					{...view}
					library={library}
					onMonth={editing}
					focusId={photo}
					initialMonth={id}
					jump={jump}
					stopped={stopped}
					paused={paused}
					pause={pause}
				/>
			</main>
			{menu && <Menu {...view} close={() => showMenu(false)} page={page} />}
		</div>
	);
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
