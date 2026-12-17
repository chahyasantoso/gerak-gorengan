import { identity } from "../core/index.js";
import { checkFinite } from "./check.js";
import { SPRING_DAMPING, SPRING_STIFFNESS, spring as springAt, springLanding, } from "./math/spring.js";
import { memo } from "./memo.js";
const SHIFTED = ["x", "y"];
function preparedOf(name, params, targets) {
    const options = {
        stiffness: params.stiffness ?? SPRING_STIFFNESS,
        damping: params.damping ?? SPRING_DAMPING,
    };
    checkFinite(name, { ...targets, ...options });
    if (!(options.stiffness > 0) || !(options.damping > 0))
        throw new RangeError(`${name}: stiffness and damping must be above 0.`);
    return { options, landing: springLanding(1, 0, options) };
}
/** Each property springs from `from` at `speed` to `to`; it lands on `to` exactly once its motion
 * is below a ten-thousandth of its size, holds there 1 ms, and then returns null. */
function settle(t, from, speed, to, spring) {
    let end = 0;
    for (const [name, target] of Object.entries(to))
        if ((from[name] ?? identity(name)) !== target || (speed[name] ?? 0) !== 0)
            end = spring.landing;
    if (t >= end + 1)
        return null;
    if (t >= end)
        return { ...to };
    const pose = {};
    for (const [name, target] of Object.entries(to)) {
        const offset = (from[name] ?? identity(name)) - target;
        pose[name] = target + springAt(offset, speed[name] ?? 0, t / 1000, spring.options).offset;
    }
    return pose;
}
/** Where a kick with no `rest` settles: an `add` lane's neutral, or where a `replace` lane's key began. */
function kickRest(mode, name, began) {
    switch (mode) {
        case "add":
            return identity(name);
        case "replace":
            return began;
    }
}
const springToPrepared = memo((params) => preparedOf("springTo", params, params.to));
/** Springs each property of `to` there, from where it is and as fast as it is moving. */
export const springTo = (t, start, params) => settle(t, start.pose, start.speed, params.to, springToPrepared(params));
/** A kick's spring, and per start where each kicked property begins, how fast, and where it settles. */
const kicked = memo((params) => {
    const spring = preparedOf("kick", params, params.speed);
    const legs = memo((start) => {
        const speed = {};
        const from = {};
        const to = {};
        for (const [name, added] of Object.entries(params.speed)) {
            const began = start.pose[name] ?? identity(name);
            speed[name] = (start.speed[name] ?? 0) + added;
            from[name] = began;
            to[name] = params.rest?.[name] ?? kickRest(start.mode, name, began);
        }
        checkFinite("kick", to);
        return { speed, from, to };
    });
    return { spring, legs };
});
/** Adds `speed` to each named property's speed and springs it to `rest`: its identity in an `add`
 * lane, where it began in a `replace` lane. A knock that rings and settles. */
export const kick = (t, start, params) => {
    const { spring, legs } = kicked(params);
    const { from, speed, to } = legs(start);
    return settle(t, from, speed, to, spring);
};
const shiftPrepared = memo((params) => {
    const targets = {};
    for (const name of SHIFTED) {
        const by = params.by[name];
        if (by !== undefined)
            targets[name] = by;
    }
    return preparedOf("shift", params, targets);
});
/** Adds `by` to `x` and `y` at the start and springs each back to 0, keeping the speed it had. */
export const shift = (t, start, params) => {
    const from = {};
    const to = {};
    for (const name of SHIFTED) {
        const by = params.by[name];
        if (by === undefined)
            continue;
        from[name] = (start.pose[name] ?? 0) + by;
        to[name] = 0;
    }
    return settle(t, from, start.speed, to, shiftPrepared(params));
};
