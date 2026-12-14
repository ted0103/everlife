import { useEffect, useRef, useState, type ReactNode } from "react";
import { Arrow, CTA, Play, Star, type View } from "./ui";
import {
	activities,
	choices,
	dateLabel,
	monthId,
	photoCount,
	type Memory,
	type Profile,
	type Details,
} from "./story";
import {
	addPhoto,
	backupParts,
	datePhotos,
	exportPart,
	message,
	removePhoto,
	restore,
	saveOriginal,
	savePhoto,
	saveProfile,
	type Library,
} from "./storage";

const formats = "image/jpeg,image/png,image/webp,image/heic,.heic,.heif";
function Sheet({
	title,
	close,
	children,
}: {
	title: string;
	close?: () => void;
	children: ReactNode;
}) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const dialog = ref.current;
		dialog?.showModal();
		return () => dialog?.close();
	}, []);
	return (
		<dialog
			className="sheet"
			aria-label={title}
			ref={ref}
			onCancel={(e) => {
				e.preventDefault();
				close?.();
			}}
		>
			<div className="sheet-head">
				<h2>{title}</h2>
				{close && (
					<button
						type="button"
						className="text-link"
						onClick={close}
						aria-label="Close"
					>
						<span className="cross" />
					</button>
				)}
			</div>
			{children}
		</dialog>
	);
}

function Introduction({
	profile,
	done,
}: {
	profile: Profile;
	done: (profile: Profile) => void;
}) {
	const [form, setForm] = useState(profile);
	return (
		<form
			className="fields"
			onSubmit={(e) => {
				e.preventDefault();
				done(form);
			}}
		>
			<p>
				All optional. Your character can draw on these details in letters. Clear
				any field and save to forget it.
			</p>
			{(
				[
					["name", "What should I call you?"],
					["interests", "What holds your attention?"],
					["values", "What matters most to you?"],
					["hope", "What do you hope to do?"],
				] as const
			).map(([key, label]) => (
				<label key={key}>
					{label}
					<input
						maxLength={key === "name" ? 40 : 140}
						value={form[key]}
						onChange={(e) => setForm({ ...form, [key]: e.target.value })}
					/>
				</label>
			))}
			<button type="submit" className="cta">
				Save introduction <Arrow />
			</button>
		</form>
	);
}

function Backups({
	library,
	run,
}: {
	library: Library;
	run: (operation: (report: (text: string) => void) => Promise<string>) => void;
}) {
	const parts = backupParts(library);
	const [file, choose] = useState<File>();
	const picker = useRef<HTMLInputElement>(null);
	const [overwrite, setOverwrite] = useState(false);
	const [saved, mark] = useState<number[]>([]);
	const populated =
		!!library.memories.length || Object.values(library.profile).some(Boolean);
	return (
		<div className="fields backups">
			<p>
				Clearing this site’s data can erase your archive. Keep a copy somewhere
				safe. ZIP files contain your original photos, dates, journal and
				personal details in plain text.
			</p>
			{populated && (
				<>
					<span className="label">
						{photoCount(library.memories.length)} ·{" "}
						{parts.length === 1
							? "Full archive"
							: `Download all ${parts.length} parts`}
					</span>
					{parts.map((part, i) => (
						<button
							type="button"
							className="cta"
							key={part[0]?.id || "profile"}
							onClick={() =>
								run(async (report) => {
									report("Preparing originals…");
									await exportPart(library, part, i, parts.length);
									mark((prev) => [...prev, i]);
									return "Download requested. Keep the ZIP somewhere safe.";
								})
							}
						>
							{saved.includes(i)
								? parts.length === 1
									? "Download again"
									: `Download part ${i + 1} again`
								: parts.length === 1
									? "Download backup"
									: `Download part ${i + 1} of ${parts.length}`}{" "}
							<Arrow angle={90} />
						</button>
					))}
				</>
			)}
			<label>
				Restore an Everlife backup
				<input
					type="file"
					accept=".zip,application/zip"
					ref={picker}
					onChange={(e) => {
						choose(e.target.files?.[0]);
						setOverwrite(false);
					}}
				/>
			</label>
			<p>
				Restore each part separately. Matching photos keep your current edits.
				Other memories stay in place.
			</p>
			{file && (
				<>
					{populated && (
						<label className="check">
							<input
								type="checkbox"
								checked={overwrite}
								onChange={(e) => setOverwrite(e.target.checked)}
							/>{" "}
							Replace matching details and my introduction with the backup
							version.
						</label>
					)}
					<button
						type="button"
						className="cta"
						onClick={() =>
							run(async (report) => {
								report("Checking backup…");
								const count = await restore(file, overwrite, (n, total) =>
									report(`Checking photo ${n} of ${total}…`),
								);
								choose(undefined);
								if (picker.current) picker.current.value = "";
								setOverwrite(false);
								return `Backup restored. ${photoCount(count)} ${overwrite ? "restored" : "added"}.`;
							})
						}
					>
						{overwrite ? "Restore and replace details" : "Restore backup"}{" "}
						<Arrow />
					</button>
				</>
			)}
		</div>
	);
}

