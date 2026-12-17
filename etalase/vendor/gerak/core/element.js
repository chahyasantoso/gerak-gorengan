import { applyLane, identity } from "./compose.js";
import { envelopeAt } from "./envelope.js";
import { readValue, sampleTime, settling, valueAt, withSample } from "./value.js";
export function createLane(name, mode, order, index, weight) {
    return {
        name,
        mode,
        order,
        index,
        weight,
        runs: [],
        events: [],
        epoch: Number.NEGATIVE_INFINITY,
    };
}
/** The lanes from the lowest order up, ties in the order they were declared, the exit lane last. */
export function lanesInOrder(element) {
    element.ordered ??= [
        ...[...element.lanes].sort((a, b) => a.order - b.order || a.index - b.index),
        element.exit,
    ];
    return element.ordered;
}
/** Inserts a run, keeping the lane's runs ordered by start time and then by when they were made. */
export function insertRun(lane, run) {
    let i = lane.runs.length;
    while (i > 0) {
        const before = lane.runs[i - 1];
        if (before === undefined || before.startAt <= run.startAt)
            break;
        i -= 1;
    }
    lane.runs.splice(i, 0, run);
}
function weightAt(lane, time) {
    const weight = lane.weight;
    switch (weight.kind) {
        case "fixed":
            return Math.min(1, Math.max(0, weight.n));
        case "value":
            return Math.min(1, Math.max(0, readValue(weight.value, time)));
    }
}
/** The element's pose at `time`: every lane below `stop` composed over the rest pose. */
export function compose(element, time, stop) {
    let pose = { ...element.rest };
    for (const lane of lanesInOrder(element)) {
        if (lane === stop)
            break;
        const envelope = envelopeAt(lane.events, time, lane.epoch);
        const own = lanePose(element, lane, time, undefined, envelope.epoch);
        if (Object.keys(own).length > 0)
            pose = applyLane(pose, own, lane.mode, weightAt(lane, time) * envelope.weight);
    }
    return pose;
}
/** A lane's own pose at `time`: for each property, the latest run that has claimed it. With a cut,
 * only the runs before the cut's run and that run's segments before `before` count. */
export function lanePose(element, lane, time, cut, epoch = envelopeAt(lane.events, time, lane.epoch).epoch) {
    const counted = [];
    for (const run of lane.runs) {
        if (cut !== undefined && run === cut.run) {
            if (run.startAt <= time && run.startAt >= epoch)
                counted.push({ run, limit: cut.before });
            break;
        }
        if (run.startAt > time || run.startAt < epoch)
            continue;
        counted.push({ run, limit: run.segments.length });
    }
    const claimed = new Set();
    const pose = {};
    for (let i = counted.length - 1; i >= 0; i -= 1) {
        const entry = counted[i];
        if (entry === undefined)
            continue;
        const own = runPose(element, entry.run, time, entry.limit);
        if (own !== undefined)
            for (const [name, value] of Object.entries(own))
                if (!claimed.has(name))
                    pose[name] = value;
        for (const name of claims(element, entry.run, time, entry.limit))
            claimed.add(name);
    }
    return pose;
}
/** Every property the run has returned by `time`, in segments before `limit`. */
export function claims(element, run, time, limit = run.segments.length) {
    const names = new Set(run.claimed);
    run.segments.forEach((segment, i) => {
        if (i >= limit || segment.from > time)
            return;
        switch (segment.kind) {
            case "move":
                for (const name of learn(element, run, i).props)
                    names.add(name);
                break;
            case "stop":
                break;
        }
    });
    return names;
}
function segmentAt(run, time, limit) {
    for (let i = Math.min(limit, run.segments.length) - 1; i >= 0; i -= 1) {
        const segment = run.segments[i];
        if (segment !== undefined && segment.from <= time)
            return i;
    }
    return -1;
}
/** The run's own pose at `time` from its segments before `limit`, or undefined before it starts. */
export function runPose(element, run, time, limit = run.segments.length) {
    const i = segmentAt(run, time, limit);
    const segment = run.segments[i];
    if (segment === undefined)
        return undefined;
    switch (segment.kind) {
        case "stop":
            segment.frozen ??= runPose(element, run, segment.from, i) ?? {};
            return segment.frozen;
        case "move": {
            const learned = learn(element, run, i);
            return {
                ...learned.held,
                ...movePose(segment.step, learned, run.time, time - segment.from, time),
            };
        }
    }
}
function movePose(step, learned, value, t, time) {
    if (value === undefined) {
        const pose = step(t, learned.start);
        if (pose === null)
            return restOf(step, learned, t);
        if (t > learned.seen)
            learned.seen = t;
        return pose;
    }
    if (!ended(learned, time)) {
        const pose = step(readValue(value, time), learned.start);
        if (pose !== null)
            return pose;
    }
    return learned.rest ?? pick(learned.start.pose, learned.props);
}
/** Whether the run's segment at `time` is still moving: started, on the clock and not yet null,
 * or on a smoothed value that has not yet landed. */
