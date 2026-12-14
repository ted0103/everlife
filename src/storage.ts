import Dexie, { liveQuery } from "dexie";

import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import {
	chronological,
	compose,
	emptyProfile,
	type Photo,
	type Profile,
	type Details,
	recordSchema,
	profileSchema,
} from "./story";

const db = new Dexie("everlife-personal");
db.version(1).stores({ photos: "id", originals: "", settings: "" });
const photos = db.table<Photo, string>("photos");
const originals = db.table<Blob, string>("originals");
const settings = db.table<Profile, string>("settings");
const MiB = 1024 * 1024;
export function message(error: unknown) {
	if (
		error instanceof Error &&
		(error.name === "QuotaExceededError" || /quota/i.test(error.message))
	)
		return "This browser is out of space. Back up your archive before freeing space.";
	return error instanceof Error && !(error instanceof z.ZodError)
		? error.message
		: "Couldn't read this file. Check it and try again.";
}
export function useLibrary() {
	const [state, setState] = useState<{
		memories: (Photo & { src: string })[];
		profile: Profile;
		error: string;
		ready: boolean;
	}>({ memories: [], profile: emptyProfile, error: "", ready: false });
	useEffect(() => {
		// A caption edit must not force every image in the strip to decode again.
		const urls = new Map<string, string>();
		const sub = liveQuery(async () => ({
			photos: (await photos.toArray()).sort(chronological),
			profile: (await settings.get("profile")) ?? emptyProfile,
		})).subscribe({
			next: ({ photos, profile }) => {
				const retained = new Set(photos.map((p) => p.id));
				for (const [id, url] of urls)
					if (!retained.has(id)) {
						URL.revokeObjectURL(url);
						urls.delete(id);
					}
				const memories = photos.map((p) => {
					const src = urls.get(p.id) ?? URL.createObjectURL(p.preview);
					urls.set(p.id, src);
					return { ...p, src };
				});
				setState({ memories, profile, error: "", ready: true });
			},
			error: () =>
				setState((s) => ({
					...s,
					error:
						"Everlife couldn’t open local storage. Allow site data in this browser and reload to access your photos.",
					ready: true,
				})),
		});
		return () => {
			sub.unsubscribe();
			for (const src of urls.values()) URL.revokeObjectURL(src);
		};
	}, []);
	const chapters = useMemo(
		() => compose(state.memories, state.profile),
		[state.memories, state.profile],
	);
	return { ...state, chapters };
}
export type Library = ReturnType<typeof useLibrary>;

async function digest(file: Blob) {
	if (!crypto.subtle)
		throw new Error(
			"Open Everlife on localhost or over HTTPS to import photos.",
		);
	const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
	return Array.from(new Uint8Array(hash), (v) =>
		v.toString(16).padStart(2, "0"),
	).join("");
}

async function format(file: Blob) {
	if (file.size > 40 * MiB) throw new Error("This photo exceeds 40 MB.");
	const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
	const signature = String.fromCharCode(...bytes);
	if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpeg";
	if (signature.startsWith("\x89PNG\r\n\x1a\n")) return "png";
	if (signature.startsWith("RIFF") && signature.endsWith("WEBP")) return "webp";
	if (/ftyp(heic|heix|mif1|hevc)/.test(signature)) return "heic";
	throw new Error("Choose JPEG, PNG or WebP photos.");
}

async function analyze(blob: Blob, details: Details): Promise<Photo> {
	let image: ImageBitmap;
	try {
		image = await createImageBitmap(blob);
	} catch {
		throw new Error(
			blob.type === "image/heic"
				? "This browser can’t open HEIC. Export it as JPEG first."
				: "This photo couldn’t be decoded.",
		);
	}
	const canvas = document.createElement("canvas");
	try {
		const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
		canvas.width = Math.max(1, Math.round(image.width * scale));
		canvas.height = Math.max(1, Math.round(image.height * scale));
		const ctx = canvas.getContext("2d", { alpha: false });
		if (!ctx) throw new Error("This browser can’t prepare a photo preview.");
		ctx.imageSmoothingQuality = "high";
		ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
		const preview = await new Promise<Blob>((resolve, reject) =>
			canvas.toBlob(
				(b) => (b ? resolve(b) : reject(new Error("Couldn’t save a preview."))),
				"image/jpeg",
				0.87,
			),
		);
		canvas.width = canvas.height = 8;
		ctx.imageSmoothingQuality = "high";
		ctx.drawImage(image, 0, 0, 8, 8);
		const fingerprint = Array.from(ctx.getImageData(0, 0, 8, 8).data).filter(
			(_, i) => i % 4 !== 3,
		);
		return { ...details, size: blob.size, preview, fingerprint };
	} finally {
		image.close();
		canvas.width = canvas.height = 0;
	}
}

