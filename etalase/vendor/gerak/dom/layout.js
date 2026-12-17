import { shift } from "../moves/index.js";
const THRESHOLD = 0.01;
const DEFAULT_LANE = "layout";
function withoutInlineTransforms(nodes, read) {
    const saved = [];
    const seen = new Set();
    for (const node of nodes) {
        if (seen.has(node))
            continue;
        seen.add(node);
        const value = node.style.getPropertyValue("transform");
        const priority = node.style.getPropertyPriority("transform");
        if (value !== "") {
            saved.push({ node, value, priority });
            node.style.removeProperty("transform");
        }
    }
    try {
        return read();
    }
    finally {
        for (const entry of saved) {
            entry.node.style.setProperty("transform", entry.value, entry.priority);
        }
    }
}
/** The centre of `node`'s layout box in page px, or from `origin`'s content-box top left, ignoring
 * both nodes' inline `transform`s; with `drawn`, the centre of where `node` shows. */
export function place(node, origin, options) {
    const drawn = options?.drawn === true;
    if (origin === undefined) {
        return withoutInlineTransforms(drawn ? [] : [node], () => {
            const rect = node.getBoundingClientRect();
            return {
                x: rect.left + rect.width / 2 + window.scrollX,
                y: rect.top + rect.height / 2 + window.scrollY,
            };
        });
    }
    return withoutInlineTransforms(drawn ? [origin] : [node, origin], () => {
        const rect = node.getBoundingClientRect();
        const originRect = origin.getBoundingClientRect();
        const style = getComputedStyle(origin);
        const leftInset = (parseFloat(style.borderLeftWidth) || 0) + (parseFloat(style.paddingLeft) || 0);
        const topInset = (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.paddingTop) || 0);
        return {
            x: rect.left + rect.width / 2 - (originRect.left + leftInset),
            y: rect.top + rect.height / 2 - (originRect.top + topInset),
        };
    });
}
/** Measures `elements` around `change()`, shifts each moved element back on an `add` lane, and draws. */
export function relayout(engine, elements, change, options) {
    const list = [...elements];
    const before = new Map();
    for (const element of list) {
        if (element.node.isConnected)
            before.set(element, place(element.node));
    }
    change();
    const rawMoves = new Map();
    const moved = [];
    for (const [element, start] of before) {
        if (!element.node.isConnected)
            continue;
        const end = place(element.node);
        const delta = { x: end.x - start.x, y: end.y - start.y };
        rawMoves.set(element.node, delta);
        moved.push({ element, delta });
    }
    const lane = options?.lane ?? DEFAULT_LANE;
    for (const { element, delta } of moved) {
        let parent = element.node.parentNode;
        let ancestor;
        while (parent !== null) {
            const found = rawMoves.get(parent);
            if (found !== undefined) {
                ancestor = found;
                break;
            }
            parent = parent.parentNode;
        }
        const dx = delta.x - (ancestor?.x ?? 0);
        const dy = delta.y - (ancestor?.y ?? 0);
        if (Math.abs(dx) >= THRESHOLD || Math.abs(dy) >= THRESHOLD) {
            const params = {
                by: { x: -dx, y: -dy },
                ...(options?.stiffness !== undefined ? { stiffness: options.stiffness } : {}),
                ...(options?.damping !== undefined ? { damping: options.damping } : {}),
            };
            element.run(shift, params, { lane });
        }
    }
    engine.draw();
}
