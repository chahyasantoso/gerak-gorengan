import { spring, springLanding } from "../moves/math/spring.js";
const SPEED_WINDOW = 100;
let sampleAt;
export function createValueState(id, initial) {
    return {
        kind: "set",
        id,
        history: [{ at: Number.NEGATIVE_INFINITY, n: initial, jump: false }],
        smoothed: [],
    };
}
export function createSmoothState(id, source, at, options) {
    const initial = valueAt(source, at);
    const state = {
        kind: "smooth",
        id,
        source,
        options,
        segments: [
            {
                at: Number.NEGATIVE_INFINITY,
                offset: 0,
                speed: 0,
                to: initial,
                lands: Number.NEGATIVE_INFINITY,
            },
        ],
    };
    source.smoothed.push(state);
    return state;
}
function smoothSegmentAt(value, time) {
    for (let i = value.segments.length - 1; i >= 0; i -= 1) {
        const entry = value.segments[i];
        if (entry !== undefined && entry.at <= time)
            return entry;
    }
    const first = value.segments[0];
    if (first !== undefined)
        return first;
    return {
        at: Number.NEGATIVE_INFINITY,
        offset: 0,
        speed: 0,
        to: 0,
        lands: Number.NEGATIVE_INFINITY,
    };
}
function smoothStateAt(value, time) {
    const segment = smoothSegmentAt(value, time);
    if (time >= segment.lands)
        return { n: segment.to, speed: 0 };
    const state = spring(segment.offset, segment.speed, (time - segment.at) / 1000, value.options);
    return { n: segment.to + state.offset, speed: state.speed };
}
/** The number the value had at `time`. */
export function valueAt(value, time) {
    switch (value.kind) {
        case "set": {
            for (let i = value.history.length - 1; i >= 0; i -= 1) {
                const entry = value.history[i];
                if (entry !== undefined && entry.at <= time)
                    return entry.n;
            }
            return value.history[0]?.n ?? 0;
        }
        case "smooth":
            return smoothStateAt(value, time).n;
    }
}
/** Rate of change in units per second at `time`. */
export function speedAt(value, time) {
    switch (value.kind) {
        case "set": {
            let latestIndex = -1;
            for (let i = value.history.length - 1; i >= 0; i -= 1) {
                const entry = value.history[i];
                if (entry !== undefined && Number.isFinite(entry.at) && entry.at <= time) {
                    latestIndex = i;
                    break;
                }
            }
            if (latestIndex < 0)
                return 0;
            const latest = value.history[latestIndex];
            if (latest === undefined || latest.jump || time - latest.at > SPEED_WINDOW)
                return 0;
            let start = 0;
            for (let i = latestIndex - 1; i >= 0; i -= 1) {
                if (value.history[i]?.jump) {
                    start = i;
                    break;
                }
            }
            const from = latest.at - SPEED_WINDOW;
            for (let i = start; i < latestIndex; i += 1) {
                const entry = value.history[i];
                if (entry !== undefined &&
                    Number.isFinite(entry.at) &&
                    entry.at >= from &&
                    entry.at < latest.at)
                    return ((latest.n - entry.n) / (latest.at - entry.at)) * 1000;
            }
            return 0;
        }
        case "smooth":
            return smoothStateAt(value, time).speed;
    }
}
/** Whether a smoothed value has not yet landed at `time`. A set value is never settling. */
export function settling(value, time) {
    switch (value.kind) {
        case "set":
            return false;
        case "smooth":
            return time < smoothSegmentAt(value, time).lands;
    }
}
/** Runs `work` with the start-sample time set to `at`, restoring the outer one afterwards. */
export function withSample(at, work) {
    const previous = sampleAt;
    sampleAt = at;
    try {
        return work();
    }
    finally {
        sampleAt = previous;
    }
}
/** Whether a segment's start is being learned, when reads one ms before it are linearised. */
export function sampling() {
    return sampleAt !== undefined;
}
/** Reads the value at `time`, or the linearised sample at `at - 1` while learning a segment's start. */
export function readValue(value, time) {
    if (sampleAt !== undefined && time === sampleAt - 1)
        return valueAt(value, sampleAt) - speedAt(value, sampleAt) / 1000;
    return valueAt(value, time);
}
/** The time an `ended` check on a value run compares against `endedAt`. */
export function sampleTime(time) {
    return sampleAt !== undefined && time === sampleAt - 1 ? sampleAt : time;
}
function setSmooth(value, at, to, keepFrom, jump) {
    const last = value.segments.at(-1);
    if (last !== undefined && last.at === at)
        value.segments.pop();
    if (jump) {
        value.segments.push({ at, offset: 0, speed: 0, to, lands: at });
    }
    else {
        const current = smoothStateAt(value, at);
        const offset = current.n - to;
        const speed = current.speed;
        const lands = at + springLanding(offset, speed, value.options);
        value.segments.push({ at, offset, speed, to, lands });
    }
    let first = 0;
    for (let i = 0; i < value.segments.length; i += 1) {
        const entry = value.segments[i];
        if (entry !== undefined && entry.at < keepFrom)
            first = i;
    }
    if (first > 0)
        value.segments = value.segments.slice(first);
}
/** Sets the value at `at` and updates its smoothed values, forgetting history before `keepFrom`. */
export function setValue(value, at, n, keepFrom, jump = false) {
    const last = value.history.at(-1);
    if (last !== undefined && last.at === at)
        value.history.pop();
    value.history.push({ at, n, jump });
    let first = 0;
    for (let i = 0; i < value.history.length; i += 1) {
        const entry = value.history[i];
        if (entry !== undefined && entry.at < keepFrom) {
            if (entry.jump && entry.at >= at - SPEED_WINDOW)
                break;
            first = i;
        }
    }
    if (first > 0)
        value.history = value.history.slice(first);
    for (const child of value.smoothed)
        setSmooth(child, at, n, keepFrom, jump);
}
