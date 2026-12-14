export const url = (
	process.env.EVERLIFE_URL || "http://localhost:4188"
).replace(/\/?$/, "/");
export const origin = new URL(url).origin;
