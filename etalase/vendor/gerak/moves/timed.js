import { identity } from "../core/index.js";
import { checkFinite, checkMs } from "./check.js";
import { ease as curves } from "./math/ease.js";
import { clamp, mix } from "./math/numbers.js";
import { memo } from "./memo.js";
/** The share of the move done at `t`, or null once it has held its end for 1 ms. */
function shareAt(t, ms) {
    return t >= ms + 1 ? null : clamp(t / ms, 0, 1);
}
const easeToChecked = memo((params) => {
    checkMs("easeTo", params.ms);
    checkFinite("easeTo", params.to);
    return params;
});
/** Eases each property of `to` there over `ms`, from where it is; it sets its own speed. */
export const easeTo = (t, start, params) => {
    easeToChecked(params);
    const u = shareAt(t, params.ms);
    if (u === null)
        return null;
    if (u === 1)
        return { ...params.to };
    const eased = (params.ease ?? curves.cubicInOut)(u);
    const pose = {};
    for (const [name, target] of Object.entries(params.to))
        pose[name] = mix(start.pose[name] ?? identity(name), target, eased);
    return pose;
};
const arcChecked = memo((params) => {
    checkMs("arc", params.ms);
    checkFinite("arc", { ...params.to, height: params.height });
    return params;
});
/** Travels to `to` over `ms` along a path lifted by `height`, leaving at the speed it had and arriving
 * at rest. It always moves `y`, so it takes `y` over even when `to` has none. */
export const arc = (t, start, params) => {
    arcChecked(params);
    const u = shareAt(t, params.ms);
    if (u === null)
        return null;
    if (u === 1)
        return { ...params.to, y: params.to.y ?? start.pose.y ?? 0 };
    const seconds = params.ms / 1000;
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
    const h10 = u ** 3 - 2 * u ** 2 + u;
    const h01 = -2 * u ** 3 + 3 * u ** 2;
    const pose = {};
    const names = new Set([...Object.keys(params.to), "y"]);
    for (const name of names) {
        const from = start.pose[name] ?? identity(name);
        const target = params.to[name] ?? from;
        pose[name] = h00 * from + h10 * seconds * (start.speed[name] ?? 0) + h01 * target;
    }
    pose.y = (pose.y ?? 0) - params.height * 16 * u * u * (1 - u) * (1 - u);
    return pose;
};
const thrown = memo((params) => {
    checkMs("throwOut", params.ms);
    const gravity = params.gravity ?? 1200;
    const spin = params.spin ?? 0;
    checkFinite("throwOut", { vx: params.vx, vy: params.vy, gravity, spin });
    return { gravity, spin };
});
/** Flies off from where it is with its own speed plus `vx`, `vy`, falling under gravity, turning by
 * `spin` and fading out, over `ms`: an exit for `remove`. */
export const throwOut = (t, start, params) => {
    const { gravity, spin } = thrown(params);
    const u = shareAt(t, params.ms);
    if (u === null)
        return null;
    const s = (u * params.ms) / 1000;
    const pose = {
        x: (start.pose.x ?? 0) + ((start.speed.x ?? 0) + params.vx) * s,
        y: (start.pose.y ?? 0) + ((start.speed.y ?? 0) + params.vy) * s + 0.5 * gravity * s * s,
    };
    if (params.spin !== undefined)
        pose.rotate = (start.pose.rotate ?? 0) + ((start.speed.rotate ?? 0) + spin) * s;
    if (params.fade ?? true)
        pose.opacity = (start.pose.opacity ?? 1) * (1 - u);
    return pose;
};
