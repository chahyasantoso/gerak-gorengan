// The browser's history, for what opens over a page: a step that leaves the page's scroll alone, and the way back.
const LOOK = 100; // ms
const GIVE_UP = 3_000;

// Writes a new step. Going back over it does not scroll the page.
export function pushStep(state, path) {
  history.scrollRestoration = "manual";
  history.pushState(state, "", path);
  history.scrollRestoration = "auto";
}

const step = () => location.href + JSON.stringify(history.state);
let ours = null; // on our own way back: what is done once there
const listeners = [];
addEventListener("popstate", () => {
  history.scrollRestoration = "auto";
  if (ours) ours();
  else listeners.forEach((tell) => tell());
});

// `tell()` is called when the visitor went back or forward.
export const onBack = (tell) => listeners.push(tell);

// Goes back by itself, and resolves once there. Nobody who listens with `onBack` hears of it.
// Some apps' own browsers never say that they went back, so it also looks for itself.
export function goBack(steps = 1) {
  return new Promise((resolve) => {
    const from = step();
    const since = Date.now();
    ours = () => {
      ours = null;
      clearInterval(looking);
      history.scrollRestoration = "auto";
      resolve();
    };
    const looking = setInterval(() => (step() !== from || Date.now() - since > GIVE_UP) && ours(), LOOK);
    history.go(-steps);
  });
}
