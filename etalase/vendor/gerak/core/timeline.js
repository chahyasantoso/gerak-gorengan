import { clamp, wrap } from "../moves/math/numbers.js";
import { createEngine } from "./engine.js";
import { createManualClock } from "./manual-clock.js";
import { registerTimeline } from "./reader.js";
function nodeLabel(node) {
    if (typeof node === "object" && node !== null) {
        const id = Reflect.get(node, "id");
        if (typeof id === "string" && id.length > 0)
            return id;
        const name = Reflect.get(node, "name");
        if (typeof name === "string" && name.length > 0)
            return name;
    }
    return "node";
}
function labelNodes(nodes) {
    const counts = new Map();
    const labels = new Map();
    for (const node of nodes) {
        const label = nodeLabel(node);
        const count = (counts.get(label) ?? 0) + 1;
        counts.set(label, count);
        labels.set(node, `${label}#${count}`);
    }
    return labels;
}
/** Plays, loops and seeks a scene built once per forward pass on a manual clock. */
export function createTimeline(options) {
    const { clock, writer, ms, build } = options;
    const loop = options.loop ?? false;
    if (!Number.isFinite(ms) || ms <= 0)
        throw new RangeError(`gerak: timeline ms must be finite and above 0, got ${ms}`);
    let sceneClock;
    let written = new Set();
    let order = [];
    let seen = new Set();
    let lastPoses = new Map();
    let startCuts = new Set();
    const kept = new Set();
    let showDirty = false;
    let time = 0;
    let playing = false;
    let disposed = false;
    let scheduled = false;
    let anchorNow = 0;
    let anchorScene = 0;
    const listeners = new Set();
    const notify = () => {
        for (const listener of [...listeners]) {
            if (listeners.has(listener))
                listener(time);
        }
    };
    const show = (target) => {
        const rebuild = sceneClock === undefined || target < sceneClock.now();
        const previous = rebuild ? written : undefined;
        if (rebuild) {
            written = new Set();
            order = [];
            seen = new Set();
            lastPoses = new Map();
            startCuts = new Set();
        }
        showDirty = false;
        try {
            if (rebuild) {
                const nextClock = createManualClock(0);
                sceneClock = nextClock;
                const buildWriter = {
                    write: (node, pose) => {
                        kept.delete(node);
                        if (!seen.has(node)) {
                            seen.add(node);
                            order.push(node);
                        }
                        written.add(node);
                        lastPoses.set(node, { ...pose });
                        showDirty = true;
                        writer.write(node, pose);
                    },
                    detach: (node) => {
                        written.delete(node);
                        lastPoses.delete(node);
                        startCuts.delete(node);
                        previous?.delete(node);
                        kept.add(node);
                        showDirty = true;
                        writer.detach(node, { keep: true });
                    },
                    cut: (node) => {
                        if (nextClock.now() === 0)
                            startCuts.add(node);
                        writer.cut?.(node);
                    },
                    flush: () => {
                        showDirty = true;
                    },
                };
                const engine = createEngine({ clock: nextClock, writer: buildWriter });
                build(engine);
            }
            sceneClock?.to(target);
        }
        finally {
            if (previous !== undefined) {
                for (const node of previous) {
                    if (!written.has(node)) {
                        kept.add(node);
                        showDirty = true;
                        writer.detach(node, { keep: true });
                    }
                }
            }
            if (showDirty) {
                showDirty = false;
                writer.flush?.();
            }
            time = target;
        }
        notify();
    };
    const schedule = () => {
        if (scheduled)
            return;
        scheduled = true;
        clock.schedule(onTick);
    };
    const onTick = () => {
        scheduled = false;
        if (disposed || !playing)
            return;
        const raw = anchorScene + (clock.now() - anchorNow);
        if (!loop && raw >= ms) {
            playing = false;
            show(ms);
            return;
        }
        schedule();
        show(loop ? wrap(raw, ms) : raw);
    };
    const poses = () => {
        const labels = labelNodes(order);
        const out = {};
        for (const [node, pose] of lastPoses) {
            const key = labels.get(node);
            if (key !== undefined)
                out[key] = { ...pose };
        }
        return out;
    };
    const cuts = () => {
        const labels = labelNodes(order);
        const out = [];
        for (const node of lastPoses.keys()) {
            if (!startCuts.has(node))
                continue;
            const key = labels.get(node);
            if (key !== undefined)
                out.push(key);
        }
        return out;
    };
    show(0);
    const unregister = registerTimeline({ ms, loop, poses, cuts });
    return {
        get ms() {
            return ms;
        },
        get time() {
            return time;
        },
        get playing() {
            return playing;
        },
        play: () => {
            if (disposed)
                throw new Error("gerak: timeline used after dispose");
            if (playing)
                return;
            if (!loop && time >= ms)
                show(0);
            playing = true;
            anchorNow = clock.now();
            anchorScene = time;
            schedule();
            notify();
        },
        pause: () => {
            if (disposed)
                return;
            playing = false;
            notify();
        },
        seek: (target) => {
            if (disposed)
                throw new Error("gerak: timeline used after dispose");
            if (!Number.isFinite(target))
                throw new RangeError(`gerak: timeline seek time must be finite, got ${target}`);
            const clamped = clamp(target, 0, ms);
            anchorNow = clock.now();
            anchorScene = clamped;
            show(clamped);
        },
        onTime: (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        dispose: () => {
            if (disposed)
                return;
            disposed = true;
            playing = false;
            const hadKept = kept.size > 0;
            for (const node of kept)
                writer.detach(node);
            kept.clear();
            if (hadKept)
                writer.flush?.();
            unregister();
            listeners.clear();
        },
    };
}
