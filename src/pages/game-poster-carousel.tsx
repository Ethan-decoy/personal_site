import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { type DictKey, useI18n } from "../i18n";
import { prepareImage } from "../image-resources";
import type { Theme } from "../themes";

export type GamePoster = {
	accent: string;
	altKey: DictKey;
	credit: string;
	sourceUrl: string;
	src: string;
	title: string;
};

type MagneticTransition = {
	from: GamePoster;
	to: GamePoster;
};

const MAGNETIC_PIXEL_DURATION_MS = 280;
const MAGNETIC_AUTOPLAY_DELAY_MS = 6_000;

function fillRandomSwitchPoints(points: Uint8Array) {
	const maximumChunkSize = 65_536;
	for (let offset = 0; offset < points.length; offset += maximumChunkSize) {
		crypto.getRandomValues(
			points.subarray(
				offset,
				Math.min(offset + maximumChunkSize, points.length),
			),
		);
	}
}

function MagneticPixelField({
	transition,
	onComplete,
}: {
	transition: MagneticTransition;
	onComplete: () => void;
}) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const onCompleteRef = useRef(onComplete);

	useEffect(() => {
		onCompleteRef.current = onComplete;
	}, [onComplete]);

	useLayoutEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		let cancelled = false;
		let animationFrame = 0;

		const renderTransition = async () => {
			try {
				const [fromImage, toImage] = await Promise.all([
					prepareImage(transition.from.src),
					prepareImage(transition.to.src),
				]);
				if (cancelled) return;

				const bounds = canvas.getBoundingClientRect();
				const width = Math.max(1, Math.round(bounds.width));
				const height = Math.max(1, Math.round(bounds.height));
				const context = canvas.getContext("2d", { alpha: false });
				if (!context) {
					onCompleteRef.current();
					return;
				}

				canvas.width = width;
				canvas.height = height;

				const sampleCanvas = document.createElement("canvas");
				sampleCanvas.width = width;
				sampleCanvas.height = height;
				const sampleContext = sampleCanvas.getContext("2d", {
					alpha: false,
					willReadFrequently: true,
				});
				if (!sampleContext) {
					onCompleteRef.current();
					return;
				}

				sampleContext.imageSmoothingEnabled = true;
				sampleContext.imageSmoothingQuality = "high";
				sampleContext.drawImage(fromImage, 0, 0, width, height);
				const fromPixels = sampleContext.getImageData(0, 0, width, height).data;
				sampleContext.clearRect(0, 0, width, height);
				sampleContext.drawImage(toImage, 0, 0, width, height);
				const toPixels = sampleContext.getImageData(0, 0, width, height).data;

				const output = context.createImageData(width, height);
				const outputPixels = output.data;
				const switchPoints = new Uint8Array(width * height);
				fillRandomSwitchPoints(switchPoints);

				const startedAt = performance.now();
				const draw = (now: number) => {
					const elapsed = now - startedAt;
					const switchThreshold = Math.min(
						255,
						Math.floor((elapsed / MAGNETIC_PIXEL_DURATION_MS) * 256),
					);

					for (
						let index = 0, offset = 0;
						index < switchPoints.length;
						index++, offset += 4
					) {
						const source =
							switchPoints[index] > switchThreshold ? fromPixels : toPixels;
						outputPixels[offset] = source[offset];
						outputPixels[offset + 1] = source[offset + 1];
						outputPixels[offset + 2] = source[offset + 2];
						outputPixels[offset + 3] = 255;
					}

					context.putImageData(output, 0, 0);
					if (elapsed < MAGNETIC_PIXEL_DURATION_MS) {
						animationFrame = window.requestAnimationFrame(draw);
					} else {
						onCompleteRef.current();
					}
				};

				draw(startedAt);
			} catch {
				if (!cancelled) onCompleteRef.current();
			}
		};

		void renderTransition();
		return () => {
			cancelled = true;
			window.cancelAnimationFrame(animationFrame);
		};
	}, [transition]);

	return (
		<span
			aria-hidden="true"
			className="pointer-events-none absolute inset-0 block"
		>
			<img
				src={transition.from.src}
				alt=""
				className="absolute inset-0 block h-full w-full object-cover"
				width={1440}
				height={810}
				decoding="async"
			/>
			<canvas
				ref={canvasRef}
				className="absolute inset-0 block h-full w-full [image-rendering:pixelated]"
			/>
		</span>
	);
}

