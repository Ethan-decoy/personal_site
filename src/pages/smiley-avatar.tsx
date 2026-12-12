import { useEffect, useRef } from "react";

// Primary-gaze measurements: 6.4 ± 2.4 s between blinks (PMID: 12137399).
// Empirical inter-blink intervals follow a log-normal distribution (PMID: 20944934).
const BLINK_INTERVAL_MEAN_MS = 6400;
const BLINK_INTERVAL_SD_MS = 2400;
const BLINK_LOG_VARIANCE = Math.log(
	1 + (BLINK_INTERVAL_SD_MS / BLINK_INTERVAL_MEAN_MS) ** 2,
);
const BLINK_LOG_SIGMA = Math.sqrt(BLINK_LOG_VARIANCE);
const BLINK_LOG_MU = Math.log(BLINK_INTERVAL_MEAN_MS) - BLINK_LOG_VARIANCE / 2;

function sampleBlinkInterval() {
	const firstUniform = Math.max(Math.random(), Number.EPSILON);
	const secondUniform = Math.random();
	const standardNormal =
		Math.sqrt(-2 * Math.log(firstUniform)) *
		Math.cos(2 * Math.PI * secondUniform);
	return Math.round(Math.exp(BLINK_LOG_MU + BLINK_LOG_SIGMA * standardNormal));
}

function whileVisible(query: string, start: () => () => void) {
	const media = window.matchMedia(query);
	let stop: (() => void) | undefined;
	const sync = () => {
		if (media.matches && document.visibilityState === "visible") {
			stop ??= start();
		} else {
			stop?.();
			stop = undefined;
		}
	};
	media.addEventListener("change", sync);
	document.addEventListener("visibilitychange", sync);
	sync();
	return () => {
		media.removeEventListener("change", sync);
		document.removeEventListener("visibilitychange", sync);
		stop?.();
	};
}

function blink(shape: HTMLElement) {
	let timer: number;
	const schedule = () => {
		shape.classList.remove("home-avatar-eyes-blinking");
		timer = window.setTimeout(() => {
			shape.classList.add("home-avatar-eyes-blinking");
		}, sampleBlinkInterval());
	};
	shape.addEventListener("animationend", schedule);
	schedule();
	return () => {
		shape.removeEventListener("animationend", schedule);
		window.clearTimeout(timer);
		shape.classList.remove("home-avatar-eyes-blinking");
	};
}

function trackPointer(face: HTMLElement, eyes: HTMLElement) {
	let centerX = 0;
	let centerY = 0;
	let currentX = 0;
	let currentY = 0;
	let targetX = 0;
	let targetY = 0;
	let frameId: number | null = null;

	const updateCenter = () => {
		const bounds = face.getBoundingClientRect();
		centerX = bounds.left + bounds.width / 2;
		centerY = bounds.top + bounds.height / 2;
	};

	const renderGaze = () => {
		currentX += (targetX - currentX) * 0.14;
		currentY += (targetY - currentY) * 0.14;
		eyes.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;

		if (
			Math.abs(targetX - currentX) > 0.01 ||
			Math.abs(targetY - currentY) > 0.01
		) {
			frameId = window.requestAnimationFrame(renderGaze);
		} else {
			frameId = null;
		}
	};

	const scheduleGaze = () => {
		if (frameId === null) {
			frameId = window.requestAnimationFrame(renderGaze);
		}
	};

	const followPointer = (event: PointerEvent) => {
		const horizontalRange = Math.max(window.innerWidth * 0.45, 1);
		const verticalRange = Math.max(window.innerHeight * 0.5, 1);
		const horizontalIntent = Math.max(
			-1,
			Math.min(1, (event.clientX - centerX) / horizontalRange),
		);
		const verticalIntent = Math.max(
			-1,
			Math.min(1, (event.clientY - centerY) / verticalRange),
		);

		targetX = horizontalIntent * 6;
		targetY = verticalIntent * 3;
		scheduleGaze();
	};

	const returnToCenter = () => {
		targetX = 0;
		targetY = 0;
		scheduleGaze();
	};

	const handlePointerOut = (event: PointerEvent) => {
		if (event.relatedTarget === null) returnToCenter();
	};

	updateCenter();
	window.addEventListener("pointermove", followPointer, { passive: true });
	window.addEventListener("pointerout", handlePointerOut);
	window.addEventListener("resize", updateCenter);
	window.addEventListener("scroll", updateCenter, { passive: true });
	window.addEventListener("blur", returnToCenter);

	return () => {
		window.removeEventListener("pointermove", followPointer);
		window.removeEventListener("pointerout", handlePointerOut);
		window.removeEventListener("resize", updateCenter);
		window.removeEventListener("scroll", updateCenter);
		window.removeEventListener("blur", returnToCenter);
		if (frameId !== null) window.cancelAnimationFrame(frameId);
		eyes.style.transform = "";
	};
}

export default function SmileyAvatar({
	accent,
	opacity,
}: {
	accent: string;
	opacity: number;
}) {
	const faceRef = useRef<HTMLDivElement>(null);
	const eyesRef = useRef<HTMLDivElement>(null);
	const eyeShapeRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const face = faceRef.current;
		const eyes = eyesRef.current;
		const eyeShape = eyeShapeRef.current;
		if (!face || !eyes || !eyeShape) return;

		const motion = "(prefers-reduced-motion: no-preference)";
		const stopBlink = whileVisible(motion, () => blink(eyeShape));
		const stopGaze = whileVisible(
			`${motion} and (min-width: 768px) and (hover: hover) and (pointer: fine)`,
			() => trackPointer(face, eyes),
		);
		return () => {
			stopBlink();
			stopGaze();
		};
	}, []);

	const mask = `url(${import.meta.env.BASE_URL}assets/avatar.svg) center/contain no-repeat`;

	return (
		<div
			ref={faceRef}
			aria-hidden="true"
			className="home-avatar-mark pointer-events-none relative motion-safe:transition-opacity duration-300"
			style={{
				transform: "rotate(6deg)",
				opacity,
			}}
		>
			<div
				className="absolute inset-0"
				style={{
					WebkitMask: mask,
					mask,
					backgroundColor: accent,
					clipPath: "inset(48% 0 0)",
				}}
			/>
			<div ref={eyesRef} className="absolute inset-0 will-change-transform">
				<div
					ref={eyeShapeRef}
					className="absolute inset-0 will-change-transform"
					style={{
						WebkitMask: mask,
						mask,
						backgroundColor: accent,
						clipPath: "inset(0 0 52% 0)",
						transformOrigin: "50% 39%",
					}}
				/>
			</div>
		</div>
	);
}
