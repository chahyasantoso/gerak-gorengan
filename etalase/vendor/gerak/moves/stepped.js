const STEPPED = Symbol.for("gerak.stepped");
/** Global grid frame index at `time` ms for a `fps` grid. */
export function gridIndex(time, fps) {
    return Math.floor((time * fps) / 1000 + 1e-6);
}
/** Returns the `fps` of a move wrapped with `stepped`, or `undefined`. */
export function gridOf(move) {
    if (typeof move !== "function")
        return undefined;
    const value = Reflect.get(move, STEPPED);
    return typeof value === "number" ? value : undefined;
}
/** Asks `move` at `start.at + t` rounded down to a global grid of `options.fps` frames per second. */
export function stepped(move, options) {
    const { fps } = options;
    if (!Number.isFinite(fps) || fps <= 0)
        throw new RangeError("stepped: fps must be a finite number above 0.");
    const wrapped = (t, start, params, world) => {
        const snapped = (gridIndex(start.at + t, fps) * 1000) / fps - start.at;
        return move(Math.max(0, snapped), start, params, world);
    };
    Object.defineProperty(wrapped, STEPPED, { value: fps });
    return wrapped;
}
