/** Lets writers sharing a renderer take `render: frame.mark`; put it last in `composeWriters`, so its
 * `flush` calls `render()` once when any of them marked since the last flush. */
export function renderOnce(render) {
    let marked = false;
    return {
        write: () => { },
        detach: () => { },
        mark: () => {
            marked = true;
        },
        flush: () => {
            if (!marked)
                return;
            marked = false;
            render();
        },
    };
}
