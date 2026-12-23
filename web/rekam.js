// The slow-moment recorder: open the page with ?rekam. While the page moves it notes every frame's gap and
// how far the page was scrolled, and once it rests it shows a short report and hands it to the preview
// server, if that takes it. It is not loaded otherwise.
export function record({ where, version }) {
  const box = document.createElement("pre");
  box.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:9;margin:0;padding:8px 10px;border-radius:8px;background:#000c;color:#fff;font:11px/1.35 monospace;pointer-events:none";
  box.textContent = "Rekam: gulir pelan sampai habis, lalu buka kantong";
  document.body.append(box);
  const parts = [["buka", 0], ["menu", 340], ["cabe", 1200], ["ambil", 1400], ["gerobak", 1660], ["ulasan", 1880], ["bungkus", 2160]];
  const all = new Map();
  let usual = 1000 / 60;
  let frames = [];
  const slow = []; // the twenty longest frames: where, how long, and how long the page itself was busy
  let busy = 0;
  const after = new MessageChannel();
  after.port1.onmessage = (e) => (busy = performance.now() - e.data);
  let last = 0;
  let still = 0;
  let was = "";
  const nameOf = (v, panel) => (panel ? "kantong" : parts.findLast(([, from]) => v >= from)[0]);
  const report = () => {
    const gaps = frames.map((f) => f.gap).sort((a, b) => a - b);
    // The screen's own rate: the quickest tenth of the frames.
    usual = Math.min(usual, gaps[Math.floor(gaps.length * 0.1)]);
    for (const { gap, name, work, v } of frames) {
      const sum = all.get(name) ?? { n: 0, ms: 0, late: 0, worst: 0, work: 0 };
      sum.work += work;
      slow.push([Math.round(v), Math.round(gap), Math.round(work)]);
      sum.n += 1;
      sum.ms += gap;
      sum.late += gap > usual * 1.6 ? 1 : 0;
      sum.worst = Math.max(sum.worst, gap);
      all.set(name, sum);
    }
    slow.sort((a, b) => b[1] - a[1]).splice(20);
    frames = [];
    const lines = [...all].map(([name, s]) => `${name.padEnd(8)}${String(Math.round((s.n / s.ms) * 1000)).padStart(4)} fps  telat ${String(Math.round((s.late / s.n) * 100)).padStart(2)}%  maks ${Math.round(s.worst)} ms  kerja ${(s.work / s.n).toFixed(1)}`);
    box.textContent = lines.join("\n");
    fetch("/rekam", { method: "POST", body: JSON.stringify({ version, screen: [innerWidth, innerHeight, devicePixelRatio], usual: Math.round(usual * 10) / 10, lines, slow }) }).catch(() => {});
  };
  const tick = (now) => {
    const { v, panel } = where();
    const state = `${Math.round(v * 2)} ${panel}`;
    if (state !== was) still = now;
    was = state;
    // Moving, or moved less than a second ago.
    if (now - still < 1000 && last) frames.push({ gap: now - last, name: nameOf(v, panel), work: busy, v });
    else if (frames.length > 40) report();
    else frames = [];
    last = now;
    after.port2.postMessage(now);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