export function moving(element, run, time) {
    const i = segmentAt(run, time, run.segments.length);
    const segment = run.segments[i];
    if (segment === undefined)
        return false;
    switch (segment.kind) {
        case "stop":
            return false;
        case "move": {
            if (run.time !== undefined)
                return settling(run.time, time);
            const learned = learn(element, run, i);
            return segment.step(time - segment.from, learned.start) !== null;
        }
    }
}
/** Where the run is at clock `time`: before its start, moving, past the null of its move, or stopped. */
export function runStatus(element, run, time) {
    const i = segmentAt(run, time, run.segments.length);
    const segment = run.segments[i];
    if (segment === undefined)
        return "waiting";
    switch (segment.kind) {
        case "stop":
            return "stopped";
        case "move": {
            const learned = learn(element, run, i);
            if (run.time !== undefined)
                return ended(learned, time) ? "ended" : "running";
            return segment.step(time - segment.from, learned.start) === null ? "ended" : "running";
        }
    }
}
function ended(learned, time) {
    return learned.endedAt !== undefined && sampleTime(time) >= learned.endedAt;
}
/** Marks each run on `value` whose move returns null for the number set at `at` as ended there,
 * resting at the pose it had for `before`, the number the value had until then. */
export function endValueRuns(element, value, at, before) {
    for (const lane of lanesInOrder(element))
        for (const run of lane.runs) {
            if (run.time !== value)
                continue;
            const i = segmentAt(run, at, run.segments.length);
            const segment = run.segments[i];
            if (segment === undefined)
                continue;
            switch (segment.kind) {
                case "stop":
                    break;
                case "move": {
                    const learned = learn(element, run, i);
                    if (learned.endedAt !== undefined)
                        break;
                    if (segment.step(valueAt(value, at), learned.start) !== null)
                        break;
                    learned.endedAt = at;
                    learned.rest =
                        segment.step(before, learned.start) ?? pick(learned.start.pose, learned.props);
                    break;
                }
            }
        }
}
/** The pose at the last whole ms of the move's time at which it returned one; `t` is a time it returned
 * null. The search starts from the last whole ms at or before a time it was seen returning one. */
function restOf(step, learned, t) {
    if (learned.rest !== undefined)
        return learned.rest;
    let low = Math.floor(learned.seen);
    const first = step(low, learned.start);
    if (first === null) {
        learned.rest = {};
        return learned.rest;
    }
    let lowPose = first;
    let high = Math.max(1, Math.ceil(t));
    while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        const pose = step(middle, learned.start);
        if (pose === null)
            high = middle;
        else {
            low = middle;
            lowPose = pose;
        }
    }
    learned.rest = lowPose;
    return lowPose;
}
function pick(pose, names) {
    const out = {};
    for (const name of names) {
        const value = pose[name];
        if (value !== undefined)
            out[name] = value;
    }
    return out;
}
/** The segment's start, learned once: its lane's own pose and speed at its start per property;
 * one nothing in the lane has written comes from below, or is the identity. */
