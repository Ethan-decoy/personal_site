import { useEffect, useRef } from "react";
import type { ThemeMode } from "../themes";

const MAX_LEVEL = 15;
const MAX_ANGLES = 490;
const MAX_RAYS = 90;
const FRAME_MS = 1000 / 30;

// Each 19:13 step covers 17 physical pixels across, with headroom for fine ridges.
function resolutionLevel(pixelWidth: number) {
	return Math.min(MAX_LEVEL, Math.max(9, Math.ceil(pixelWidth / 17)));
}

const { sin, cos, exp } = Math;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Each band has a shadow, midtone and ridge. Daylight uses the homepage inks
// diluted with the paper color. Only the night palette splits into green, cyan and blue.
const SPECTRUM = {
	light: [
		[
			[227, 226, 218],
			[178, 181, 173],
			[111, 120, 112],
		],
		[
			[219, 222, 214],
			[171, 185, 176],
			[103, 133, 122],
		],
		[
			[207, 207, 199],
			[153, 158, 150],
			[73, 85, 77],
		],
	],
	dark: [
		[
			[15, 61, 49],
			[40, 137, 107],
			[111, 218, 170],
		],
		[
			[12, 62, 67],
			[20, 139, 155],
			[81, 217, 224],
		],
		[
			[16, 53, 77],
			[34, 111, 164],
			[98, 187, 242],
		],
	],
};

function exposureTable(mode: ThemeMode) {
	const dark = mode === "dark";
	const highlight = dark ? [238, 252, 255] : [255, 255, 252];
	const whiteRate = dark ? 0.67 : 1.2;
	const opacityPower = dark ? 1.7 : 1.4;
	return SPECTRUM[mode].map(([shadow, mid, edge]) => {
		const table = new Uint8ClampedArray(2048 * 4);
		for (let i = 0; i < table.length; i += 4) {
			const density = i / (4 * 160);
			const a = clamp((density - 0.12) * 1.05);
			const b = clamp((density - 0.84) * 0.7);
			const white = 1 - exp(-Math.max(0, density - 2.08) * whiteRate);
			for (let c = 0; c < 3; c++) {
				const color = mix(mix(shadow[c], mid[c], a), edge[c], b);
				table[i + c] = mix(color, highlight[c], white);
			}
			// Let the background show through the planes between folds.
			const opacity = 1 - exp(-density * 1.55);
			table[i + 3] = 255 * opacity ** opacityPower;
		}
		return table;
	});
}

