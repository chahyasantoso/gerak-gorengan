import { HIDDEN_OPACITY } from "../core/reader.js";
import { registerReader, } from "../core/index.js";
import { EULER_ORDER_3D } from "../moves/math/space3d.js";
/** The browser clock: `now` is `performance.now()` and a scheduled tick runs at the next animation frame. */
export function createFrameClock() {
    return {
        now: () => performance.now(),
        schedule: (tick) => {
            requestAnimationFrame(() => tick());
        },
    };
}
const TRANSFORM = [
    "x",
    "y",
    "depth",
    "perspective",
    "rotate",
    "rotateX",
    "rotateY",
    "scale",
    "scaleX",
    "scaleY",
];
const TURN_AXES = [...EULER_ORDER_3D].flatMap((letter) => letter === "X" || letter === "Y" || letter === "Z" ? [letter] : []);
function turnKey(axis) {
    switch (axis) {
        case "X":
            return "rotateX";
        case "Y":
            return "rotateY";
        case "Z":
            return "rotate";
    }
}
function isTransform(name) {
    return TRANSFORM.some((candidate) => candidate === name);
}
/** The pose as one CSS transform: perspective, translate/translate3d, EULER_ORDER_3D turns, then
 * scale, scaleX and scaleY. */
export function cssTransform(pose) {
    const parts = [];
    if (pose.perspective !== undefined && Number.isFinite(pose.perspective) && pose.perspective > 0) {
        parts.push(`perspective(${pose.perspective}px)`);
    }
    if (pose.depth !== undefined) {
        parts.push(`translate3d(${pose.x ?? 0}px, ${pose.y ?? 0}px, ${pose.depth}px)`);
    }
    else if (pose.x !== undefined || pose.y !== undefined) {
        parts.push(`translate(${pose.x ?? 0}px, ${pose.y ?? 0}px)`);
    }
    for (const axis of TURN_AXES) {
        const key = turnKey(axis);
        const value = pose[key];
        if (value !== undefined)
            parts.push(`${key}(${value}deg)`);
    }
    for (const name of ["scale", "scaleX", "scaleY"]) {
        const value = pose[name];
        if (value !== undefined)
            parts.push(`${name}(${value})`);
    }
    return parts.join(" ");
}
function cssEntry(name, value) {
    switch (name) {
        case "opacity":
            return ["opacity", String(value)];
        case "z":
            return ["z-index", String(Math.round(value) || 0)];
        default:
            return [`--${name}`, String(value)];
    }
}
/** True when the pose leaves a node shown: no opacity written, or one above 0. */
function poseShows(pose) {
    return pose.opacity === undefined || pose.opacity > 0;
}
function matrixDiffers(drawn, written) {
    try {
        const a = new DOMMatrix(drawn === "none" ? "" : drawn).toFloat64Array();
        const b = new DOMMatrix(written).toFloat64Array();
        return a.some((value, i) => Math.abs(value - (b[i] ?? 0)) > 0.01);
    }
    catch {
        return false;
    }
}
/** Reads a written DOM node: its centre, size, opacity up the chain, and why it differs from its pose. */
function readDom(node, record, cutCount) {
    const box = node.getBoundingClientRect();
    let shown = box.width > 0 && box.height > 0;
    let opacity = 1;
    let undisplayed = false;
    for (let at = node; at !== null; at = at.parentElement) {
        const style = getComputedStyle(at);
        const own = Number(style.opacity);
        if (Number.isFinite(own))
            opacity *= own;
        if (style.display === "none")
            undisplayed = true;
        if (style.display === "none" || style.visibility === "hidden")
            shown = false;
    }
    if (opacity < HIDDEN_OPACITY)
        shown = false;
    const style = getComputedStyle(node);
    const reasons = [];
    const wrote = record.styled.opacity;
    if (wrote !== undefined && Math.abs(Number(style.opacity) - wrote) > 0.02)
        reasons.push(`its opacity is ${style.opacity}, written ${wrote}`);
    if (record.transform !== "" && matrixDiffers(style.transform, record.transform))
        reasons.push(`its transform is ${style.transform}, written ${record.transform}`);
    if (undisplayed && poseShows(record.pose))
        reasons.push("display is none on it or an ancestor");
    const entry = {
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        width: box.width,
        height: box.height,
        opacity,
        hidden: !shown,
        pose: { ...record.pose },
        surface: node,
        cuts: cutCount,
    };
    return reasons.length === 0 ? entry : { ...entry, differs: reasons.join("; ") };
}
/** True when `node` is a DOM element with inline `style` (HTML or SVG). */
export function isDomNode(node) {
    return typeof Element !== "undefined" && node instanceof Element && "style" in node;
}
/** A writer for HTML and SVG nodes: transforms, opacity, rounded z-index, CSS vars and optional
 * custom writers. Clears dropped properties and skips non-finite numbers. */
