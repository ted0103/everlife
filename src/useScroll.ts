import Lenis from "lenis";
import { useCallback, useEffect, useRef } from "react";
import type { Page } from "./ui";

export function useScroll(page: Page) {
	const instance = useRef<Lenis | null>(null);
	const settle = useRef<number>(0);
	const jump = useCallback((index: number, instant = false) => {
		window.clearTimeout(settle.current);
		settle.current = 0;
		const lenis = instance.current;
		if (!lenis) return;
		const height = lenis.rootElement.clientHeight;
		lenis.scrollTo(index * height, {
			duration: 1.85,
			immediate:
				instant || matchMedia("(prefers-reduced-motion: reduce)").matches,
			easing: (t) => t * t * (3 - 2 * t),
		});
	}, []);

	useEffect(() => {
		const cover =
			page === "home" ? document.querySelector<HTMLElement>(".cover") : null;
		let origin = 0;
		const lenis = new Lenis({
			wrapper: cover ?? window,
			content: cover ?? document.documentElement,
			eventsTarget: window,
			autoRaf: true,
			wheelMultiplier: cover ? 0.52 : 0.75,
			lerp: cover ? 0.052 : 0.065,
			syncTouch: !!cover,
			touchMultiplier: 0.9,
			syncTouchLerp: 0.075,
			touchInertiaExponent: 1.26,
			virtualScroll(data) {
				const { event } = data;
				if (event.ctrlKey || document.querySelector("dialog[open]"))
					return false;
				if (
					matchMedia("(prefers-reduced-motion: reduce)").matches ||
					event.target instanceof HTMLTextAreaElement ||
					event.target instanceof HTMLSelectElement
				)
					return false;
				if (!cover) return true;
				if (event.type === "touchstart") {
					origin = Math.round(lenis.scroll / cover.clientHeight);
					window.clearTimeout(settle.current);
					settle.current = 0;
				}
				if (!data.deltaY && event.type !== "touchend") return true;
				const h = cover.clientHeight;
				if (event.type === "wheel") {
					if (!settle.current) origin = Math.round(lenis.scroll / h);
					// Limit queued momentum so one trackpad flick cannot skip a scene.
					const target = lenis.targetScroll + data.deltaY;
					const min = Math.max((origin - 1) * h, lenis.scroll - 0.32 * h);
					const max = Math.min((origin + 1) * h, lenis.scroll + 0.32 * h);
					data.deltaY =
						Math.max(min, Math.min(max, target)) - lenis.targetScroll;
				}
				window.clearTimeout(settle.current);
				if (event.type === "touchmove") return true;
				settle.current = window.setTimeout(
					() => {
						settle.current = 0;
						const distance = lenis.targetScroll / h - origin;
						const step = Math.abs(distance) < 0.2 ? 0 : Math.sign(distance);
						lenis.scrollTo((origin + step) * h, {
							duration: 1.55,
							easing: (t) => 1 - (1 - t) ** 2,
						});
					},
					event.type === "wheel" ? 190 : 60,
				);
				return true;
			},
		});
		instance.current = lenis;
		const resize = () => {
			const scene = Math.round(lenis.scroll / lenis.dimensions.height);
			lenis.reset();
			lenis.resize();
			lenis.scrollTo(scene * lenis.dimensions.height, { immediate: true });
		};
		if (cover) window.addEventListener("resize", resize);
		return () => {
			window.clearTimeout(settle.current);
			settle.current = 0;
			window.removeEventListener("resize", resize);
			instance.current = null;
			lenis.destroy();
		};
	}, [page]);
	return jump;
}