function createProjection(width: number, height: number, ratio: number) {
	const energy = new Float32Array(width * height);
	const spectrum = new Float32Array(width * height);
	const angles = Math.max(320, Math.round(MAX_ANGLES * ratio));
	const rays = Math.max(60, Math.round(MAX_RAYS * ratio));
	const weights = new Float32Array(rays);
	const step = 2 / (rays - 1);
	// Conserve light per pixel as the grid and the ray spacing change.
	const gain =
		(MAX_ANGLES * (MAX_RAYS - 1) * ratio * ratio) / (angles * (rays - 1));
	for (let j = 0; j < rays; j++) {
		const r = j * step - 1;
		const f = clamp((1 - Math.abs(r)) * 3);
		const power =
			0.06 +
			0.39 * exp(-4.6 * r * r) +
			0.18 * exp(-98 * (r - 0.42) ** 2) +
			0.09 * exp(-360 * (r + 0.35) ** 2);
		weights[j] = gain * power * f * f * (3 - 2 * f);
	}

	// Each angular slice of the moving surface refracts a fan of rays. Project
	// each fan as a quadratic in its radius, then share light between pixels.
	function project(t: number) {
		energy.fill(0);
		spectrum.fill(0);
		const swivel = 0.74 * sin(0.62 * t + 0.42);
		const axis = -0.29 + 0.13 * sin(0.44 * t);
		const dx = 0.5 * ratio * cos(axis);
		const dy = 0.5 * ratio * sin(axis);
		const focus = 0.6 + 0.33 * cos(0.59 * t);
		const tilt = 0.42 * sin(0.5 * t) - 0.1;
		for (let i = 0; i < angles; i++) {
			const angle = (2 * Math.PI * i) / angles;
			const c = cos(angle);
			const s = sin(angle);
			const a = sin(2 * angle + 0.57 * t);
			const b = cos(2 * angle + 0.57 * t);
			const p = cos(3 * angle - 0.73 * t);
			const q = sin(3 * angle - 0.73 * t);
			const fold = 2 * angle + 0.77 * t + swivel;
			const x = 122 * c + 29 * b + 12 * p;
			const y = 79 * s + 26 * a + 7 * q;
			const ux = 74 * c + 69 * cos(fold) - 24 * p + 28 * swivel * s;
			const uy = 42 * s - 44 * sin(fold) - 30 * q + 33 * c * swivel;
			const vx = -76 * c + 17 * b - 23 * focus * s;
			const vy = -56 * s + 6 * a + 23 * focus * c;
			const x0 = width / 2 + dx * x - dy * y;
			const y0 = height / 2 + dy * x + dx * y;
			const x1 = dx * ux - dy * uy;
			const y1 = dy * ux + dx * uy;
			const x2 = dx * vx - dy * vy;
			const y2 = dy * vx + dx * vy;
			const power =
				0.75 +
				0.32 * sin(4 * angle - 0.65 * t) +
				0.21 * sin(7 * angle + 2.1 * t) +
				0.38 * sin(2 * angle - 1.65 * t);
			const tint =
				0.5 + 0.48 * cos(angle + tilt) + 0.18 * sin(3 * angle + 1.31 * t);
			// Stagger neighboring samples by the golden ratio to prevent banding.
			const stagger = (((i * 0.61803399) % 1) - 0.5) * step;
			for (let j = 0; j < rays; j++) {
				const r = j * step - 1 + stagger;
				const px = x0 + r * (x1 + r * x2);
				const py = y0 + r * (y1 + r * y2);
				const ix = Math.floor(px);
				const iy = Math.floor(py);
				if (ix < 1 || iy < 1 || ix >= width - 1 || iy >= height - 1) continue;
				const k = ix + iy * width;
				const u = px - ix;
				const v = py - iy;
				const amount = weights[j] * power;
				const top = (1 - v) * amount;
				const bottom = v * amount;
				const tl = top * (1 - u);
				const tr = top * u;
				const bl = bottom * (1 - u);
				const br = bottom * u;
				energy[k] += tl;
				energy[k + 1] += tr;
				energy[k + width] += bl;
				energy[k + width + 1] += br;
				const hue = clamp(tint + 0.24 * r);
				spectrum[k] += tl * hue;
				spectrum[k + 1] += tr * hue;
				spectrum[k + width] += bl * hue;
				spectrum[k + width + 1] += br * hue;
			}
		}
	}
	return { energy, spectrum, project };
}