async function cameraInfo(file: Blob) {
	const { default: exifr } = await import("exifr");
	const data = await exifr
		.parse(file, { pick: ["DateTimeOriginal"], reviveValues: false })
		.catch(() => null);
	const raw = String(data?.DateTimeOriginal ?? "");
	const date = raw.slice(0, 10).replaceAll(":", "-");
	if (!z.iso.date().safeParse(date).success || date.startsWith("0000"))
		return { date: "", cameraDate: "", time: "" };
	const time = raw.slice(11, 19);
	return {
		date,
		cameraDate: date,
		time: /^[0-2]\d:[0-5]\d:[0-5]\d$/.test(time) ? time : "",
	};
}
export async function addPhoto(file: File, added: number, replace?: Photo) {
	const kind = await format(file);
	const blob = file.slice(0, file.size, `image/${kind}`);
	const id = await digest(blob);
	if (await photos.get(id)) return null;
	const camera = await cameraInfo(blob);
	const details = recordSchema.parse({
		...camera,
		id,
		added,
		name: file.name,
		date: replace?.date || camera.date,
		caption: replace?.caption || "",
		note: replace?.note || "",
		activity: replace?.activity || "",
		choice: replace
			? "Highlight"
			: /screen\s*shot|screen_capture/i.test(file.name)
				? "Archive only"
				: "Auto",
	});
	const photo = await analyze(blob, details);
	return db.transaction("rw", photos, originals, async () => {
		if (await photos.get(id)) return null;
		if (replace) await photos.update(replace.id, { choice: "Archive only" });
		await originals.add(blob, id);
		await photos.add(photo);
		return id;
	});
}
export async function savePhoto(details: Details) {
	const data = recordSchema.parse(details);
	if (!(await photos.update(data.id, data)))
		throw new Error("This photo has been removed.");
}
export function datePhotos(ids: string[], date: string) {
	const valid = z.iso.date().parse(date);
	return db.transaction("rw", photos, () =>
		photos
			.where("id")
			.anyOf(ids)
			.filter((p) => !p.date)
			.modify({ date: valid }),
	);
}
export async function saveProfile(profile: Profile) {
	await settings.put(profileSchema.parse(profile), "profile");
}
export function removePhoto(id: string) {
	return db.transaction("rw", photos, originals, async () => {
		await photos.delete(id);
		await originals.delete(id);
	});
}
export function download(blob: Blob, name: string) {
	const link = document.createElement("a");
	link.href = URL.createObjectURL(blob);
	link.download = name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
async function original(id: string) {
	const file = await originals.get(id);
	if (!file) throw new Error("An original is missing. Reload and try again.");
	return file;
}
export async function saveOriginal(p: Details) {
	const file = await original(p.id);
	const stem = p.name
		.replace(/\.[^.]+$/, "")
		.replace(/[\\/\u202a-\u202e]/g, "_");
	const ext = file.type.split("/")[1];
	download(file, `${stem}.${ext === "jpeg" ? "jpg" : ext}`);
}

const partLimit = 64 * MiB;
export function backupParts(library: Library) {
	const parts: Photo[][] = [[]];
	let size = 0;
	for (const p of library.memories) {
		if (size + p.size > partLimit || parts[parts.length - 1].length >= 300) {
			parts.push([]);
			size = 0;
		}
		parts[parts.length - 1].push(p);
		size += p.size;
	}
	return parts;
}
const manifest = z.object({
	format: z.literal("everlife-1"),
	profile: profileSchema,
	photos: z.array(recordSchema).max(300),
});
export async function exportPart(
	library: Library,
	part: Photo[],
	index: number,
	total: number,
) {
	const { zipSync, strToU8 } = await import("fflate");
	const data = manifest.parse({
		format: "everlife-1",
		profile: library.profile,
		photos: part,
	});
	const entries: Record<string, Uint8Array> = {
		"everlife.json": strToU8(JSON.stringify(data, null, 2)),
	};
	const ids = new Set(part.map((p) => p.id));
	const text = ["EVERLIFE", `Part ${index + 1} of ${total}`];
	for (const ch of library.chapters) {
		if (!ch.photoIds.some((id) => ids.has(id))) continue;
		text.push("", `${ch.period} — ${ch.title.join(" ")}`, "JOURNAL");
		ch.photoIds.forEach((id, i) => {
			if (ids.has(id))
				text.push(
					"",
					ch.labels[i],
					ch.scenes[i][1],
					ch.scenes[i][2],
					`Original — ${id}`,
				);
		});
		if (ch.shots.length)
			text.push(
				"",
				"FICTIONAL CHRONICLE",
				ch.fiction,
				ch.discovery,
				ch.clue,
				ch.identity,
				ch.trait,
				"",
				`Dear ${ch.recipient},`,
				ch.letter,
			);
	}
	entries["journal.txt"] = strToU8(text.join("\n"));
	for (const p of part) {
		const file = await original(p.id);
		entries[`originals/${p.id}.${file.type.slice(6)}`] = new Uint8Array(
			await file.arrayBuffer(),
		);
	}
	entries["metadata.sha256"] = strToU8(await metadataHash(entries));
	const zip = zipSync(entries, { level: 0 });
	download(
		new Blob([zip as Uint8Array<ArrayBuffer>], { type: "application/zip" }),
		`Everlife-${new Date().toISOString().slice(0, 10)}${total > 1 ? `-${index + 1}-of-${total}` : ""}.zip`,
	);
}

function metadataHash(entries: Record<string, Uint8Array>) {
	return digest(
		new Blob([
			entries["everlife.json"] as Uint8Array<ArrayBuffer>,
			entries["journal.txt"] as Uint8Array<ArrayBuffer>,
		]),
	);
}

export async function restore(
	file: File,
	overwrite: boolean,
	onProgress: (n: number, total: number) => void,
) {
	const { unzipSync, strFromU8 } = await import("fflate");
	const invalid = new Error(
		"This isn’t a complete Everlife backup. Your library hasn’t changed.",
	);
	if (file.size > 96 * MiB) throw invalid;
	const paths = new Set<string>();
	let bytes = 0;
	const { data, entries } = await (async () => {
		try {
			const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
				filter(entry) {
					const { name, size, originalSize, compression } = entry;
					bytes += size;
					if (
						compression !== 0 ||
						size !== originalSize ||
						bytes > file.size ||
						paths.has(name) ||
						paths.size >= 303 ||
						!/^(everlife\.json|journal\.txt|metadata\.sha256|originals\/[a-f0-9]{64}\.(jpeg|webp|png|heic))$/.test(
							name,
						)
					)
						throw invalid;
					paths.add(name);
					return true;
				},
			});
			const data = manifest.parse(
				JSON.parse(strFromU8(entries["everlife.json"])),
			);
			if (
				!entries["journal.txt"] ||
				paths.size !== data.photos.length + 3 ||
				strFromU8(entries["metadata.sha256"]) !==
					(await metadataHash(entries)) ||
				new Set(data.photos.map((p) => p.id)).size !== data.photos.length
			)
				throw invalid;
			return { entries, data };
		} catch {
			throw invalid;
		}
	})();
	const restored: Photo[] = [];
	const files: Blob[] = [];
	for (const p of data.photos) {
		const path = Array.from(paths).find((path) =>
			path.startsWith(`originals/${p.id}.`),
		);
		if (!path) throw invalid;
		const kind = path.split(".")[1];
		const blob = new Blob([entries[path] as Uint8Array<ArrayBuffer>], {
			type: `image/${kind}`,
		});
		if ((await format(blob)) !== kind || (await digest(blob)) !== p.id)
			throw invalid;
		restored.push(await analyze(blob, p));
		files.push(blob);
		onProgress(restored.length, data.photos.length);
	}
	// Validate and decode the whole part before making a single atomic change.
	return db.transaction("rw", photos, originals, settings, async () => {
		let count = 0;
		for (const [i, p] of restored.entries()) {
			if (!overwrite && (await photos.get(p.id))) continue;
			await photos.put(p);
			await originals.put(files[i], p.id);
			count++;
		}
		if (overwrite || !(await settings.get("profile")))
			await settings.put(data.profile, "profile");
		return count;
	});
}
