// A bell for new orders. Browsers allow sound only after a tap, so the seller turns it on.
const NOTES = [
  [880, 0],
  [1320, 0.14],
]; // Hz, and the second it starts

export function createBell() {
  let audio = null;
  let on = false;

  function ring() {
    if (!on) return;
    for (const [pitch, after] of NOTES) {
      const at = audio.currentTime + after;
      const tone = new OscillatorNode(audio, { type: "triangle", frequency: pitch });
      const loud = new GainNode(audio, { gain: 0 });
      loud.gain.setValueAtTime(0.5, at);
      loud.gain.exponentialRampToValueAtTime(0.001, at + 0.7);
      tone.connect(loud).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.7);
    }
  }
  return {
    ring,
    // Returns whether it is on now. It rings once, so that the seller hears it.
    toggle() {
      audio ??= new AudioContext();
      on = !on;
      ring();
      return on;
    },
  };
}
