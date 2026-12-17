export function createManualClock(start = 0) {
    let now = start;
    let waiting = new Set();
    const set = (time) => {
        if (!(time >= now))
            throw new RangeError(`gerak: the clock cannot move from ${now} to ${time}`);
        now = time;
    };
    const to = (time) => {
        set(time);
        const ticks = waiting;
        waiting = new Set();
        for (const tick of ticks)
            tick();
    };
    return {
        now: () => now,
        schedule: (tick) => {
            waiting.add(tick);
        },
        to,
        set,
        step: (ms) => to(now + ms),
        pending: () => waiting.size > 0,
    };
}
