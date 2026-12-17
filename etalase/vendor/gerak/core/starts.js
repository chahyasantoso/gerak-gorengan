export function createStarts() {
    const heap = [];
    const swap = (a, b) => {
        const first = heap[a];
        const second = heap[b];
        if (first === undefined || second === undefined)
            return;
        heap[a] = second;
        heap[b] = first;
    };
    const before = (a, b) => {
        const first = heap[a];
        const second = heap[b];
        return first !== undefined && second !== undefined && first.at < second.at;
    };
    const siftDown = (start) => {
        let i = start;
        while (true) {
            const left = 2 * i + 1;
            const right = left + 1;
            let least = i;
            if (before(left, least))
                least = left;
            if (before(right, least))
                least = right;
            if (least === i)
                return;
            swap(i, least);
            i = least;
        }
    };
    return {
        push: (at, item) => {
            heap.push({ at, item });
            let i = heap.length - 1;
            while (i > 0) {
                const parent = (i - 1) >> 1;
                if (!before(i, parent))
                    break;
                swap(i, parent);
                i = parent;
            }
        },
        first: () => heap[0],
        shift: () => {
            const last = heap.pop();
            if (last === undefined || heap.length === 0)
                return;
            heap[0] = last;
            siftDown(0);
        },
        forget: (item) => {
            let write = 0;
            for (let read = 0; read < heap.length; read += 1) {
                const entry = heap[read];
                if (entry !== undefined && entry.item !== item) {
                    heap[write] = entry;
                    write += 1;
                }
            }
            if (write === heap.length)
                return;
            heap.length = write;
            for (let i = (heap.length >> 1) - 1; i >= 0; i -= 1)
                siftDown(i);
        },
    };
}