function createRenderer(
	canvas: HTMLCanvasElement,
	mode: ThemeMode,
	level: number,
) {
	const ratio = level / MAX_LEVEL;
	const width = Math.round(274 * ratio);
	const height = Math.round(206 * ratio);
	canvas.width = 19 * level;
	canvas.height = 13 * level;
	const surface = document.createElement("canvas");
	surface.width = width;
	surface.height = height;
	const source = surface.getContext("2d");
	const target = canvas.getContext("2d");
	if (!source || !target) return;
	const image = source.createImageData(width, height);
	const pixels = image.data;
	const { energy, spectrum, project } = createProjection(width, height, ratio);
	// A neighbor is further away on the coarser grids. Keep highlights narrow.
	const neighbor = 0.17 * ratio;
	const center = 1 - 4 * neighbor;
	const [start, middle, end] = exposureTable(mode);
	const background = mode === "dark" ? 22 : 244;

	return (time: number) => {
		project(time);
		let mass = 0;
		let mx = 0;
		let my = 0;
		for (let y = 1; y < height - 1; y++) {
			for (let x = 1; x < width - 1; x++) {
				const k = y * width + x;
				const offset = 4 * k;
				const left = energy[k - 1];
				const right = energy[k + 1];
				const top = energy[k - width];
				const bottom = energy[k + width];
				const d = center * energy[k] + neighbor * (left + right + top + bottom);
				if (d < 0.002) {
					pixels[offset + 3] = 0;
					continue;
				}
				const gradient =
					((right - left) * 0.41 + (bottom - top) * 0.29) / (1 + 0.33 * d);
				const color =
					center * spectrum[k] +
					neighbor *
						(spectrum[k - 1] +
							spectrum[k + 1] +
							spectrum[k - width] +
							spectrum[k + width]);
				// Bias the night view toward blue.
				const tint = clamp(color / d + 0.065 * gradient);
				const hue = mode === "dark" ? 1 - (1 - tint) ** 2 : tint;
				const side = hue < 0.5 ? start : end;
				const blend = Math.abs(hue * 2 - 1);
				const key = Math.min(2047, Math.floor(160 * d)) * 4;
				for (let c = 0; c < 3; c++) {
					pixels[offset + c] = mix(middle[key + c], side[key + c], blend);
				}
				pixels[offset + 3] = middle[key + 3];
				// Anchor the apparent mass, so a long, faint tip cannot move the shape.
				const luminance =
					0.2126 * pixels[offset] +
					0.7152 * pixels[offset + 1] +
					0.0722 * pixels[offset + 2];
				const weight = Math.sqrt(
					Math.abs(luminance - background) * pixels[offset + 3],
				);
				mass += weight;
				mx += x * weight;
				my += y * weight;
			}
		}
		source.putImageData(image, 0, 0);
		target.clearRect(0, 0, canvas.width, canvas.height);
		target.drawImage(
			surface,
			canvas.width / 2 - mx / mass - 0.5,
			canvas.height / 2 - my / mass - 0.5,
		);
	};
}

export default function HomeRefraction({ mode }: { mode: ThemeMode }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const time = useRef(1.72);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;

		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
		let draw: ReturnType<typeof createRenderer>;
		let level = 0;
		let inView = false;
		let frame = 0;
		let last = 0;
		const tick = (now: number) => {
			if (!draw) return;
			if (!last) last = now;
			const elapsed = now - last;
			if (elapsed >= FRAME_MS - 1) {
				time.current += Math.min(elapsed, 80) / 1000;
				last = now;
				draw(time.current);
			}
			frame = requestAnimationFrame(tick);
		};
		const sync = () => {
			const visible = inView && !document.hidden;
			if (visible) {
				const next = resolutionLevel(
					canvas.clientWidth * window.devicePixelRatio,
				);
				if (next !== level) {
					level = next;
					draw = createRenderer(canvas, mode, level);
					draw?.(time.current);
				}
			}
			if (!visible || reduced.matches || !draw) {
				cancelAnimationFrame(frame);
				frame = 0;
				last = 0;
			} else if (!frame) {
				frame = requestAnimationFrame(tick);
			}
		};
		const observer = new IntersectionObserver(([entry]) => {
			inView = entry.isIntersecting;
			sync();
		});
		observer.observe(canvas);
		const sizeObserver = new ResizeObserver(sync);
		sizeObserver.observe(canvas);
		// Zoom and moving between displays can change DPR without a layout change.
		let density: MediaQueryList;
		const watchDensity = () => {
			density = window.matchMedia(
				`(resolution: ${window.devicePixelRatio}dppx)`,
			);
			density.addEventListener("change", watchDensity, { once: true });
			sync();
		};
		watchDensity();
		reduced.addEventListener("change", sync);
		document.addEventListener("visibilitychange", sync);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			sizeObserver.disconnect();
			density.removeEventListener("change", watchDensity);
			reduced.removeEventListener("change", sync);
			document.removeEventListener("visibilitychange", sync);
		};
	}, [mode]);

	return (
		<div className="home-refraction" aria-hidden="true">
			<canvas ref={canvasRef} width={285} height={195} />
		</div>
	);
}