export function learn(element, run, i) {
    const segment = run.segments[i];
    if (segment === undefined)
        throw new RangeError(`gerak: run ${run.id} has no segment ${i}`);
    switch (segment.kind) {
        case "stop":
            throw new RangeError(`gerak: segment ${i} of run ${run.id} is a stop`);
        case "move":
            return segment.learned ?? learnMove(element, run, i, segment);
    }
}
function learnMove(element, run, i, segment) {
    const lane = run.lane;
    const at = segment.from;
    const epoch = envelopeAt(lane.events, at, lane.epoch).epoch;
    const viewAt = (time) => {
        const own = lanePose(element, lane, time, { run, before: i }, epoch);
        const below = compose(element, time, lane);
        const names = new Set([
            ...Object.keys(element.rest),
            ...Object.keys(below),
            ...Object.keys(own),
        ]);
        const view = {};
        for (const name of names)
            view[name] = own[name] ?? fallback(lane.mode, below, name);
        return view;
    };
    return withSample(undefined, () => {
        const now = viewAt(at);
        const before = withSample(at, () => viewAt(at - 1));
        const speed = {};
        for (const [name, value] of Object.entries(now))
            speed[name] = (value - (before[name] ?? value)) * 1000;
        const mode = lane.mode;
        const probe = segment.step(0, { at, pose: now, speed, mode });
        const props = new Set(probe === null ? [] : Object.keys(probe));
        // A key the move returns that nothing has written starts at its identity, at rest.
        for (const name of props)
            if (!(name in now)) {
                now[name] = identity(name);
                speed[name] = 0;
            }
        const held = {};
        if (i > 0)
            for (const [name, value] of Object.entries(runPose(element, run, at, i) ?? {}))
                if (!props.has(name))
                    held[name] = value;
        const begun = { at, pose: pick(now, props), speed: pick(speed, props), mode };
        const done = run.time !== undefined && segment.step(readValue(run.time, at), begun) === null;
        const learned = {
            start: begun,
            props,
            held,
            rest: undefined,
            endedAt: done ? at : undefined,
            seen: 0,
        };
        segment.learned = learned;
        return learned;
    });
}
function fallback(mode, below, name) {
    switch (mode) {
        case "replace":
            return below[name] ?? identity(name);
        case "add":
            return identity(name);
    }
}
/** Forgets what segments starting at or after `time` learned, since a call at `time` may change it. */
export function forget(element, time) {
    for (const lane of lanesInOrder(element))
        for (const run of lane.runs)
            for (const segment of run.segments) {
                if (segment.from < time)
                    continue;
                switch (segment.kind) {
                    case "move":
                        segment.learned = undefined;
                        break;
                    case "stop":
                        segment.frozen = undefined;
                        break;
                }
            }
}
/** Learns, now, every segment that starts at or before `now` and has not learned yet. */
export function learnStarted(element, now) {
    for (const lane of lanesInOrder(element))
        for (const run of lane.runs)
            run.segments.forEach((segment, i) => {
                if (segment.from > now)
                    return;
                switch (segment.kind) {
                    case "move":
                        learn(element, run, i);
                        break;
                    case "stop":
                        runPose(element, run, segment.from, i + 1);
                        break;
                }
            });
}
/** Whether every property the run has claimed by `time` has been claimed by a later run in its lane. */
export function takenOver(element, run, time) {
    if (run.dropped)
        return true;
    if (run.startAt > time || run.segments.some((segment) => segment.from > time))
        return false;
    const lane = run.lane;
    const at = lane.runs.indexOf(run);
    if (at < 0)
        return true;
    const later = new Set();
    for (const other of lane.runs.slice(at + 1))
        if (other.startAt <= time)
            for (const name of claims(element, other, time))
                later.add(name);
    for (const name of claims(element, run, time))
        if (!later.has(name))
            return false;
    return true;
}
/** Drops what no query at or after `time` can see: runs a release emptied out, runs a later run
 * has fully taken over, and segments a later segment replaced. */
export function prune(element, time) {
    for (const lane of lanesInOrder(element)) {
        const envelope = envelopeAt(lane.events, time, lane.epoch);
        if (!envelope.fading && envelope.weight === 1) {
            lane.epoch = envelope.epoch;
            lane.events = lane.events.filter((event) => event.at > time);
        }
        const kept = lane.runs.filter((run) => {
            const gone = run.startAt < envelope.epoch || takenOver(element, run, time);
            if (gone)
                run.dropped = true;
            return !gone;
        });
        lane.runs.splice(0, lane.runs.length, ...kept);
        for (const run of lane.runs)
            fold(element, run, time);
    }
}
function fold(element, run, time) {
    const last = run.segments.length - 1;
    const latest = run.segments[last];
    if (last < 1 || latest === undefined || latest.from > time)
        return;
    switch (latest.kind) {
        case "move":
            learn(element, run, last);
            break;
        case "stop":
            runPose(element, run, latest.from, last + 1);
            break;
    }
    for (const name of claims(element, run, time, last))
        run.claimed.add(name);
    run.segments = [latest];
}