export function createDomWriter(options) {
    const custom = options?.custom;
    let written = new WeakMap();
    let writtenCustom = new WeakMap();
    let records = new WeakMap();
    let cuts = new WeakMap();
    const refs = new Set();
    const places = new Map();
    let count = 0;
    let disposed = false;
    const unregister = registerReader((names) => {
        const wanted = new Set(names);
        const out = {};
        for (const ref of refs) {
            const node = ref.deref();
            const record = node === undefined ? undefined : records.get(node);
            if (node === undefined || record === undefined || !node.isConnected) {
                refs.delete(ref);
                continue;
            }
            if (node.id === "" || !wanted.has(node.id))
                continue;
            out[`${node.id}#${record.n}`] = readDom(node, record, cuts.get(node) ?? 0);
        }
        return out;
    }, (node) => {
        if (!(node instanceof Element))
            return undefined;
        const record = records.get(node);
        return record === undefined || !node.isConnected
            ? undefined
            : readDom(node, record, cuts.get(node) ?? 0);
    });
    return {
        write: (node, given) => {
            if (disposed)
                throw new Error("gerak: write after dispose");
            const placeholder = places.get(node);
            if (placeholder !== undefined) {
                places.delete(node);
                if (placeholder.parentNode !== null)
                    placeholder.replaceWith(node);
            }
            const pose = {};
            const stylePose = {};
            const nowCustom = new Set();
            for (const [name, value] of Object.entries(given)) {
                if (!Number.isFinite(value))
                    continue;
                pose[name] = value;
                if (custom !== undefined && Object.hasOwn(custom, name))
                    nowCustom.add(name);
                else
                    stylePose[name] = value;
            }
            const now = new Set();
            const transform = cssTransform(stylePose);
            if (transform !== "") {
                node.style.transform = transform;
                now.add("transform");
            }
            for (const [name, value] of Object.entries(stylePose)) {
                if (isTransform(name))
                    continue;
                const [property, cssValue] = cssEntry(name, value);
                node.style.setProperty(property, cssValue);
                now.add(property);
            }
            for (const property of written.get(node) ?? [])
                if (!now.has(property))
                    node.style.removeProperty(property);
            written.set(node, now);
            const record = records.get(node);
            if (record === undefined) {
                records.set(node, { n: count, pose, styled: stylePose, transform });
                refs.add(new WeakRef(node));
                count += 1;
            }
            else {
                record.pose = pose;
                record.styled = stylePose;
                record.transform = transform;
            }
            if (custom !== undefined) {
                for (const name of nowCustom)
                    custom[name]?.(node, pose[name], pose);
                for (const name of writtenCustom.get(node) ?? [])
                    if (!nowCustom.has(name))
                        custom[name]?.(node, undefined, pose);
                writtenCustom.set(node, nowCustom);
            }
        },
        cut: (node) => {
            if (disposed)
                return;
            cuts.set(node, (cuts.get(node) ?? 0) + 1);
        },
        detach: (node, detachOptions) => {
            if (disposed)
                return;
            if (detachOptions?.keep) {
                if (places.has(node))
                    return;
                if (node.parentNode !== null) {
                    const placeholder = document.createComment("");
                    node.replaceWith(placeholder);
                    places.set(node, placeholder);
                }
                return;
            }
            const placeholder = places.get(node);
            if (placeholder !== undefined) {
                placeholder.remove();
                places.delete(node);
            }
            records.delete(node);
            node.remove();
        },
        dispose: () => {
            if (disposed)
                return;
            for (const placeholder of places.values())
                placeholder.remove();
            places.clear();
            unregister();
            refs.clear();
            records = new WeakMap();
            written = new WeakMap();
            writtenCustom = new WeakMap();
            cuts = new WeakMap();
            disposed = true;
        },
    };
}
/** Combines writers into one writer that forwards write, detach, optional cut, flush and dispose in order. */
export function composeWriters(...writers) {
    let disposed = false;
    const composed = {
        write: (node, pose) => {
            if (disposed)
                throw new Error("gerak: write after dispose");
            for (const writer of writers)
                writer.write(node, pose);
        },
        detach: (node, options) => {
            for (const writer of writers)
                writer.detach(node, options);
        },
    };
    if (writers.some((writer) => writer.cut !== undefined)) {
        composed.cut = (node) => {
            for (const writer of writers)
                writer.cut?.(node);
        };
    }
    if (writers.some((writer) => writer.flush !== undefined)) {
        composed.flush = () => {
            for (const writer of writers)
                writer.flush?.();
        };
    }
    if (writers.some((writer) => writer.dispose !== undefined)) {
        composed.dispose = () => {
            if (disposed)
                return;
            disposed = true;
            for (const writer of new Set(writers))
                writer.dispose?.();
        };
    }
    return composed;
}
/** Routes each node's writes, cuts and detaches to `a` when `is(node)` holds, else `b`, and flushes
 * or disposes `a` then `b`. */
export function routeWriters(is, a, b) {
    let disposed = false;
    const routed = {
        write: (node, pose) => {
            if (disposed)
                throw new Error("gerak: write after dispose");
            if (is(node))
                a.write(node, pose);
            else
                b.write(node, pose);
        },
        detach: (node, options) => {
            if (is(node))
                a.detach(node, options);
            else
                b.detach(node, options);
        },
    };
    if (a.cut !== undefined || b.cut !== undefined) {
        routed.cut = (node) => {
            if (is(node))
                a.cut?.(node);
            else
                b.cut?.(node);
        };
    }
    if (a.flush !== undefined || b.flush !== undefined) {
        routed.flush = () => {
            a.flush?.();
            b.flush?.();
        };
    }
    if (a.dispose !== undefined || b.dispose !== undefined) {
        routed.dispose = () => {
            if (disposed)
                return;
            disposed = true;
            a.dispose?.();
            if (!Object.is(a, b))
                b.dispose?.();
        };
    }
    return routed;
}
export { createCanvasWriter } from "./canvas.js";
export { place, relayout } from "./layout.js";
export { ready } from "./ready.js";
export { reducedMotion, scrollValue } from "./scroll.js";
export { scrubber } from "./scrubber.js";
export { splitText } from "./text.js";
