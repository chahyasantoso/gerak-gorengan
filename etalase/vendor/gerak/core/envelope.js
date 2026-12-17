/** Inserts an event, keeping the list ordered by time and then by when it was made. */
export function insertEvent(events, event) {
    let i = events.length;
    while (i > 0) {
        const before = events[i - 1];
        if (before === undefined || before.at <= event.at)
            break;
        i -= 1;
    }
    events.splice(i, 0, event);
}
/** A release fades the weight to 0 over its ms, then empties the lane. A run starting during the
 * fade turns it back up at the same rate, to 1. The weight depends only on the events. */
export function envelopeAt(events, time, epoch) {
    let weight = 1;
    let slope = 0;
    let ms = 1;
    let since = Number.NEGATIVE_INFINITY;
    let emptied = epoch;
    const advance = (to) => {
        if (slope < 0) {
            const empty = since + weight * ms;
            if (empty <= to) {
                emptied = empty;
                weight = 1;
                slope = 0;
            }
            else
                weight -= (to - since) / ms;
        }
        else if (slope > 0) {
            const full = since + (1 - weight) * ms;
            if (full <= to) {
                weight = 1;
                slope = 0;
            }
            else
                weight += (to - since) / ms;
        }
        since = to;
    };
    for (const event of events) {
        if (event.at > time)
            break;
        advance(event.at);
        switch (event.kind) {
            case "release":
                if (event.ms <= 0) {
                    emptied = event.at;
                    weight = 1;
                    slope = 0;
                }
                else {
                    slope = -1;
                    ms = event.ms;
                }
                break;
            case "start":
                if (slope < 0)
                    slope = 1;
                break;
        }
    }
    advance(time);
    return { weight, epoch: emptied, fading: slope !== 0 };
}
