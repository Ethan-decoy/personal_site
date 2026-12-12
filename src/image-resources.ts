import { scheduleIdlePreload } from "./idle-preload";

export type ImageLoadPriority = "high" | "low" | "auto";

type ImageCacheEntry = {
	image: HTMLImageElement;
	promise: Promise<HTMLImageElement>;
};

type ImageFactory = () => HTMLImageElement;

export function createImageResourceCache(
	createImage: ImageFactory = () => new Image(),
) {
	const entries = new Map<string, ImageCacheEntry>();

	const prepare = (
		source: string,
		priority: ImageLoadPriority = "auto",
	): Promise<HTMLImageElement> => {
		const cached = entries.get(source);
		if (cached) {
			if (priority === "high" && cached.image.fetchPriority !== "high") {
				cached.image.fetchPriority = "high";
			} else if (priority === "auto" && cached.image.fetchPriority === "low") {
				cached.image.fetchPriority = "auto";
			}
			return cached.promise;
		}

		const image = createImage();
		image.decoding = "async";
		image.fetchPriority = priority;
		const promise = new Promise<HTMLImageElement>((resolve, reject) => {
			image.addEventListener(
				"load",
				() => {
					void image
						.decode()
						.catch(() => undefined)
						.finally(() => resolve(image));
				},
				{ once: true },
			);
			image.addEventListener(
				"error",
				() => reject(new Error(`Unable to load image: ${source}`)),
				{ once: true },
			);
		});
		const entry = { image, promise };
		entries.set(source, entry);
		void promise.catch(() => {
			if (entries.get(source) === entry) entries.delete(source);
		});
		image.src = source;
		return promise;
	};

	return { prepare };
}

const sharedImageCache = createImageResourceCache();

export function prepareImage(
	source: string,
	priority: ImageLoadPriority = "auto",
): Promise<HTMLImageElement> {
	return sharedImageCache.prepare(source, priority);
}

export function scheduleImageWarmup(
	sources: readonly string[],
	options: { timeout?: number } = {},
) {
	return scheduleIdlePreload(() => {
		for (const source of new Set(sources)) {
			void prepareImage(source, "low").catch(() => undefined);
		}
	}, options.timeout ?? 1_800);
}
