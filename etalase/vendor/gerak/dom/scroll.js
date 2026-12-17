import { clamp } from "../moves/math/numbers.js";
function axisOf(axis) {
    switch (axis) {
        case "y":
            return {
                scrollOffset: (target) => target.scrollTop,
                scrollSize: (target) => target.scrollHeight,
                clientSize: (target) => target.clientHeight,
                rectStart: (rect) => rect.top,
                rectEnd: (rect) => rect.bottom,
                rectSize: (rect) => rect.height,
                windowSize: () => window.innerHeight,
            };
        case "x":
            return {
                scrollOffset: (target) => target.scrollLeft,
                scrollSize: (target) => target.scrollWidth,
                clientSize: (target) => target.clientWidth,
                rectStart: (rect) => rect.left,
                rectEnd: (rect) => rect.right,
                rectSize: (rect) => rect.width,
                windowSize: () => window.innerWidth,
            };
    }
}
function readScroll(options) {
    const container = options?.container;
    const section = options?.section;
    const axis = axisOf(options?.axis ?? "y");
    if (section === undefined) {
        const target = container ?? document.scrollingElement ?? document.documentElement;
        const range = axis.scrollSize(target) - axis.clientSize(target);
        return range <= 0 ? 0 : clamp(axis.scrollOffset(target) / range, 0, 1);
    }
    const viewRect = container?.getBoundingClientRect();
    const viewStart = viewRect !== undefined ? axis.rectStart(viewRect) : 0;
    const viewSize = viewRect !== undefined ? axis.rectSize(viewRect) : axis.windowSize();
    const viewEnd = viewRect !== undefined ? axis.rectEnd(viewRect) : viewSize;
    const rect = section.getBoundingClientRect();
    const rectStart = axis.rectStart(rect);
    const rectSize = axis.rectSize(rect);
    const span = options?.span ?? "pass";
    switch (span) {
        case "pass": {
            const denom = rectSize + viewSize;
            return denom <= 0 ? 0 : clamp((viewEnd - rectStart) / denom, 0, 1);
        }
        case "pin": {
            const denom = rectSize - viewSize;
            return denom <= 0
                ? rectStart <= viewStart
                    ? 1
                    : 0
                : clamp((viewStart - rectStart) / denom, 0, 1);
        }
        default: {
            const never = span;
            return never;
        }
    }
}
/** Drives an engine `Value` in `[0, 1]` from page, container or section scroll. */
export function scrollValue(engine, options) {
    let current = readScroll(options);
    const value = engine.value(current);
    const stops = new Set();
    let stopped = false;
    const update = () => {
        if (stopped)
            return;
        const next = readScroll(options);
        if (next === current)
            return;
        current = next;
        value.set(next);
    };
    const scrollTarget = options?.container ?? window;
    scrollTarget.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    let observer;
    if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(update);
        const observed = new Set();
        if (document.documentElement !== null)
            observed.add(document.documentElement);
        if (options?.container !== undefined)
            observed.add(options.container);
        if (options?.section !== undefined)
            observed.add(options.section);
        for (const target of observed)
            observer.observe(target);
    }
    return {
        value,
        cross: (at, listener) => {
            if (stopped)
                return () => { };
            const off = engine.cross(value, at, listener);
            const stop = () => {
                stops.delete(stop);
                off();
            };
            stops.add(stop);
            return stop;
        },
        stop: () => {
            if (stopped)
                return;
            stopped = true;
            scrollTarget.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
            observer?.disconnect();
            for (const off of [...stops])
                off();
            stops.clear();
        },
    };
}
/** Reports whether the user has requested reduced motion via `prefers-reduced-motion: reduce`. */
export function reducedMotion() {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
}
