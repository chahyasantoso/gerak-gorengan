import { checkMs } from "./check.js";
import { clamp } from "./math/numbers.js";
/** Clamps `t` to `[0, options.ms]` (`{ ms }`) so a value-driven run never ends and plays backwards when
 * the value falls; throws if `move` returns null inside `[0, ms]`. */
export function scrub(move, options) {
    checkMs("scrub", options.ms);
    return (t, start, params, world) => {
        const pose = move(clamp(t, 0, options.ms), start, params, world);
        if (pose === null)
            throw new RangeError("scrub: move ended inside [0, ms].");
        return pose;
    };
}
