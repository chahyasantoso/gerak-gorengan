import { identity } from "../core/index.js";
import { checkFinite } from "./check.js";
import { smoothstep } from "./math/numbers.js";
import { memo } from "./memo.js";
const caught = memo((params) => {
    const ms = params.ms ?? 200;
    const offset = params.offset ?? {};
    checkFinite("follow", { ms, ...offset });
    if (ms < 0)
        throw new RangeError("follow: ms must be 0 or more.");
    return { ms, offset };
});
/** Joins `target`'s pose plus `offset` over `ms`, from where the element is and as fast as it moves,
 * then stays on it through every re-aim of the target. It never ends; for a clock run, not a value. */
export const follow = (t, start, params, world) => {
    const { ms, offset } = caught(params);
    const lead = world.poseOf(params.target, start.at + t);
    const share = smoothstep(ms === 0 ? 1 : Math.min(1, t / ms));
    const pose = {};
    for (const name of params.props ?? ["x", "y"]) {
        const goal = (lead[name] ?? identity(name)) + (offset[name] ?? 0);
        const own = (start.pose[name] ?? identity(name)) + ((start.speed[name] ?? 0) * t) / 1000;
        pose[name] = share === 1 ? goal : own + (goal - own) * share;
    }
    return pose;
};
