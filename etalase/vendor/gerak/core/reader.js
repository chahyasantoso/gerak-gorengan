/** Global key holding the list of page-side readers for `gerak check`, `replay` and probes. */
export const READERS = "__gerakReaders";
/** Global key holding the list of timelines for `gerak render --loop`. */
export const TIMELINES = "__gerakTimelines";
/** A node drawn at an opacity below this reads hidden, for every reader and the page check. */
export const HIDDEN_OPACITY = 0.05;
/** Adds a reader, and optionally a single-node reader, to `globalThis`; returns a function that removes it. */
export function registerReader(reader, readNode) {
    const entry = readNode === undefined ? { read: reader } : { read: reader, node: readNode };
    const existing = Reflect.get(globalThis, READERS);
    if (Array.isArray(existing))
        existing.push(entry);
    else
        Reflect.set(globalThis, READERS, [entry]);
    return () => {
        const list = Reflect.get(globalThis, READERS);
        if (!Array.isArray(list))
            return;
        const index = list.indexOf(entry);
        if (index !== -1)
            list.splice(index, 1);
    };
}
/** Adds a timeline entry to `globalThis`; returns a function that removes it. */
export function registerTimeline(entry) {
    const existing = Reflect.get(globalThis, TIMELINES);
    if (Array.isArray(existing))
        existing.push(entry);
    else
        Reflect.set(globalThis, TIMELINES, [entry]);
    return () => {
        const list = Reflect.get(globalThis, TIMELINES);
        if (!Array.isArray(list))
            return;
        const index = list.indexOf(entry);
        if (index !== -1)
            list.splice(index, 1);
    };
}
