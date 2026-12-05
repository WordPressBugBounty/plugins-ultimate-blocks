import { useState, useEffect, useRef } from "@wordpress/element";

export function useCounter(attributes) {
	const { startNumber, endNumber, animationDuration: duration } = attributes;
	const [counter, setCounter] = useState(0);
	const interval = useRef(null);
	useEffect(() => {
		setCounter(parseInt(startNumber ?? "0", 10));
		if (interval.current !== null) {
			clearInterval(interval.current);
			interval.current = null;
		}
		const startCount = parseInt(startNumber ?? "0", 10);
		const stopCounter = parseInt(endNumber, 10);
		const animationDuration = parseInt(duration, 10);
		const frameDuration = 1000 / 60;
		const totalFrames = Math.round((animationDuration * 1000) / frameDuration);

		// A duration of 0 (only possible from the code editor or pasted markup,
		// the sidebar control stops at 1) has no frames to animate, so the counter
		// stays on its start number. Before, the interval never reached its last
		// frame, never stopped, and showed "-Infinity".
		if (!(totalFrames > 0)) {
			return undefined;
		}

		const easeOutQuad = (t) => t * (2 - t);
		let frame = 0;
		const countTo = stopCounter - startCount;
		interval.current = setInterval(() => {
			frame++;

			const progress = easeOutQuad(frame / totalFrames);
			const currentCount = Math.round(countTo * progress) + startCount;

			if (
				parseInt(counter, 10) !== currentCount ||
				parseInt(counter, 10) >= currentCount
			) {
				setCounter(currentCount);
			}

			if (frame >= totalFrames) {
				clearInterval(interval.current);
				interval.current = null;
			}
		}, frameDuration);

		// Stop the animation when the block is removed or its settings change.
		return () => {
			if (interval.current !== null) {
				clearInterval(interval.current);
				interval.current = null;
			}
		};
	}, [startNumber, endNumber, duration]);

	return counter;
}
