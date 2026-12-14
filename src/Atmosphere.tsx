import { useEffect, useRef } from "react";

// Draw one wing once, then articulate both wings about the body in flight.
function makeWing() {
	const wing = document.createElement("canvas");
	wing.width = 180;
	wing.height = 240;
	const c = wing.getContext("2d");
	if (!c) return wing;
	c.scale(4, 4);
	c.translate(1, 34);
	const light = c.createLinearGradient(0, 0, 40, -25);
	light.addColorStop(0, "#a65c23");
	light.addColorStop(0.28, "#ffcf79");
	light.addColorStop(0.65, "#fffadc");
	light.addColorStop(1, "#fffcef");
	c.fillStyle = light;
	c.strokeStyle = "#ffecac";
	c.lineWidth = 0.5;
	const shape = new Path2D(
		"M0 1 Q14 -26 41 -32 Q41 -13 35 -9 Q37 -6 28 -4 Q33 1 28 3 Q29 10 23 11 Q22 17 17 16 Q12 22 7 18 Q3 15 0 1",
	);
	c.fill(shape);
	c.stroke(shape);
	c.clip(shape);
	c.strokeStyle = "#79481088";
	for (const [x, y] of [
		[42, -30],
		[41, -22],
		[38, -14],
		[34, -8],
		[30, -4],
		[30, 3],
		[24, 10],
		[20, 16],
		[11, 19],
	]) {
		c.beginPath();
		c.moveTo(0, 1);
		c.quadraticCurveTo(x * 0.6, y * 0.24 - 4, x, y);
		c.stroke();
	}
	return wing;
}

export function Atmosphere({ garden = false }: { garden?: boolean }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const canvas = ref.current;
		if (!canvas) return;

		const c = canvas.getContext("2d");
		if (!c) return;
		const media = matchMedia("(prefers-reduced-motion: reduce)");
		const wing = garden ? makeWing() : null;
		const dust = Array.from({ length: 104 }, () => ({
			x: Math.random(),
			y: Math.random(),
			z: Math.random(),
			phase: Math.random() * 6.28,
		}));
		let w = 0,
			h = 0,
			raf = 0,
			active = false,
			px = -999,
			py = -999,
			x = 0,
			y = 0;
		const move = (e: PointerEvent) => {
			if (e.pointerType !== "mouse") return;
			px = e.clientX;
			py = e.clientY;
		};
		const reset = () => {
			px = -999;
			py = -999;
		};
		const draw = (now: number) => {
			if (!c) return;
			const t = now / 1600;
			c.clearRect(0, 0, w, h);
			const moving = active && !media.matches;
			const dx = px < 0 ? 0 : px / w - 0.5;
			const dy = py < 0 ? 0 : py / h - 0.5;
			x += (dx - x) * 0.028;
			y += (dy - y) * 0.028;
			canvas.parentElement?.style.setProperty(
				"--pan",
				moving ? `${-x * 5}px` : "0px",
			);
			canvas.parentElement?.style.setProperty(
				"--tilt",
				moving ? `${-y * 4}px` : "0px",
			);
			c.globalCompositeOperation = "lighter";
			for (let i = 0; i < Math.min(104, w / 11); i++) {
				const p = dust[i];
				const a = t * 0.56 + p.phase;
				const u = p.x * w + Math.sin(a) * 17 + x * p.z * 16;
				const v =
					h * ((p.y + 1 - ((t * (0.003 + p.z * 0.009)) % 1)) % 1) +
					Math.sin(a * 0.63) * 11 +
					y * p.z * 12;
				const dist = Math.hypot(u - px, v - py);
				const glow = Math.max(0, 1 - dist / 140);
				const r = p.z ** 3 * 1.8 + 0.48 + glow;
				c.globalAlpha =
					(0.45 + 0.38 * Math.sin(p.phase + t * (0.6 + p.z))) * 0.82 +
					glow * 0.25;
				c.fillStyle = "#ffdc81";
				c.beginPath();
				c.arc(u, v, r, 0, Math.PI * 2);
				c.fill();
				if (r > 1.5) {
					const haze = c.createRadialGradient(u, v, 0, u, v, r * 6);
					haze.addColorStop(0, "#ffb831a0");
					haze.addColorStop(1, "#ffa53100");
					c.fillStyle = haze;
					c.fillRect(u - r * 6, v - r * 6, r * 12, r * 12);
				}
			}
			c.globalAlpha = 1;
			if (wing) {
				const small = w < h;
				const beat = Math.sin(t * 12 + 0.7 * Math.sin(t * 6));
				c.save();
				c.translate(
					w * (0.5 + 0.03 * Math.sin(t * 0.52) + x * 0.21),
					h * (small ? 0.68 : 0.735) +
						Math.cos(t * 1.65) * 10 +
						Math.sin(t * 3.1) * 4 +
						y * 26,
				);
				c.rotate(
					Math.cos(t * 0.52) * 0.6 + 0.18 * Math.sin(t * 2.7) + (dx - x) * 1.4,
				);
				const s = Math.min(0.71, Math.max(0.44, h / 1350));
				c.scale(s, s);
				const halo = c.createRadialGradient(0, 0, 0, 0, 0, 69);
				halo.addColorStop(0, "#ffb23f82");
				halo.addColorStop(1, "#ffb23f00");
				c.fillStyle = halo;
				c.fillRect(-70, -70, 140, 140);
				c.globalCompositeOperation = "source-over";
				for (const side of [-1, 1]) {
					c.save();
					c.transform(
						side * (0.63 + beat * 0.33 + side * 0.08),
						beat * 0.23,
						0,
						1,
						0,
						0,
					);
					c.drawImage(wing, -1, -34, 45, 60);
					c.restore();
				}
				c.fillStyle = "#6d4223";
				c.beginPath();
				c.ellipse(0, 2, 1.65, 10, 0, 0, 2 * Math.PI);
				c.fill();
				c.restore();
			}
			if (moving) raf = requestAnimationFrame(draw);
		};
		const resize = () => {
			const dpr = Math.min(devicePixelRatio, 2);
			w = canvas.clientWidth;
			h = canvas.clientHeight;
			canvas.width = w * dpr;
			canvas.height = h * dpr;
			c?.setTransform(dpr, 0, 0, dpr, 0, 0);
			cancelAnimationFrame(raf);
			draw(0);
		};
		const observer = new IntersectionObserver(([entry]) => {
			active = entry.isIntersecting;
			resize();
		});
		observer.observe(canvas);
		window.addEventListener("resize", resize);
		window.addEventListener("pointermove", move);
		document.addEventListener("pointerleave", reset);
		media.addEventListener("change", resize);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(raf);
			window.removeEventListener("resize", resize);
			window.removeEventListener("pointermove", move);
			document.removeEventListener("pointerleave", reset);
			media.removeEventListener("change", resize);
		};
	}, [garden]);
	return <canvas inert ref={ref} className="atmosphere" />;
}
