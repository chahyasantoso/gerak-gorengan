// Bungkus is a page with an address of its own, /bungkus, though it lives in the site's: the bag opens it as a panel, and
// the scroll brings it at the end. This keeps the address and the browser's back button in step with what is seen.
export const HOME = "/";
export const BUNGKUS_PAGE = "/bungkus";

// `isThere()` says whether Bungkus is seen, by either way. `open` and `close` move the panel.
export function createRoute({ isThere, open, close }) {
  const here = () => location.pathname;
  const known = [HOME, BUNGKUS_PAGE].includes(here()); // elsewhere, as in a preview, the address is left alone
  let started = false;
  let leaving = false; // on the way back, until the browser says so

  function follow() {
    if (!started || leaving) return;
    const path = isThere() ? BUNGKUS_PAGE : HOME;
    if (path !== here()) history.replaceState(null, "", path + location.search);
  }
  addEventListener("popstate", () => {
    leaving = false;
    history.scrollRestoration = "auto";
    if (here() === BUNGKUS_PAGE) return isThere() || open();
    close();
    follow();
  });

  return {
    follow,
    // Once the page stands where the browser left it. Whoever comes by the address of Bungkus finds it open.
    start() {
      started = known;
      if (known && here() === BUNGKUS_PAGE && !isThere()) open();
      follow();
    },
    // The panel is about to open by a tap: "back" will close it, and leave the page's scroll as it is.
    push() {
      if (!known || here() === BUNGKUS_PAGE) return;
      history.scrollRestoration = "manual";
      history.pushState({ pushed: true }, "", BUNGKUS_PAGE + location.search);
      history.scrollRestoration = "auto";
    },
    // The panel closes.
    leave() {
      if (!history.state?.pushed) return follow();
      leaving = true;
      history.back();
    },
  };
}
