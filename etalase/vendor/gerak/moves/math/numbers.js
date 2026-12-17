/** `value` in `[min, max]`; `NaN` propagates. */
export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
/** The number `share` of the way from `from` to `to`. */
export function mix(from, to, share) {
    return from + (to - from) * share;
}
/** 0 at `u` 0, 1 at `u` 1, flat at both ends: `u * u * (3 - 2 * u)`. */
export function smoothstep(u) {
    return u * u * (3 - 2 * u);
}
/** `t` wrapped into `[0, ms)`, so `0` and `k * ms` give the same bits. */
export function wrap(t, ms) {
    return ((t % ms) + ms) % ms;
}
/** Repeatable random numbers from 0 up to 1 for a seed, so a scattered scene is the same each run; use
 * it, never `Math.random()`. */
export function seeded(seed) {
    let state = Math.floor(seed) | 0;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
}