function PhotoEditor({
	photo,
	featured,
	dirty,
	saved,
	change,
	commit,
	replace,
	remove,
	download,
	busy,
}: {
	photo: Memory;
	featured: boolean;
	dirty: boolean;
	saved: boolean;
	change: (value: boolean) => void;
	commit: (data: Details) => void;
	replace: () => void;
	remove: () => void;
	download: () => void;
	busy: boolean;
}) {
	const [draft, set] = useState<Details>(photo);
	const form = dirty ? draft : photo;
	function update(patch: Partial<Details>) {
		set({ ...form, ...patch });
		change(true);
	}
	return (
		<form
			className="fields editor"
			onSubmit={(e) => {
				e.preventDefault();
				commit(form);
			}}
		>
			<div className="editor-head">
				<h2>
					Memory <em>details.</em>
				</h2>
				<span className="label">
					{dirty
						? "Unsaved"
						: featured
							? "In film"
							: photo.choice === "Auto"
								? "Journal"
								: "Archive only"}
				</span>
			</div>
			<label>
				Caption
				<input
					value={form.caption}
					onChange={(e) => update({ caption: e.target.value })}
					maxLength={120}
					placeholder="Give this moment a name"
				/>
			</label>
			<div className="pair">
				<label>
					Date
					<input
						type="date"
						min="0001-01-01"
						max="9999-12-31"
						value={form.date}
						onChange={(e) => update({ date: e.target.value })}
					/>
				</label>
				<label>
					Activity tag
					<select
						value={form.activity}
						onChange={(e) =>
							update({ activity: e.target.value as Details["activity"] })
						}
					>
						{activities.map((tag) => (
							<option key={tag} value={tag}>
								{tag || "No tag"}
							</option>
						))}
					</select>
				</label>
			</div>
			{photo.cameraDate && (
				<span className="hint">
					Camera date · {dateLabel(photo.cameraDate)}{" "}
					{photo.cameraDate !== form.date && (
						<button
							type="button"
							onClick={() => update({ date: photo.cameraDate })}
						>
							Use date
						</button>
					)}
				</span>
			)}
			<label>
				Reflection
				<textarea
					data-lenis-prevent=""
					value={form.note}
					maxLength={4000}
					rows={3}
					onChange={(e) => update({ note: e.target.value })}
					placeholder="What do you want to remember?"
				/>
			</label>
			<fieldset>
				<legend>Film selection</legend>
				<div className="selection">
					{choices.map((choice) => (
						<label key={choice}>
							<input
								type="radio"
								name="choice"
								checked={form.choice === choice}
								onChange={() => update({ choice })}
							/>
							{choice}
						</label>
					))}
				</div>
			</fieldset>
			<p className="hint">
				{form.choice === "Highlight"
					? "Always include this photo, even if it resembles another."
					: form.choice === "Archive only"
						? "Kept in your journal and backup. Left out of storytelling."
						: "Similar frames may stay in the journal. Highlight one to keep it in the film."}
			</p>
			<div className="editor-foot">
				<button type="submit" className="cta" disabled={!dirty || busy}>
					{saved ? (
						<span role="status">Changes saved.</span>
					) : (
						<>
							Save changes <Arrow />
						</>
					)}
				</button>
				<div>
					<button type="button" className="text-link" onClick={download}>
						Original <Arrow angle={90} />
					</button>
					<button type="button" className="text-link" onClick={replace}>
						Replace
					</button>
					<button type="button" className="text-link danger" onClick={remove}>
						Remove
					</button>
				</div>
			</div>
		</form>
	);
}

