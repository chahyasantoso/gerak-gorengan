import { SPRING_DAMPING, SPRING_STIFFNESS } from "../moves/math/spring.js";
import { envelopeAt, insertEvent } from "./envelope.js";
import { compose, createLane, endValueRuns, forget, insertRun, lanesInOrder, learnStarted, moving, prune, runStatus, takenOver, } from "./element.js";
import { createStarts } from "./starts.js";
import { createSmoothState, createValueState, sampling, settling, setValue, speedAt, valueAt, } from "./value.js";
const MAIN = "main";
const FULL = { kind: "fixed", n: 1 };
function fireCrossings(entries, prev, next, onError) {
    if (entries.size === 0 || next === prev || Number.isNaN(prev) || Number.isNaN(next))
        return;
    const direction = next > prev ? "forward" : "back";
    const passed = [];
    for (const entry of entries) {
        if (direction === "forward"
            ? prev < entry.at && next >= entry.at
            : prev >= entry.at && next < entry.at)
            passed.push(entry);
    }
    if (passed.length === 0)
        return;
    passed.sort((a, b) => direction === "forward" ? a.at - b.at || a.order - b.order : b.at - a.at || a.order - b.order);
    for (const entry of passed) {
        if (!entries.has(entry))
            continue;
        try {
            entry.listener(direction);
        }
        catch (error) {
            entries.delete(entry);
            onError(error);
        }
    }
}
function isExit(args) {
    return typeof args[0] === "function";
}
function derived(t, start, params, world) {
    return params.fn(...params.inputs.map((input) => world.poseOf(input, start.at + t)));
}
/** Input element ids when `move` is the engine's derived move, else `undefined`. */
export function derivedInputs(move, params) {
    if (move !== derived || typeof params !== "object" || params === null)
        return undefined;
    const inputs = Reflect.get(params, "inputs");
    if (!Array.isArray(inputs))
        return undefined;
    const ids = [];
    for (const item of inputs) {
        if (typeof item !== "object" || item === null)
            continue;
        const id = Reflect.get(item, "id");
        if (typeof id === "number")
            ids.push(id);
    }
    return ids;
}
function samePose(a, b) {
    const names = Object.keys(a);
    if (names.length !== Object.keys(b).length)
        return false;
    return names.every((name) => a[name] === b[name]);
}
export function createEngine(options) {
    const { clock, writer } = options;
    const elements = new Set();
    const ownHandles = new WeakSet();
    const pendingCuts = new Set();
    /** Elements one of whose moves has read another element through `world.poseOf`. */
    const readers = new Set();
    /** Elements with a segment that may not have learned yet, by the time it starts. */
    const starts = createStarts();
    /** For each value, the elements that run on it or weight a lane by it, and the other way round. */
    const users = new WeakMap();
    const uses = new Map();
    const byId = new Map();
    /** For each element, the elements derived from it. */
    const derivedFrom = new Map();
    const reading = new Set();
    /** The last pose `world.poseOf` composed for each element, until a run, lane or value changes. */
    const read = new Map();
    let horizon = Number.NEGATIVE_INFINITY;
    const world = {
        poseOf: (element, time) => {
            const state = byId.get(element.id);
            if (state === undefined)
                throw new RangeError(`gerak: element ${element.id} is not in this engine's page`);
            if (time < horizon)
                throw new RangeError(`gerak: ${time} is older than the engine keeps (${horizon})`);
            const known = read.get(state);
            if (known !== undefined && known.time === time && !sampling())
                return { ...known.pose };
            if (reading.has(element.id))
                throw new RangeError(`gerak: element ${element.id} follows itself through a loop`);
            reading.add(element.id);
            try {
                const pose = compose(state, time);
                if (!sampling())
                    read.set(state, { time, pose });
                return { ...pose };
            }
            finally {
                reading.delete(element.id);
            }
        },
    };
    const listeners = new Set();
    const values = new WeakMap();
    let ids = 0;
    let seq = 0;
    let scheduled = false;
    let dirty = false;
    let failed;
    const guard = (run, step) => (t, start) => {
        try {
            return step(t, start);
        }
        catch (error) {
            failed ??= run;
            throw error;
        }
    };
    /** The step a run on `time` takes: on a smoothed value, a move that returns null throws. */
    const stepOn = (time, step) => {
        if (time === undefined)
            return step;
        switch (time.kind) {
            case "set":
                return step;
            case "smooth":
                return (t, start) => {
                    const pose = step(t, start);
                    if (pose === null)
                        throw new RangeError("gerak: a move on a smoothed value must not return null; wrap it with scrub");
                    return pose;
                };
        }
    };
    const emit = (call) => {
        for (const listener of listeners)
            listener(call);
    };
    const schedule = () => {
        if (scheduled)
            return;
        scheduled = true;
        clock.schedule(tick);
    };
    const watchers = new Set();
    const setCrossings = new WeakMap();
    const watchedCrossings = new WeakMap();
    let crossOrder = 0;
    const timeSignal = {
        get current() {
            return clock.now();
        },
        get speed() {
            return 1000;
        },
    };
    const stateOf = (value) => {
        if (value === timeSignal)
            throw new TypeError("gerak: engine.time() cannot be a run's time, a lane's weight or a smooth source");
        const state = values.get(value);
        if (state === undefined)
            throw new TypeError("gerak: this value was not made by this engine");
        return state;
    };
    const laneWeight = (weight) => {
        switch (typeof weight) {
            case "number":
                return { kind: "fixed", n: weight };
            case "object":
                return { kind: "value", value: stateOf(weight) };
        }
    };
    const weightCall = (weight) => {
        if (weight === undefined)
            return undefined;
        switch (weight.kind) {
            case "fixed":
                return weight;
            case "value":
                return { kind: "value", value: weight.value.id };
        }
    };
    const weightSettling = (weight, now) => {
        switch (weight.kind) {
            case "fixed":
                return false;
            case "value":
                return settling(weight.value, now);
        }
    };
    const removedBy = (element, now) => element.removeAt !== undefined && now >= element.removeAt;
    const active = (element, now) => {
        if (element.written === undefined || element.removeAt !== undefined)
            return true;
        for (const lane of lanesInOrder(element)) {
            if (weightSettling(lane.weight, now) ||
                envelopeAt(lane.events, now, lane.epoch).fading ||
                lane.events.some((event) => event.at > now))
                return true;
            for (const run of lane.runs)
                if (run.startAt > now || moving(element, run, now))
                    return true;
        }
        return false;
    };
    /** Cuts the element and every element derived from it, transitively, at the next frame. */
    const markCut = (element) => {
        const cutting = [element];
        const seen = new Set();
        for (let cut = cutting.pop(); cut !== undefined; cut = cutting.pop()) {
            if (seen.has(cut))
                continue;
            seen.add(cut);
            pendingCuts.add(cut);
            cutting.push(...(derivedFrom.get(cut) ?? []));
        }
    };
    const detach = (element) => {
        elements.delete(element);
        starts.forget(element);
        readers.delete(element);
        for (const used of uses.get(element) ?? [])
            users.get(used)?.delete(element);
        uses.delete(element);
        derivedFrom.delete(element);
        for (const dependents of derivedFrom.values())
            dependents.delete(element);
        byId.delete(element.id);
        read.delete(element);
        writer.detach(element.node);
        dirty = true;
    };
    const use = (element, value) => {
        const using = users.get(value) ?? new Set();
        using.add(element);
        users.set(value, using);
        const used = uses.get(element) ?? new Set();
        used.add(value);
        uses.set(element, used);
    };
    /** Fixes what every started segment learned, before a call at now changes them. */
    const settleBefore = () => {
        const now = clock.now();
        for (let next = starts.first(); next !== undefined && next.at <= now; next = starts.first()) {
            if (elements.has(next.item))
                learnStarted(next.item, now);
            starts.shift();
        }
        read.clear();
        return now;
    };
    /** After a call at now: the elements it can have changed forget and relearn what started at or
     * after it. Every other element neither changed nor reads one that did. */
    const relearn = (now, changed = elements) => {
        read.clear();
        for (const element of changed)
            forget(element, now);
        for (const element of changed)
            learnStarted(element, now);
    };
    /** The element a call changed, and every element that may read it. */
    const around = (element) => new Set([element, ...readers]);
    /** The run the last throw was blamed on, clearing the mark. */
    const takeFailed = () => {
        const run = failed;
        failed = undefined;
        return run;
    };
    /** Runs `work`; when a move throws, drops its run, relearns every element and runs `work` again. */
    const recover = (now, work, onError) => {
        while (true) {
            failed = undefined;
            try {
                return work();
            }
            catch (error) {
                let bad = takeFailed();
                // A dropped run never runs again, so its mark here would only repeat the same throw.
                if (bad === undefined || bad.dropped)
                    throw error;
                onError(error);
                while (bad !== undefined) {
                    drop(bad);
                    read.clear();
                    try {
                        relearn(now);
                        break;
                    }
                    catch (next) {
                        bad = takeFailed();
                        if (bad === undefined || bad.dropped)
                            throw next;
                    }
                }
            }
        }
    };
    const watchedAt = (source, now) => {
        switch (source.kind) {
            case "value":
                return valueAt(source.state, now);
            case "time":
                return now;
        }
    };
    const watchedMoving = (source, now) => {
        switch (source.kind) {
            case "value":
                return settling(source.state, now);
            case "time":
                return true;
        }
    };
    /** Calls each watcher whose value changed since it last passed one; a throwing watcher is stopped. */
    const runWatchers = (now, onError) => {
        let fired = false;
        for (const watcher of [...watchers]) {
            if (!watchers.has(watcher))
                continue;
            const n = watchedAt(watcher.source, now);
            const last = watcher.passed;
            if (last !== undefined && (last.n === n || (Number.isNaN(last.n) && Number.isNaN(n))))
                continue;
            watcher.passed = { n };
            fired = true;
            try {
                watcher.fn(n);
            }
            catch (error) {
                if (watcher.stopOnError)
                    watchers.delete(watcher);
                onError(error);
            }
        }
        return fired;
    };
    const addWatcher = (source, fn, stopOnError) => {
        const watcher = { source, fn, stopOnError, passed: undefined };
        watchers.add(watcher);
        schedule();
        return () => {
            watchers.delete(watcher);
        };
    };
    const watch = (signal, fn) => {
        const source = signal === timeSignal ? { kind: "time" } : { kind: "value", state: stateOf(signal) };
        return addWatcher(source, fn, true);
    };
    const crossWatched = (signal, source, initial, entry) => {
        let group = watchedCrossings.get(signal);
        if (group === undefined) {
            const entries = new Set();
            let prev = initial;
            const stop = addWatcher(source, (n) => {
                const before = prev;
                prev = n;
                let caught;
                fireCrossings(entries, before, n, (error) => {
                    caught ??= { error };
                });
                if (entries.size === 0 && watchedCrossings.get(signal) === group) {
                    watchedCrossings.delete(signal);
                    stop();
                }
                if (caught !== undefined)
                    throw caught.error;
            }, false);
            group = { entries, stop };
            watchedCrossings.set(signal, group);
        }
        group.entries.add(entry);
        const activeGroup = group;
        return () => {
            activeGroup.entries.delete(entry);
            if (activeGroup.entries.size === 0 && watchedCrossings.get(signal) === activeGroup) {
                watchedCrossings.delete(signal);
                activeGroup.stop();
            }
        };
    };
    const cross = (signal, at, listener) => {
        const entry = { at, order: crossOrder++, listener };
        if (signal === timeSignal)
            return crossWatched(signal, { kind: "time" }, clock.now(), entry);
        const state = stateOf(signal);
        switch (state.kind) {
            case "set": {
                let entries = setCrossings.get(state);
                if (entries === undefined) {
                    entries = new Set();
                    setCrossings.set(state, entries);
                }
                entries.add(entry);
                const activeEntries = entries;
                return () => {
                    activeEntries.delete(entry);
                };
            }
            case "smooth":
                return crossWatched(signal, { kind: "value", state }, valueAt(state, clock.now()), entry);
        }
    };
    function draw() {
        failed = undefined;
        read.clear();
        const now = clock.now();
        let again = false;
        let caught;
        // A drop can change elements already written this tick, so the next tick draws them again.
        const onError = (error) => {
            caught ??= { error };
            again = true;
        };
        const onWatchError = (error) => {
            caught ??= { error };
        };
        const leaving = [];
        for (const element of [...elements]) {
            if (removedBy(element, now) && element.exit.runs.length === 0) {
                leaving.push(element);
                continue;
            }
            const pose = recover(now, () => compose(element, now), onError);
            const cut = pendingCuts.has(element);
            if (element.written === undefined || cut || !samePose(pose, element.written)) {
                if (cut)
                    writer.cut?.(element.node);
                writer.write(element.node, pose);
                element.written = pose;
                dirty = true;
            }
            const exitMoving = () => {
                const exit = element.exit.runs[0];
                return exit !== undefined && moving(element, exit, now);
            };
            if (removedBy(element, now) && !recover(now, exitMoving, onError)) {
                leaving.push(element);
                continue;
            }
            if (recover(now, () => active(element, now), onError))
                again = true;
        }
        for (const element of leaving)
            detach(element);
        for (const element of elements)
            recover(now, () => prune(element, now - 1), onError);
        horizon = now - 1;
        if (runWatchers(now, onWatchError))
            dirty = true;
        for (const watcher of watchers)
            if (watchedMoving(watcher.source, now))
                again = true;
        if (dirty) {
            dirty = false;
            writer.flush?.();
        }
        pendingCuts.clear();
        if (again)
            schedule();
        if (caught !== undefined)
            throw caught.error;
    }
    function tick() {
        scheduled = false;
        draw();
    }
    const declare = (element, name, mode, order, weight) => {
        element.ordered = undefined;
        const existing = element.lanes.find((candidate) => candidate.name === name);
        if (existing !== undefined) {
            existing.mode = mode;
            existing.order = order ?? existing.order;
            existing.weight = weight ?? existing.weight;
            return existing;
        }
        const highest = Math.max(...element.lanes.map((candidate) => candidate.order));
        const created = createLane(name, mode, order ?? highest + 1, element.lanes.length, weight ?? FULL);
        element.lanes.push(created);
        return created;
    };
    const element = (node, rest) => {
        const id = ids++;
        const state = {
            id,
            node,
            rest: { ...rest },
            lanes: [createLane(MAIN, "replace", 0, 0, FULL)],
            exit: createLane("", "replace", Number.POSITIVE_INFINITY, -1, FULL),
            ordered: undefined,
            removeAt: undefined,
            written: undefined,
        };
        elements.add(state);
        byId.set(id, state);
        const live = () => elements.has(state) && !removedBy(state, clock.now());
        const own = {
            poseOf: (other, time) => {
                readers.add(state);
                return world.poseOf(other, time);
            },
        };
        const begin = (lane, runId, step, startAt, time, moveName) => {
            const run = {
                id: runId,
                seq: seq++,
                lane,
                move: moveName === "" ? "anonymous" : moveName,
                startAt,
                time,
                segments: [],
                claimed: new Set(),
                dropped: false,
            };
            run.segments.push({
                kind: "move",
                from: startAt,
                step: guard(run, stepOn(time, step)),
                learned: undefined,
            });
            insertRun(lane, run);
            insertEvent(lane.events, { kind: "start", at: startAt, seq: run.seq });
            starts.push(startAt, state);
            return run;
        };
        /** Stops `run` at now: a waiting run is dropped, a running one keeps the pose it reached.
         * Returns whether anything changed, so the caller knows to relearn. */
        const halt = (run, now) => {
            if (run.dropped)
                return false;
            if (now < run.startAt) {
                drop(run);
                return true;
            }
            if (takenOver(state, run, now))
                return false;
            run.segments.push({ kind: "stop", from: now, frozen: undefined });
            starts.push(now, state);
            return true;
        };
        emit({ kind: "element", time: clock.now(), element: id, node, rest: { ...rest } });
        state.written = { ...state.rest };
        writer.write(node, state.written);
        dirty = true;
        schedule();
        const handle = {
            id,
            node,
            lane: (name, lane) => {
                failed = undefined;
                const weight = lane.weight === undefined ? undefined : laneWeight(lane.weight);
                emit({
                    kind: "lane",
                    time: clock.now(),
                    element: id,
                    name,
                    mode: lane.mode,
                    order: lane.order,
                    weight: weightCall(weight),
                });
                if (!live())
                    return;
                const now = settleBefore();
                declare(state, name, lane.mode, lane.order, weight);
                if (weight?.kind === "value")
                    use(state, weight.value);
                relearn(now, around(state));
                schedule();
            },
            release: (name, release) => {
                failed = undefined;
                emit({
                    kind: "release",
                    time: clock.now(),
                    element: id,
                    name,
                    ms: release.ms,
                    at: release.at,
                });
                const lane = state.lanes.find((candidate) => candidate.name === name);
                if (!live() || lane === undefined)
                    return;
                const now = settleBefore();
                const at = Math.max(release.at ?? now, now);
                insertEvent(lane.events, { kind: "release", at, ms: release.ms, seq: seq++ });
                relearn(now, around(state));
                schedule();
            },
            run: (move, params, runOptions = {}) => {
                failed = undefined;
                const time = runOptions.time === undefined ? undefined : stateOf(runOptions.time);
                const runId = ids++;
                const laneName = runOptions.lane ?? MAIN;
                const bound = (use) => use(move, params);
                emit({
                    kind: "run",
                    time: clock.now(),
                    element: id,
                    run: runId,
                    lane: laneName,
                    at: runOptions.at,
                    value: time?.id,
                    bound,
                });
                let runState;
                if (live()) {
                    const now = settleBefore();
                    const lane = state.lanes.find((candidate) => candidate.name === laneName) ??
                        declare(state, laneName, "add", undefined, undefined);
                    const startAt = Math.max(runOptions.at ?? now, now);
                    const made = begin(lane, runId, (t, start) => move(t, start, params, own), startAt, time, move.name);
                    if (time !== undefined)
                        use(state, time);
                    try {
                        relearn(now, around(state));
                    }
                    catch (error) {
                        drop(made);
                        relearn(now, around(state));
                        throw error;
                    }
                    schedule();
                    runState = made;
                }
                return {
                    change: (next) => {
                        failed = undefined;
                        emit({ kind: "change", time: clock.now(), run: runId, params: next });
                        if (runState === undefined || runState.dropped || !live())
                            return;
                        const now = settleBefore();
                        const saved = [...runState.segments];
                        const step = guard(runState, stepOn(runState.time, (t, start) => move(t, start, next, own)));
                        if (now < runState.startAt) {
                            runState.segments = [
                                { kind: "move", from: runState.startAt, step, learned: undefined },
                            ];
                            starts.push(runState.startAt, state);
                        }
                        else if (takenOver(state, runState, now))
                            return;
                        else {
                            runState.segments.push({ kind: "move", from: now, step, learned: undefined });
                            starts.push(now, state);
                        }
                        try {
                            relearn(now, around(state));
                        }
                        catch (error) {
                            runState.segments = saved;
                            relearn(now, around(state));
                            throw error;
                        }
                        schedule();
                    },
                    stop: () => {
                        failed = undefined;
                        emit({ kind: "stop", time: clock.now(), run: runId });
                        if (runState === undefined || runState.dropped || !live())
                            return;
                        const now = settleBefore();
                        if (!halt(runState, now))
                            return;
                        relearn(now, around(state));
                        schedule();
                    },
                };
            },
            stop: (stopOptions = {}) => {
                failed = undefined;
                const laneName = stopOptions.lane ?? MAIN;
                emit({ kind: "stopLane", time: clock.now(), element: id, lane: laneName });
                const lane = state.lanes.find((candidate) => candidate.name === laneName);
                if (!live() || lane === undefined)
                    return;
                const now = settleBefore();
                let changed = false;
                for (const run of [...lane.runs])
                    if (halt(run, now))
                        changed = true;
                if (!changed)
                    return;
                relearn(now, around(state));
                schedule();
            },
            cut: () => {
                emit({ kind: "cut", time: clock.now(), element: id });
                if (!live())
                    return;
                markCut(state);
                schedule();
            },
            runs: () => {
                if (!elements.has(state))
                    return [];
                const now = clock.now();
                return lanesInOrder(state)
                    .flatMap((lane) => lane.runs)
                    .filter((run) => !run.dropped)
                    .sort((a, b) => a.seq - b.seq)
                    .map((run) => ({
                    lane: run.lane.name,
                    move: run.move,
                    at: run.startAt,
                    state: runStatus(state, run, now),
                }));
            },
            remove: (...args) => {
                failed = undefined;
                const exit = isExit(args) ? args : undefined;
                const removeOptions = isExit(args) ? args[2] : args[0];
                const bound = exit && ((use) => use(exit[0], exit[1]));
                const step = exit && ((t, start) => exit[0](t, start, exit[1], own));
                const exitName = exit?.[0].name ?? "";
                const atOption = removeOptions !== undefined && "at" in removeOptions ? removeOptions.at : undefined;
                const removeNow = removeOptions !== undefined && "now" in removeOptions && removeOptions.now === true;
                if (removeNow && (bound !== undefined || atOption !== undefined))
                    throw new RangeError("gerak: remove with now takes no exit and no at");
                emit({
                    kind: "remove",
                    time: clock.now(),
                    element: id,
                    exit: bound,
                    at: atOption,
                    now: removeNow,
                });
                if (removeNow) {
                    if (!elements.has(state))
                        return;
                    const now = settleBefore();
                    if (state.removeAt !== undefined && state.removeAt <= now && state.exit.runs.length === 0)
                        return;
                    for (const exitRun of [...state.exit.runs])
                        drop(exitRun);
                    state.removeAt = now;
                    relearn(now, around(state));
                    schedule();
                    return;
                }
                if (!live() || state.removeAt !== undefined)
                    return;
                const now = settleBefore();
                const at = Math.max(atOption ?? now, now);
                const exitRun = step === undefined ? undefined : begin(state.exit, ids++, step, at, undefined, exitName);
                state.removeAt = at;
                try {
                    relearn(now, around(state));
                }
                catch (error) {
                    if (exitRun !== undefined)
                        drop(exitRun);
                    state.removeAt = undefined;
                    relearn(now, around(state));
                    throw error;
                }
                schedule();
            },
        };
        ownHandles.add(handle);
        return handle;
    };
    const derive = (node, inputs, fn) => {
        if (inputs.length === 0)
            throw new RangeError("gerak: derive requires at least one input element");
        for (const input of inputs) {
            if (!ownHandles.has(input))
                throw new RangeError(`gerak: derive input ${input.id} is not an element of this engine`);
        }
        const now = clock.now();
        const initialPoses = inputs.map((input) => world.poseOf(input, now));
        const handle = element(node, fn(...initialPoses));
        handle.run(derived, { inputs: [...inputs], fn });
        const state = byId.get(handle.id);
        if (state !== undefined) {
            for (const input of inputs) {
                const inputState = byId.get(input.id);
                if (inputState === undefined)
                    continue;
                const dependents = derivedFrom.get(inputState) ?? new Set();
                dependents.add(state);
                derivedFrom.set(inputState, dependents);
            }
        }
        return handle;
    };
    const value = (initial) => {
        const state = createValueState(ids++, initial);
        const handle = {
            get current() {
                return valueAt(state, clock.now());
            },
            get speed() {
                return speedAt(state, clock.now());
            },
            set: (n, setOptions) => {
                failed = undefined;
                const jump = setOptions?.jump === true;
                const now = clock.now();
                emit({ kind: "set", time: now, value: state.id, n, jump });
                let caught;
                const onError = (error) => {
                    caught ??= { error };
                };
                recover(now, settleBefore, onError);
                const previous = valueAt(state, now);
                setValue(state, now, n, now - 200, jump);
                read.clear();
                const using = users.get(state) ?? new Set();
                if (jump) {
                    for (const element of using)
                        markCut(element);
                    for (const child of state.smoothed)
                        for (const element of users.get(child) ?? [])
                            markCut(element);
                }
                recover(now, () => {
                    for (const element of using)
                        endValueRuns(element, state, now, previous);
                }, onError);
                const changed = new Set([...using, ...readers]);
                for (const child of state.smoothed)
                    for (const element of users.get(child) ?? [])
                        changed.add(element);
                recover(now, () => relearn(now, changed), onError);
                schedule();
                const entries = setCrossings.get(state);
                if (entries !== undefined)
                    fireCrossings(entries, previous, n, onError);
                if (caught !== undefined)
                    throw caught.error;
            },
        };
        values.set(handle, state);
        emit({ kind: "value", time: clock.now(), value: state.id, initial });
        return handle;
    };
    const smooth = (source, smoothOptions = {}) => {
        const sourceState = stateOf(source);
        if (sourceState.kind !== "set")
            throw new TypeError("gerak: smooth source must be a value, not a smoothed value");
        const stiffness = smoothOptions.stiffness ?? SPRING_STIFFNESS;
        const damping = smoothOptions.damping ?? SPRING_DAMPING;
        if (!Number.isFinite(stiffness) ||
            !(stiffness > 0) ||
            !Number.isFinite(damping) ||
            !(damping > 0))
            throw new RangeError("gerak: smooth stiffness and damping must be finite and above 0");
        const now = clock.now();
        const state = createSmoothState(ids++, sourceState, now, { stiffness, damping });
        const handle = {
            get current() {
                return valueAt(state, clock.now());
            },
            get speed() {
                return speedAt(state, clock.now());
            },
        };
        values.set(handle, state);
        emit({
            kind: "smooth",
            time: now,
            value: state.id,
            source: sourceState.id,
            stiffness,
            damping,
        });
        return handle;
    };
    return {
        element,
        derive,
        value,
        smooth,
        draw,
        watch,
        cross,
        time: () => timeSignal,
        onCall: (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}
function drop(run) {
    run.dropped = true;
    const lane = run.lane;
    const at = lane.runs.indexOf(run);
    if (at >= 0)
        lane.runs.splice(at, 1);
    lane.events = lane.events.filter((event) => !startedBy(event, run));
}
function startedBy(event, run) {
    switch (event.kind) {
        case "release":
            return false;
        case "start":
            return event.seq === run.seq;
    }
}