export default function GamePosterCarousel({
	posters,
	theme,
	label,
}: {
	posters: readonly GamePoster[];
	theme: Theme;
	label: string;
}) {
	const { t } = useI18n();
	const [currentIndex, setCurrentIndex] = useState(0);
	const [transition, setTransition] = useState<MagneticTransition | null>(null);
	const [postersReady, setPostersReady] = useState(false);
	const [hasKeyboardFocusWithin, setHasKeyboardFocusWithin] = useState(false);
	const [isInViewport, setIsInViewport] = useState(true);
	const figureRef = useRef<HTMLElement>(null);
	const current = posters[currentIndex];
	const hasMultiplePosters = posters.length > 1;

	useEffect(() => {
		if (!hasMultiplePosters) return;
		const figure = figureRef.current;
		if (!figure || !("IntersectionObserver" in window)) return;

		const observer = new IntersectionObserver(
			([entry]) => setIsInViewport(entry?.isIntersecting ?? false),
			{ threshold: 0.2 },
		);
		observer.observe(figure);
		return () => observer.disconnect();
	}, [hasMultiplePosters]);

	useEffect(() => {
		if (!hasMultiplePosters) return;
		let cancelled = false;
		void Promise.all(posters.map((poster) => prepareImage(poster.src, "low")))
			.then(() => {
				if (!cancelled) setPostersReady(true);
			})
			.catch(() => undefined);
		return () => {
			cancelled = true;
		};
	}, [hasMultiplePosters, posters]);

	const selectPoster = (nextIndex: number) => {
		if (transition || nextIndex === currentIndex) return;
		const next = posters[nextIndex];
		if (!next) return;

		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setCurrentIndex(nextIndex);
			return;
		}

		setTransition({ from: current, to: next });
		setCurrentIndex(nextIndex);
	};

	const autoplayPaused =
		!postersReady ||
		transition !== null ||
		hasKeyboardFocusWithin ||
		!isInViewport;

	useEffect(() => {
		if (
			!hasMultiplePosters ||
			autoplayPaused ||
			window.matchMedia("(prefers-reduced-motion: reduce)").matches
		) {
			return;
		}

		let timeout = 0;
		const schedule = () => {
			if (document.visibilityState !== "visible") return;
			timeout = window.setTimeout(() => {
				const nextIndex = (currentIndex + 1) % posters.length;
				const next = posters[nextIndex];
				if (!next) return;

				setTransition({ from: current, to: next });
				setCurrentIndex(nextIndex);
			}, MAGNETIC_AUTOPLAY_DELAY_MS);
		};
		const handleVisibilityChange = () => {
			window.clearTimeout(timeout);
			schedule();
		};

		schedule();
		document.addEventListener("visibilitychange", handleVisibilityChange);
		return () => {
			window.clearTimeout(timeout);
			document.removeEventListener("visibilitychange", handleVisibilityChange);
		};
	}, [autoplayPaused, current, currentIndex, hasMultiplePosters, posters]);

	return (
		<figure
			ref={figureRef}
			className="mx-auto w-full max-w-4xl"
			aria-label={
				hasMultiplePosters ? `${label} · ${t("about.playing.carousel")}` : label
			}
			data-source={current.sourceUrl}
			onPointerDownCapture={() => setHasKeyboardFocusWithin(false)}
			onFocusCapture={(event) =>
				setHasKeyboardFocusWithin(
					event.target instanceof Element &&
						event.target.matches(":focus-visible"),
				)
			}
			onBlurCapture={(event) => {
				const nextTarget = event.relatedTarget;
				if (
					!(nextTarget instanceof Node) ||
					!event.currentTarget.contains(nextTarget)
				) {
					setHasKeyboardFocusWithin(false);
				}
			}}
		>
			<div
				className="relative isolate aspect-video w-full overflow-hidden rounded-[4px]"
				style={{
					backgroundColor: theme.bgDeep,
					border: `1px solid ${theme.borderLight}`,
				}}
			>
				<img
					src={current.src}
					alt={t(current.altKey)}
					className="block h-full w-full object-cover"
					width={1440}
					height={810}
					decoding="async"
					fetchPriority="high"
					draggable={false}
				/>
				{transition && (
					<MagneticPixelField
						transition={transition}
						onComplete={() => setTransition(null)}
					/>
				)}
			</div>

			{hasMultiplePosters && (
				<div className="mt-5 flex items-center justify-center">
					<div className="flex items-center justify-center gap-4">
						{posters.map((item, index) => {
							const selected = index === currentIndex;
							return (
								<button
									key={item.src}
									type="button"
									onClick={() => selectPoster(index)}
									disabled={transition !== null}
									aria-label={`${index + 1} · ${item.title}`}
									aria-current={selected ? "true" : undefined}
									className="h-3.5 w-3.5 cursor-pointer rounded-full outline-none disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-3"
									style={{
										backgroundColor: item.accent,
										boxShadow: selected
											? `0 0 0 2px ${theme.bg}, 0 0 0 3px ${theme.accent}`
											: `0 0 0 1px ${theme.border}`,
										outlineColor: theme.accent,
										transform: selected ? "scale(1.12)" : undefined,
									}}
								/>
							);
						})}
					</div>
				</div>
			)}

			<figcaption
				className="mt-4 text-center text-[10px] font-medium tracking-[0.13em] sm:text-[11px]"
				style={{ color: theme.textSec }}
			>
				{current.title}&nbsp; · &nbsp;{current.credit}
			</figcaption>
		</figure>
	);
}