type Panel = "intro" | "backup" | "date" | "remove" | "replace" | "errors";
export function LibraryView({
	library,
	go,
	focusId,
	initialMonth,
	onMonth,
}: View & {
	library: Library;
	onMonth: (id: string) => void;
	focusId?: string;
	initialMonth?: string;
}) {
	const { memories, chapters, profile, error } = library;
	const [selection, select] = useState(focusId || "");
	const [period, filter] = useState(
		chapters.some((c) => c.id === initialMonth) ? initialMonth || "" : "",
	);
	const [query, search] = useState("");
	const [panel, open] = useState<Panel>();
	const [dirty, edit] = useState(false);
	const [status, notify] = useState("");
	const [issue, warn] = useState("");
	const [issues, list] = useState<string[]>([]);
	const [progress, report] = useState("");
	const [importing, batch] = useState(false);
	const [hover, drag] = useState(false);
	const [batchDate, pickDate] = useState("");
	const cancel = useRef(false);
	const files = useRef<HTMLInputElement>(null);
	const replacing = useRef<HTMLInputElement>(null);
	const tag = query.trim().toLowerCase();
	const month = chapters.some((c) => c.id === period) ? period : "";
	const filtered = memories.filter(
		(p) =>
			(!month || monthId(p) === month) &&
			(!tag ||
				[p.name, p.caption, p.note, p.activity, p.date, dateLabel(p.date)]
					.join(" ")
					.toLowerCase()
					.includes(tag)),
	);
	const active = filtered.find((p) => p.id === selection) ?? filtered[0];
	const chapter = active && chapters.find((c) => c.id === monthId(active));
	useEffect(() => onMonth(chapter?.id || ""), [onMonth, chapter?.id]);
	const undated = filtered.filter((p) => !p.date);
	const empty = !memories.length;
	const busy = !!progress;
	const check = () =>
		!dirty || window.confirm("Discard unsaved changes to this memory?");
	const leave = () => {
		if (!check()) return false;
		edit(false);
		return true;
	};
	useEffect(() => {
		if (!dirty && !busy) return;
		const unload = (e: BeforeUnloadEvent) => {
			e.preventDefault();
			e.returnValue = true;
		};
		const back = (e: HashChangeEvent) => {
			if (busy || !window.confirm("Discard unsaved changes to this memory?")) {
				e.stopImmediatePropagation();
				history.replaceState(null, "", e.oldURL);
			}
		};
		window.addEventListener("beforeunload", unload);
		window.addEventListener("hashchange", back, true);
		return () => {
			window.removeEventListener("beforeunload", unload);
			window.removeEventListener("hashchange", back, true);
		};
	}, [busy, dirty]);
	const thumb = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (thumb.current && active?.id) {
			const el = thumb.current;
			const rail = el.parentElement;
			if (rail)
				rail.scrollLeft =
					el.offsetLeft - rail.clientWidth / 2 + el.clientWidth / 2;
		}
	}, [active?.id]);
	async function run(
		operation: (report: (text: string) => void) => Promise<string>,
	) {
		if (busy) return;
		warn("");
		notify("");
		report("Saving…");
		try {
			const result = await operation(report);
			notify(result);
		} catch (e) {
			warn(message(e));
		} finally {
			report("");
		}
	}
	async function add(files: FileList | null, replace?: Memory) {
		if (!files?.length || busy || error || !leave()) return;
		const items = Array.from(files);
		cancel.current = false;
		batch(true);
		list([]);
		open(undefined);
		await run(async (report) => {
			const now = Date.now();
			let count = 0,
				duplicates = 0,
				first = "";
			const errors: string[] = [];
			for (const [i, file] of items.entries()) {
				if (cancel.current) break;
				report(`Reading photo ${i + 1} of ${items.length}…`);
				try {
					const id = await addPhoto(file, now + i, replace);
					if (id) {
						count++;
						if (!first) first = id;
					} else duplicates++;
				} catch (e) {
					errors.push(`${file.name} — ${message(e)}`);
				}
			}
			if (first) {
				filter("");
				search("");
				select(first);
				void navigator.storage?.persist?.().catch(() => false);
			}
			list(errors);
			if (errors.length && !count) warn(errors[0]);
			return [
				cancel.current ? "Import stopped." : "",
				count
					? replace
						? "Photo replaced. The previous original is still in your journal."
						: `${photoCount(count)} added.`
					: "",
				duplicates ? `${duplicates} already in your archive.` : "",
			]
				.filter(Boolean)
				.join(" ");
		});
		batch(false);
	}
	const showPanel = (key: Panel) => {
		if ((key === "date" || key === "replace" || key === "remove") && !leave())
			return;
		notify("");
		warn("");
		open(key);
	};
	const saved = status === "Changes saved.";
	const notices = (
		<div className="notices" aria-live="polite">
			{issue && <p role="alert">{issue}</p>}
			{status && !saved && <p role="status">{status}</p>}
			{issues.length > 0 && !panel && (
				<button
					type="button"
					className="text-link"
					onClick={() => showPanel("errors")}
				>
					Review {issues.length} skipped
				</button>
			)}
		</div>
	);
	const links = (
		<div className="vault-links">
			<button
				className="text-link"
				type="button"
				onClick={() => showPanel("intro")}
			>
				About me
			</button>
			<button
				className="text-link"
				type="button"
				onClick={() => showPanel("backup")}
			>
				Backup &amp; restore
			</button>
			{empty ? (
				<button
					className="text-link"
					type="button"
					onClick={() => go("memories", "july")}
				>
					Explore sample <Arrow angle={-35} />
				</button>
			) : (
				<button
					className="text-link"
					type="button"
					onClick={() => go("archive", chapter?.id)}
				>
					Archive <Arrow angle={-35} />
				</button>
			)}
		</div>
	);
	const importButton = (
		<button
			className="cta"
			type="button"
			disabled={busy || !!error}
			onClick={() => files.current?.click()}
		>
			<svg
				width="19"
				height="19"
				viewBox="0 0 20 20"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
				aria-hidden="true"
			>
				<path d="M10 2v16M2 10h16" />
			</svg>
			{empty ? "Choose photos" : "Add photos"}
		</button>
	);
	return (
		<section
			aria-label="Photo library"
			className={`vault ${empty ? "first" : "filled"} ${hover ? "dragging" : ""}`}
			onDragOver={(e) => {
				e.preventDefault();
				if (!busy && !panel) drag(true);
			}}
			onDragLeave={(e) => {
				if (!e.currentTarget.contains(e.relatedTarget as Node | null))
					drag(false);
			}}
			onDrop={(e) => {
				e.preventDefault();
				drag(false);
				if (!panel) void add(e.dataTransfer.files);
			}}
		>
			<input
				hidden
				type="file"
				multiple
				accept={formats}
				ref={files}
				aria-label="Import photos"
				onChange={(e) => {
					void add(e.target.files);
					e.target.value = "";
				}}
			/>
			<input
				hidden
				type="file"
				accept={formats}
				ref={replacing}
				aria-label="Replacement photo"
				onChange={(e) => {
					void add(e.target.files, active);
					e.target.value = "";
				}}
			/>
			{empty ? (
				<div className="welcome">
					<div className="bloom" aria-hidden="true">
						<i />
						<i />
						<Star />
					</div>
					<span className="label">
						Memory garden &nbsp; / &nbsp; Chapter 01
					</span>
					<h1>
						Your first <em>memory.</em>
					</h1>
					<p>
						Start with one photograph or a whole month. You can add dates and
						your own words next.
					</p>
					{importButton}
					<span className="hint">
						Or drop JPEG, PNG or WebP files here · Up to 40 MB each
					</span>
					{links}
				</div>
			) : (
				<div className="vault-head">
					<div>
						<span className="label">
							<span>Memory garden &nbsp; / &nbsp; </span>
							{photoCount(memories.length)}
						</span>
						<h1>
							My <em>photos.</em>
						</h1>
					</div>
					{links}
					{importButton}
				</div>
			)}
			{!panel && notices}
			{error && <p role="alert">{error}</p>}
			{!empty && (
				<div className="workbench">
					<div className="lightbox">
						<div className="library-filter">
							<select
								value={month}
								aria-label="Filter by month"
								onChange={(e) => {
									if (leave()) {
										filter(e.target.value);
										select("");
										notify("");
									}
								}}
							>
								<option value="">All months</option>
								{chapters.map((c) => (
									<option value={c.id} key={c.id}>
										{c.id === "undated"
											? c.period
											: `${c.period.slice(0, 3)} ${c.id.slice(0, 4)}`}
									</option>
								))}
							</select>
							<input
								type="search"
								aria-label="Search memories"
								placeholder="Search photos"
								value={query}
								onChange={(e) => {
									if (leave()) {
										search(e.target.value);
										select("");
									}
								}}
							/>
						</div>
						{active && chapter ? (
							<>
								<div className="photo-stage">
									<img
										key={active.id}
										src={active.src}
										alt={active.caption || active.name}
									/>
								</div>
								<div className="strip" data-lenis-prevent="">
									{filtered.map((p) => (
										<button
											type="button"
											key={p.id}
											ref={active.id === p.id ? thumb : null}
											aria-label={p.name}
											aria-pressed={active.id === p.id}
											onClick={() => {
												if (active.id !== p.id && leave()) {
													select(p.id);
													notify("");
													warn("");
												}
											}}
										>
											<img loading="lazy" src={p.src} alt="" />
											{p.choice === "Highlight" && <Star />}
										</button>
									))}
								</div>
								<div className="strip-info">
									<span className="hint">
										{active.name} · {filtered.indexOf(active) + 1} /{" "}
										{filtered.length}
									</span>
									{undated.length > 1 && (
										<button
											className="text-link"
											type="button"
											onClick={() => showPanel("date")}
										>
											Date {undated.length} undated
										</button>
									)}
								</div>
								<div className="play-row">
									<div>
										<span className="label">{chapter.period}</span>
										<div>{chapter.title.join(" ")}</div>
									</div>
									<div className="actions">
										{!!chapter.shots.length && (
											<button
												type="button"
												className="text-link"
												onClick={() => go("film", chapter.id)}
											>
												<Play /> Play film
											</button>
										)}
										<button
											type="button"
											className="text-link"
											onClick={() => go("chapter", chapter.id)}
										>
											Journal <Arrow />
										</button>
									</div>
								</div>
							</>
						) : (
							<p>
								No photos match.{" "}
								<button
									type="button"
									className="text-link"
									onClick={() => {
										filter("");
										search("");
									}}
								>
									Show all photos
								</button>
							</p>
						)}
					</div>
					{active && chapter && (
						<PhotoEditor
							key={active.id}
							photo={active}
							dirty={dirty}
							saved={saved}
							busy={busy}
							change={(v) => {
								edit(v);
								notify("");
								warn("");
							}}
							featured={chapter.shots.includes(
								chapter.photoIds.indexOf(active.id),
							)}
							commit={(data) =>
								run(async () => {
									await savePhoto(data);
									edit(false);
									if (month && monthId(data) !== month) filter("");
									search("");
									select(data.id);
									return "Changes saved.";
								})
							}
							download={() =>
								run(async () => {
									await saveOriginal(active);
									return "Original download requested.";
								})
							}
							replace={() => showPanel("replace")}
							remove={() => showPanel("remove")}
						/>
					)}
				</div>
			)}
			<p className="privacy">
				<svg
					width="13"
					height="15"
					viewBox="0 0 16 18"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.5"
					aria-hidden="true"
				>
					<rect x="2" y="8" width="12" height="9" rx="2" />
					<path d="M4 8V5a4 4 0 0 1 8 0v3" />
				</svg>
				Photos stay in this browser. Back up before clearing site data.
			</p>
			{panel && (
				<Sheet
					title={
						{
							intro: "About me",
							backup: "Backup & restore",
							date: "Set a shared date",
							remove: "Remove this photo?",
							replace: "Replace this photo?",
							errors: "Skipped photos",
						}[panel]
					}
					close={
						busy
							? undefined
							: () => {
									open(undefined);
									if (panel === "errors") list([]);
									warn("");
								}
					}
				>
					{panel === "intro" && (
						<Introduction
							profile={profile}
							done={(data) =>
								run(async () => {
									await saveProfile(data);
									open(undefined);
									return "Introduction saved.";
								})
							}
						/>
					)}
					{panel === "backup" && (
						<Backups
							library={library}
							run={(fn) => {
								if (dirty) {
									warn("Save your changes before backing up or restoring.");
									return;
								}
								void run(fn);
							}}
						/>
					)}
					{panel === "date" && (
						<form
							className="fields"
							onSubmit={(e) => {
								e.preventDefault();
								void run(async () => {
									const n = await datePhotos(
										undated.map((p) => p.id),
										batchDate,
									);
									edit(false);
									filter("");
									search("");
									open(undefined);
									return `Date saved for ${photoCount(n)}.`;
								});
							}}
						>
							<label>
								Assign a date to the {undated.length} undated photos in this
								view.
								<input
									type="date"
									required
									min="0001-01-01"
									max="9999-12-31"
									value={batchDate}
									onChange={(e) => pickDate(e.target.value)}
								/>
							</label>
							<button className="cta" type="submit">
								Apply date
							</button>
						</form>
					)}
					{panel === "remove" && active && (
						<div className="fields">
							<p>
								This deletes {active.name}, its original and its journal entry
								from this browser. Earlier backups stay intact.
							</p>
							<button
								type="button"
								className="cta"
								onClick={() =>
									run(async () => {
										await removePhoto(active.id);
										edit(false);
										select("");
										open(undefined);
										return "Photo removed.";
									})
								}
							>
								Remove permanently
							</button>
						</div>
					)}
					{panel === "replace" && (
						<div className="fields">
							<p>
								The new photo will inherit the date, words and tag, and appear
								in your film. The previous photo stays in your journal as
								archive only.
							</p>
							<CTA onClick={() => replacing.current?.click()}>
								Choose replacement
							</CTA>
						</div>
					)}
					{panel === "errors" && (
						<div className="fields">
							{issues.map((issue, i) => (
								<p key={issue + String(i)}>{issue}</p>
							))}
						</div>
					)}
					{notices}
				</Sheet>
			)}
			{busy && (
				<Sheet title={importing ? "Adding memories" : "One moment"}>
					<p role="status">{progress}</p>
					{importing && (
						<button
							type="button"
							className="text-link"
							onClick={() => {
								cancel.current = true;
							}}
						>
							Stop after this photo
						</button>
					)}
				</Sheet>
			)}
		</section>
	);
}
