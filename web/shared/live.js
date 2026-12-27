// Keeps a page up to date. The server says "changed" over an open line (a WebSocket), and the page asks for the news.
// While there is no line, the page asks by itself.
const ASK = 15_000; // without a line
const SLOWLY = 300_000; // with one, for what only time changes
const PING = 30_000;
const SILENT = 10_000; // a line that does not answer a ping by then is dead
const WAITS = [1_000, 3_000, 10_000, 30_000]; // before each next try

// One question at a time: whoever asks meanwhile gets the answer to one more question after it. So the news is never older than
// the asking, and a burst of changes neither floods the server nor holds the page back.
export function oneAtATime(ask) {
  let running = null;
  let again = false;
  async function round() {
    do {
      again = false;
      await ask();
    } while (again);
    running = null;
  }
  return () => {
    again = true;
    return (running ??= round());
  };
}

// Does `work` every `ms`, until the signal ends it.
export function every(ms, work, signal) {
  const ticking = setInterval(work, ms);
  signal?.addEventListener("abort", () => clearInterval(ticking));
}

// `signal` ends it, for a page that is closed while its document stays.
export function keepFresh(path, refresh, signal) {
  let line = null;
  let tries = 0;
  let asked = 0;
  let deadline = null;
  let retry = null;

  const ask = () => {
    asked = Date.now();
    refresh();
  };
  const isOpen = () => line?.readyState === WebSocket.OPEN;

  function connect() {
    line = new WebSocket(new URL(path, location.href.replace(/^http/, "ws")));
    line.onopen = () => {
      tries = 0;
      ask(); // for what was missed until now
    };
    line.onmessage = ({ data }) => {
      clearTimeout(deadline);
      if (data === "changed") ask();
    };
    line.onclose = () => {
      clearTimeout(deadline);
      if (!signal?.aborted) retry = setTimeout(connect, WAITS[Math.min(tries++, WAITS.length - 1)]);
    };
  }

  const ping = () => {
    if (!isOpen()) return;
    line.send("ping");
    clearTimeout(deadline);
    deadline = setTimeout(() => line.close(), SILENT);
  };
  const askWhenDue = () => {
    if (!document.hidden && Date.now() - asked >= (isOpen() ? SLOWLY : ASK)) ask();
  };
  every(PING, ping, signal);
  every(1_000, askWhenDue, signal);
  document.addEventListener("visibilitychange", () => document.hidden || ask(), { signal });
  addEventListener("online", ask, { signal });
  signal?.addEventListener("abort", () => {
    clearTimeout(retry);
    line.close();
  });
  connect();
}
