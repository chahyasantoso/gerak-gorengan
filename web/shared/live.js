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

export function keepFresh(path, refresh) {
  let line = null;
  let tries = 0;
  let asked = 0;
  let deadline = null;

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
      setTimeout(connect, WAITS[Math.min(tries++, WAITS.length - 1)]);
    };
  }

  setInterval(() => {
    if (!isOpen()) return;
    line.send("ping");
    clearTimeout(deadline);
    deadline = setTimeout(() => line.close(), SILENT);
  }, PING);
  setInterval(() => {
    if (!document.hidden && Date.now() - asked >= (isOpen() ? SLOWLY : ASK)) ask();
  }, 1_000);
  document.addEventListener("visibilitychange", () => document.hidden || ask());
  connect();
}
