/** A writer that stores a copy of every pose with the clock time it was written at. */
export function createCollectingWriter(clock) {
    const writes = [];
    const cuts = [];
    const detached = [];
    const flushes = [];
    return {
        writes,
        cuts,
        detached,
        flushes,
        write: (node, pose) => {
            writes.push({ time: clock.now(), node, pose: { ...pose } });
        },
        cut: (node) => {
            cuts.push({ time: clock.now(), node });
        },
        detach: (node, options) => {
            detached.push({ time: clock.now(), node, keep: options?.keep === true });
        },
        flush: () => {
            flushes.push(clock.now());
        },
        poseAt: (node, time) => {
            for (let i = writes.length - 1; i >= 0; i -= 1) {
                const written = writes[i];
                if (written !== undefined && written.node === node && written.time <= time)
                    return written.pose;
            }
            return undefined;
        },
    };
}
