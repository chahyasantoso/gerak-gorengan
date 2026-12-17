/** Registers a readiness promise on `window.__gerakReady` so tools wait for it before frame 0. */
export function ready(promise) {
    if (window.__gerakReady === undefined) {
        window.__gerakReady = [];
    }
    window.__gerakReady.push(promise);
}
