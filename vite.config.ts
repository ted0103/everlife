import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
	plugins: [
		{
			name: "dev-client",
			apply: "serve",
			transformIndexHtml(html) {
				return html
					.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
					.replace(
						"connect-src 'self'",
						"connect-src 'self' ws://localhost:* ws://127.0.0.1:*",
					);
			},
		},
		VitePWA({
			injectRegister: "script",
			manifest: {
				name: "Everlife",
				short_name: "Everlife",
				theme_color: "#061411",
				background_color: "#061411",
				display: "standalone",
				icons: [{ src: "mark.svg", sizes: "any", type: "image/svg+xml" }],
			},
			workbox: {
				globPatterns: ["**/*.{html,js,css,woff2,jpg,svg,mp3,webmanifest}"],
				cleanupOutdatedCaches: true,
			},
		}),
	],
});
