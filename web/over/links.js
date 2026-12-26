// Links between our own pages, which open over the page instead of loading a new one. A click that asks for a new tab is left alone.
// `takes(path)` says which links go to `go(path)`.
export function followLinks(root, takes, go) {
  root.addEventListener("click", (e) => {
    const link = e.target.closest?.("a");
    if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (link.target || link.origin !== location.origin || !takes(link.pathname)) return;
    e.preventDefault();
    go(link.pathname);
  });
}
