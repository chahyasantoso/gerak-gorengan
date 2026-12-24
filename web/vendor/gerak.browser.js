// src/core/compose.ts
var MULTIPLIED = /* @__PURE__ */ new Set(["scale", "scaleX", "scaleY", "scaleZ", "opacity"]);
function multiplies(name) {
  return MULTIPLIED.has(name);
}
function identity(name) {
  return multiplies(name) ? 1 : 0;
}
function applyLane(below, own, mode, weight) {
  const out2 = { ...below };
  for (const [name, value] of Object.entries(own)) {
    const under = below[name] ?? identity(name);
    switch (mode) {
      case "replace":
        out2[name] = weight === 1 ? value : under + (value - under) * weight;
        break;
      case "add": {
        const base = identity(name);
        const scaled = weight === 1 ? value : base + (value - base) * weight;
        out2[name] = multiplies(name) ? under * scaled : under + scaled;
        break;
      }
    }
  }
  return out2;
}

// src/moves/math/spring.ts
var SPRING_STIFFNESS = 170;
var SPRING_DAMPING = 26;
var REST = 1e-4;
function check({ stiffness, damping }) {
  if (!(stiffness > 0) || !(damping >= 0))
    throw new RangeError("spring: stiffness must be above 0 and damping at least 0.");
}
function spring(offset, speed, seconds, options) {
  check(options);
  if (seconds === 0) return { offset, speed };
  const natural = Math.sqrt(options.stiffness);
  const ratio = options.damping / (2 * natural);
  if (ratio < 1) {
    const ringing = natural * Math.sqrt(1 - ratio * ratio);
    const decay = Math.exp(-ratio * natural * seconds);
    const cos = Math.cos(ringing * seconds);
    const sin = Math.sin(ringing * seconds);
    const b2 = (speed + ratio * natural * offset) / ringing;
    return {
      offset: decay * (offset * cos + b2 * sin),
      speed: decay * ((b2 * ringing - ratio * natural * offset) * cos - (offset * ringing + ratio * natural * b2) * sin)
    };
  }
  if (ratio === 1) {
    const decay = Math.exp(-natural * seconds);
    const b2 = speed + natural * offset;
    return {
      offset: (offset + b2 * seconds) * decay,
      speed: (b2 - natural * (offset + b2 * seconds)) * decay
    };
  }
  const root = natural * Math.sqrt(ratio * ratio - 1);
  const fast = -ratio * natural - root;
  const slow = -natural / (ratio + Math.sqrt(ratio * ratio - 1));
  const a = (speed - slow * offset) / (fast - slow);
  const b = offset - a;
  return {
    offset: a * Math.exp(fast * seconds) + b * Math.exp(slow * seconds),
    speed: a * fast * Math.exp(fast * seconds) + b * slow * Math.exp(slow * seconds)
  };
}
function springMemory(options, rest) {
  check(options);
  const natural = Math.sqrt(options.stiffness);
  const ratio = options.damping / (2 * natural);
  const rate = ratio < 1 ? ratio * natural : natural / (ratio + Math.sqrt(ratio * ratio - 1));
  return rate > 0 ? Math.log(1 / rest) / (rate / 2) : Infinity;
}
function springLanding(offset, speed, options) {
  check(options);
  return offset === 0 && speed === 0 ? 0 : springMemory(options, REST) * 1e3;
}

// src/core/envelope.ts
function insertEvent(events, event) {
  let i = events.length;
  while (i > 0) {
    const before = events[i - 1];
    if (before === void 0 || before.at <= event.at) break;
    i -= 1;
  }
  events.splice(i, 0, event);
}
function envelopeAt(events, time, epoch) {
  if (events.length === 0) return { weight: 1, epoch, fading: false };
  let weight = 1;
  let slope = 0;
  let ms = 1;
  let since = Number.NEGATIVE_INFINITY;
  let emptied = epoch;
  const advance = (to) => {
    if (slope < 0) {
      const empty = since + weight * ms;
      if (empty <= to) {
        emptied = empty;
        weight = 1;
        slope = 0;
      } else weight -= (to - since) / ms;
    } else if (slope > 0) {
      const full = since + (1 - weight) * ms;
      if (full <= to) {
        weight = 1;
        slope = 0;
      } else weight += (to - since) / ms;
    }
    since = to;
  };
  for (const event of events) {
    if (event.at > time) break;
    advance(event.at);
    switch (event.kind) {
      case "release":
        if (event.ms <= 0) {
          emptied = event.at;
          weight = 1;
          slope = 0;
        } else {
          slope = -1;
          ms = event.ms;
        }
        break;
      case "start":
        if (slope < 0) slope = 1;
        break;
    }
  }
  advance(time);
  return { weight, epoch: emptied, fading: slope !== 0 };
}

// src/core/value.ts
var SPEED_WINDOW = 100;
var sampleAt;
function createPausableState(id, at, running) {
  return { kind: "pausable", id, history: [{ at, n: 0, running }] };
}
function pausableAt(value, time) {
  for (let i = value.history.length - 1; i >= 0; i -= 1) {
    const entry = value.history[i];
    if (entry !== void 0 && entry.at <= time)
      return { n: entry.running ? entry.n + time - entry.at : entry.n, running: entry.running };
  }
  return { n: value.history[0]?.n ?? 0, running: false };
}
function setRunning(value, at, running, keepFrom) {
  const { n } = pausableAt(value, at);
  const entries = value.history.filter((entry) => entry.at < at);
  entries.push({ at, n, running });
  const first = entries.findLastIndex((entry) => entry.at <= keepFrom);
  value.history = first > 0 ? entries.slice(first) : entries;
}
function createValueState(id, initial) {
  return {
    kind: "set",
    id,
    history: [{ at: Number.NEGATIVE_INFINITY, n: initial, jump: false }],
    smoothed: []
  };
}
function createSmoothState(id, source, at, options) {
  const initial = valueAt(source, at);
  const state = {
    kind: "smooth",
    id,
    source,
    options,
    segments: [
      {
        at: Number.NEGATIVE_INFINITY,
        offset: 0,
        speed: 0,
        to: initial,
        lands: Number.NEGATIVE_INFINITY
      }
    ]
  };
  source.smoothed.push(state);
  return state;
}
function smoothSegmentAt(value, time) {
  for (let i = value.segments.length - 1; i >= 0; i -= 1) {
    const entry = value.segments[i];
    if (entry !== void 0 && entry.at <= time) return entry;
  }
  const first = value.segments[0];
  if (first !== void 0) return first;
  return {
    at: Number.NEGATIVE_INFINITY,
    offset: 0,
    speed: 0,
    to: 0,
    lands: Number.NEGATIVE_INFINITY
  };
}
function smoothStateAt(value, time) {
  const segment = smoothSegmentAt(value, time);
  if (time >= segment.lands) return { n: segment.to, speed: 0 };
  const state = spring(segment.offset, segment.speed, (time - segment.at) / 1e3, value.options);
  return { n: segment.to + state.offset, speed: state.speed };
}
function valueAt(value, time) {
  switch (value.kind) {
    case "set": {
      for (let i = value.history.length - 1; i >= 0; i -= 1) {
        const entry = value.history[i];
        if (entry !== void 0 && entry.at <= time) return entry.n;
      }
      return value.history[0]?.n ?? 0;
    }
    case "smooth":
      return smoothStateAt(value, time).n;
    case "pausable":
      return pausableAt(value, time).n;
  }
}
function speedAt(value, time) {
  switch (value.kind) {
    case "set": {
      let latestIndex = -1;
      for (let i = value.history.length - 1; i >= 0; i -= 1) {
        const entry = value.history[i];
        if (entry !== void 0 && Number.isFinite(entry.at) && entry.at <= time) {
          latestIndex = i;
          break;
        }
      }
      if (latestIndex < 0) return 0;
      const latest = value.history[latestIndex];
      if (latest === void 0 || latest.jump || time - latest.at > SPEED_WINDOW) return 0;
      let start = 0;
      for (let i = latestIndex - 1; i >= 0; i -= 1) {
        if (value.history[i]?.jump) {
          start = i;
          break;
        }
      }
      const from = latest.at - SPEED_WINDOW;
      for (let i = start; i < latestIndex; i += 1) {
        const entry = value.history[i];
        if (entry !== void 0 && Number.isFinite(entry.at) && entry.at >= from && entry.at < latest.at)
          return (latest.n - entry.n) / (latest.at - entry.at) * 1e3;
      }
      return 0;
    }
    case "smooth":
      return smoothStateAt(value, time).speed;
    case "pausable":
      return pausableAt(value, time).running ? 1e3 : 0;
  }
}
function settling(value, time) {
  switch (value.kind) {
    case "set":
      return false;
    case "smooth":
      return time < smoothSegmentAt(value, time).lands;
    case "pausable":
      return pausableAt(value, time).running;
  }
}
function withSample(at, work) {
  const previous = sampleAt;
  sampleAt = at;
  try {
    return work();
  } finally {
    sampleAt = previous;
  }
}
function sampling() {
  return sampleAt !== void 0;
}
function readValue(value, time) {
  if (sampleAt !== void 0 && time === sampleAt - 1)
    return valueAt(value, sampleAt) - speedAt(value, sampleAt) / 1e3;
  return valueAt(value, time);
}
function sampleTime(time) {
  return sampleAt !== void 0 && time === sampleAt - 1 ? sampleAt : time;
}
function setSmooth(value, at, to, keepFrom, jump) {
  const last = value.segments.at(-1);
  if (last !== void 0 && last.at === at) value.segments.pop();
  if (jump) {
    value.segments.push({ at, offset: 0, speed: 0, to, lands: at });
  } else {
    const current = smoothStateAt(value, at);
    const offset = current.n - to;
    const speed = current.speed;
    const lands = at + springLanding(offset, speed, value.options);
    value.segments.push({ at, offset, speed, to, lands });
  }
  let first = 0;
  for (let i = 0; i < value.segments.length; i += 1) {
    const entry = value.segments[i];
    if (entry !== void 0 && entry.at < keepFrom) first = i;
  }
  if (first > 0) value.segments = value.segments.slice(first);
}
function setValue(value, at, n, keepFrom, jump = false) {
  const last = value.history.at(-1);
  if (last !== void 0 && last.at === at) value.history.pop();
  value.history.push({ at, n, jump });
  let first = 0;
  for (let i = 0; i < value.history.length; i += 1) {
    const entry = value.history[i];
    if (entry !== void 0 && entry.at < keepFrom) {
      if (entry.jump && entry.at >= at - SPEED_WINDOW) break;
      first = i;
    }
  }
  if (first > 0) value.history = value.history.slice(first);
  for (const child of value.smoothed) setSmooth(child, at, n, keepFrom, jump);
}

// src/core/element.ts
function createLane(name, mode, order, index, weight) {
  return {
    name,
    mode,
    order,
    index,
    weight,
    runs: [],
    events: [],
    epoch: Number.NEGATIVE_INFINITY
  };
}
function lanesInOrder(element) {
  element.ordered ??= [
    ...[...element.lanes].sort((a, b) => a.order - b.order || a.index - b.index),
    element.exit
  ];
  return element.ordered;
}
function insertRun(lane, run) {
  let i = lane.runs.length;
  while (i > 0) {
    const before = lane.runs[i - 1];
    if (before === void 0 || before.startAt <= run.startAt) break;
    i -= 1;
  }
  lane.runs.splice(i, 0, run);
}
function weightAt(lane, time) {
  const weight = lane.weight;
  switch (weight.kind) {
    case "fixed":
      return Math.min(1, Math.max(0, weight.n));
    case "value":
      return Math.min(1, Math.max(0, readValue(weight.value, time)));
  }
}
function compose(element, time, stop) {
  let pose = { ...element.rest };
  for (const lane of lanesInOrder(element)) {
    if (lane === stop) break;
    if (lane.runs.length === 0) continue;
    const envelope = envelopeAt(lane.events, time, lane.epoch);
    const own = lanePose(element, lane, time, void 0, envelope.epoch);
    if (Object.keys(own).length > 0)
      pose = applyLane(pose, own, lane.mode, weightAt(lane, time) * envelope.weight);
  }
  return pose;
}
function lanePose(element, lane, time, cut, epoch = envelopeAt(lane.events, time, lane.epoch).epoch) {
  const [only] = lane.runs;
  if (only !== void 0 && lane.runs.length === 1 && cut === void 0)
    return only.startAt > time || only.startAt < epoch ? {} : runPose(element, only, time) ?? {};
  const counted = [];
  for (const run of lane.runs) {
    if (cut !== void 0 && run === cut.run) {
      if (run.startAt <= time && run.startAt >= epoch) counted.push({ run, limit: cut.before });
      break;
    }
    if (run.startAt > time || run.startAt < epoch) continue;
    counted.push({ run, limit: run.segments.length });
  }
  const claimed = /* @__PURE__ */ new Set();
  const pose = {};
  for (let i = counted.length - 1; i >= 0; i -= 1) {
    const entry = counted[i];
    if (entry === void 0) continue;
    const own = runPose(element, entry.run, time, entry.limit);
    if (own !== void 0) {
      for (const [name, value] of Object.entries(own)) if (!claimed.has(name)) pose[name] = value;
    }
    for (const name of claims(element, entry.run, time, entry.limit)) claimed.add(name);
  }
  return pose;
}
function claims(element, run, time, limit = run.segments.length) {
  const names = new Set(run.claimed);
  run.segments.forEach((segment, i) => {
    if (i >= limit || segment.from > time) return;
    switch (segment.kind) {
      case "move":
        for (const name of learn(element, run, i).props) names.add(name);
        break;
      case "stop":
        break;
    }
  });
  return names;
}
function clockOf(run, time) {
  return run.time?.kind === "pausable" ? valueAt(run.time, time) : time;
}
function numberOf(run) {
  return run.time?.kind === "pausable" ? void 0 : run.time;
}
function segmentAt(run, time, limit) {
  for (let i = Math.min(limit, run.segments.length) - 1; i >= 0; i -= 1) {
    const segment = run.segments[i];
    if (segment !== void 0 && segment.from <= time) return i;
  }
  return -1;
}
function runPose(element, run, time, limit = run.segments.length) {
  const i = segmentAt(run, time, limit);
  const segment = run.segments[i];
  if (segment === void 0) return void 0;
  switch (segment.kind) {
    case "stop":
      segment.frozen ??= runPose(element, run, segment.from, i) ?? {};
      return segment.frozen;
    case "move": {
      const learned = learn(element, run, i);
      return {
        ...learned.held,
        ...movePose(segment.step, learned, numberOf(run), clockOf(run, time) - learned.from, time)
      };
    }
  }
}
function movePose(step, learned, value, t, time) {
  if (value === void 0) {
    const pose = step(t, learned.start);
    if (pose === null) return restOf(step, learned, t);
    if (t > learned.seen) learned.seen = t;
    return pose;
  }
  if (!ended(learned, time)) {
    const pose = step(readValue(value, time), learned.start);
    if (pose !== null) return pose;
  }
  return learned.rest ?? pick(learned.start.pose, learned.props);
}
function moving(element, run, time) {
  const i = segmentAt(run, time, run.segments.length);
  const segment = run.segments[i];
  if (segment === void 0) return false;
  switch (segment.kind) {
    case "stop":
      return false;
    case "move": {
      const value = numberOf(run);
      if (value !== void 0) return settling(value, time);
      if (run.time !== void 0 && !settling(run.time, time)) return false;
      const learned = learn(element, run, i);
      const t = clockOf(run, time) - learned.from;
      if (segment.restsFrom !== void 0 && t >= segment.restsFrom) return false;
      return segment.step(t, learned.start) !== null;
    }
  }
}
function runStatus(element, run, time) {
  const i = segmentAt(run, time, run.segments.length);
  const segment = run.segments[i];
  if (segment === void 0) return "waiting";
  switch (segment.kind) {
    case "stop":
      return "stopped";
    case "move": {
      const learned = learn(element, run, i);
      if (numberOf(run) !== void 0) return ended(learned, time) ? "ended" : "running";
      const t = clockOf(run, time) - learned.from;
      return segment.step(t, learned.start) === null ? "ended" : "running";
    }
  }
}
function ended(learned, time) {
  return learned.endedAt !== void 0 && sampleTime(time) >= learned.endedAt;
}
function endValueRuns(element, value, at, before) {
  for (const lane of lanesInOrder(element))
    for (const run of lane.runs) {
      if (run.time !== value) continue;
      const i = segmentAt(run, at, run.segments.length);
      const segment = run.segments[i];
      if (segment === void 0) continue;
      switch (segment.kind) {
        case "stop":
          break;
        case "move": {
          const learned = learn(element, run, i);
          if (learned.endedAt !== void 0) break;
          if (segment.step(valueAt(value, at), learned.start) !== null) break;
          learned.endedAt = at;
          learned.rest = segment.step(before, learned.start) ?? pick(learned.start.pose, learned.props);
          break;
        }
      }
    }
}
function restOf(step, learned, t) {
  if (learned.rest !== void 0) return learned.rest;
  let low = Math.floor(learned.seen);
  const first = step(low, learned.start);
  if (first === null) {
    learned.rest = {};
    return learned.rest;
  }
  let lowPose = first;
  let high = Math.max(1, Math.ceil(t));
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    const pose = step(middle, learned.start);
    if (pose === null) high = middle;
    else {
      low = middle;
      lowPose = pose;
    }
  }
  learned.rest = lowPose;
  return lowPose;
}
function pick(pose, names) {
  const out2 = {};
  for (const name of names) {
    const value = pose[name];
    if (value !== void 0) out2[name] = value;
  }
  return out2;
}
function learn(element, run, i) {
  const segment = run.segments[i];
  if (segment === void 0) throw new RangeError(`gerak: run ${run.id} has no segment ${i}`);
  switch (segment.kind) {
    case "stop":
      throw new RangeError(`gerak: segment ${i} of run ${run.id} is a stop`);
    case "move":
      return segment.learned ?? learnMove(element, run, i, segment);
  }
}
function learnMove(element, run, i, segment) {
  const lane = run.lane;
  const at = segment.from;
  const epoch = envelopeAt(lane.events, at, lane.epoch).epoch;
  const viewAt = (time) => {
    const own = lanePose(element, lane, time, { run, before: i }, epoch);
    const below = compose(element, time, lane);
    const names = /* @__PURE__ */ new Set([
      ...Object.keys(element.rest),
      ...Object.keys(below),
      ...Object.keys(own)
    ]);
    const view = {};
    for (const name of names) view[name] = own[name] ?? fallback(lane.mode, below, name);
    return view;
  };
  return withSample(void 0, () => {
    const now = viewAt(at);
    const before = withSample(at, () => viewAt(at - 1));
    const speed = {};
    for (const [name, value2] of Object.entries(now))
      speed[name] = (value2 - (before[name] ?? value2)) * 1e3;
    const mode = lane.mode;
    const probe = segment.step(0, { at, pose: now, speed, mode });
    const props = new Set(probe === null ? [] : Object.keys(probe));
    for (const name of props)
      if (!(name in now)) {
        now[name] = identity(name);
        speed[name] = 0;
      }
    const held = {};
    if (i > 0) {
      for (const [name, value2] of Object.entries(runPose(element, run, at, i) ?? {}))
        if (!props.has(name)) held[name] = value2;
    }
    const begun = { at, pose: pick(now, props), speed: pick(speed, props), mode };
    const value = numberOf(run);
    const done = value !== void 0 && segment.step(readValue(value, at), begun) === null;
    const learned = {
      start: begun,
      props,
      held,
      rest: void 0,
      endedAt: done ? at : void 0,
      seen: 0,
      from: clockOf(run, at)
    };
    segment.learned = learned;
    return learned;
  });
}
function fallback(mode, below, name) {
  switch (mode) {
    case "replace":
      return below[name] ?? identity(name);
    case "add":
      return identity(name);
  }
}
function forget(element, time) {
  for (const lane of lanesInOrder(element))
    for (const run of lane.runs)
      for (const segment of run.segments) {
        if (segment.from < time) continue;
        switch (segment.kind) {
          case "move":
            segment.learned = void 0;
            break;
          case "stop":
            segment.frozen = void 0;
            break;
        }
      }
}
function learnStarted(element, now) {
  for (const lane of lanesInOrder(element))
    for (const run of lane.runs)
      run.segments.forEach((segment, i) => {
        if (segment.from > now) return;
        switch (segment.kind) {
          case "move":
            learn(element, run, i);
            break;
          case "stop":
            runPose(element, run, segment.from, i + 1);
            break;
        }
      });
}
function takenOver(element, run, time) {
  if (run.dropped) return true;
  if (run.startAt > time || run.segments.some((segment) => segment.from > time)) return false;
  const lane = run.lane;
  const at = lane.runs.indexOf(run);
  if (at < 0) return true;
  if (at === lane.runs.length - 1) return claims(element, run, time).size === 0;
  const later = /* @__PURE__ */ new Set();
  for (const other of lane.runs.slice(at + 1))
    if (other.startAt <= time) for (const name of claims(element, other, time)) later.add(name);
  for (const name of claims(element, run, time)) if (!later.has(name)) return false;
  return true;
}
function prune(element, time) {
  for (const lane of lanesInOrder(element)) {
    if (lane.runs.length === 0 && lane.events.length === 0) continue;
    const envelope = envelopeAt(lane.events, time, lane.epoch);
    if (!envelope.fading && envelope.weight === 1) {
      lane.epoch = envelope.epoch;
      lane.events = lane.events.filter((event) => event.at > time);
    }
    const kept = lane.runs.filter((run) => {
      const gone = run.startAt < envelope.epoch || takenOver(element, run, time);
      if (gone) run.dropped = true;
      return !gone;
    });
    lane.runs.splice(0, lane.runs.length, ...kept);
    for (const run of lane.runs) fold(element, run, time);
  }
}
function fold(element, run, time) {
  const last = run.segments.length - 1;
  const latest = run.segments[last];
  if (last < 1 || latest === void 0 || latest.from > time) return;
  switch (latest.kind) {
    case "move":
      learn(element, run, last);
      break;
    case "stop":
      runPose(element, run, latest.from, last + 1);
      break;
  }
  for (const name of claims(element, run, time, last)) run.claimed.add(name);
  run.segments = [latest];
}

// src/core/rests.ts
var RESTS = /* @__PURE__ */ Symbol.for("gerak.rests");
function restsAfter(move, after) {
  Object.defineProperty(move, RESTS, { value: after });
}
function restsFrom(move, params) {
  if (typeof move !== "function") return void 0;
  const after = Reflect.get(move, RESTS);
  if (typeof after !== "function") return void 0;
  const from = Reflect.apply(after, void 0, [params]);
  return typeof from === "number" ? from : void 0;
}

// src/core/starts.ts
function createStarts() {
  const heap = [];
  const swap = (a, b) => {
    const first = heap[a];
    const second = heap[b];
    if (first === void 0 || second === void 0) return;
    heap[a] = second;
    heap[b] = first;
  };
  const before = (a, b) => {
    const first = heap[a];
    const second = heap[b];
    return first !== void 0 && second !== void 0 && first.at < second.at;
  };
  const siftDown = (start) => {
    let i = start;
    while (true) {
      const left = 2 * i + 1;
      const right = left + 1;
      let least = i;
      if (before(left, least)) least = left;
      if (before(right, least)) least = right;
      if (least === i) return;
      swap(i, least);
      i = least;
    }
  };
  return {
    push: (at, item) => {
      heap.push({ at, item });
      let i = heap.length - 1;
      while (i > 0) {
        const parent = i - 1 >> 1;
        if (!before(i, parent)) break;
        swap(i, parent);
        i = parent;
      }
    },
    first: () => heap[0],
    shift: () => {
      const last = heap.pop();
      if (last === void 0 || heap.length === 0) return;
      heap[0] = last;
      siftDown(0);
    },
    forget: (item) => {
      let write = 0;
      for (let read = 0; read < heap.length; read += 1) {
        const entry = heap[read];
        if (entry !== void 0 && entry.item !== item) {
          heap[write] = entry;
          write += 1;
        }
      }
      if (write === heap.length) return;
      heap.length = write;
      for (let i = (heap.length >> 1) - 1; i >= 0; i -= 1) siftDown(i);
    }
  };
}

// src/core/engine.ts
var MAIN = "main";
var ROUNDING = 1e-6;
var FULL = { kind: "fixed", n: 1 };
function fireCrossings(entries, prev, next, onError) {
  if (entries.size === 0 || next === prev || Number.isNaN(prev) || Number.isNaN(next)) return;
  const direction = next > prev ? "forward" : "back";
  const passed = [];
  for (const entry of entries) {
    if (direction === "forward" ? prev < entry.at && next >= entry.at : prev >= entry.at && next < entry.at)
      passed.push(entry);
  }
  if (passed.length === 0) return;
  passed.sort(
    (a, b) => direction === "forward" ? a.at - b.at || a.order - b.order : b.at - a.at || a.order - b.order
  );
  for (const entry of passed) {
    if (!entries.has(entry)) continue;
    try {
      entry.listener(direction);
    } catch (error) {
      entries.delete(entry);
      onError(error);
    }
  }
}
function isExit(args) {
  return typeof args[0] === "function";
}
function derived(t, start, params, world) {
  return params.fn(...params.inputs.map((input) => world.poseOf(input, start.at + t)));
}
restsAfter(derived, () => 0);
function onNewPoses(fn) {
  let last;
  return (...poses) => {
    const known = last;
    if (known !== void 0 && poses.every((pose, i) => samePose(pose, known.poses[i] ?? {})))
      return known.out;
    const out2 = fn(...poses.map((pose) => ({ ...pose })));
    last = { poses, out: out2 };
    return out2;
  };
}
function samePose(a, b) {
  const names = Object.keys(a);
  if (names.length !== Object.keys(b).length) return false;
  return names.every((name) => a[name] === b[name]);
}
function createEngine(options) {
  const { clock, writer } = options;
  const elements = /* @__PURE__ */ new Set();
  const ownHandles = /* @__PURE__ */ new WeakSet();
  const pendingCuts = /* @__PURE__ */ new Set();
  const readers = /* @__PURE__ */ new Set();
  const starts = createStarts();
  const users = /* @__PURE__ */ new WeakMap();
  const uses = /* @__PURE__ */ new Map();
  const byId = /* @__PURE__ */ new Map();
  const derivedFrom = /* @__PURE__ */ new Map();
  const reading = /* @__PURE__ */ new Set();
  const read = /* @__PURE__ */ new Map();
  let horizon = Number.NEGATIVE_INFINITY;
  const world = {
    poseOf: (element2, asked) => {
      const state = byId.get(element2.id);
      if (state === void 0)
        throw new RangeError(`gerak: element ${element2.id} is not in this engine's page`);
      if (asked < horizon - ROUNDING)
        throw new RangeError(`gerak: ${asked} is older than the engine keeps (${horizon})`);
      const time = Math.max(asked, horizon);
      const known = read.get(state);
      if (known !== void 0 && known.time === time && !sampling()) return { ...known.pose };
      if (reading.has(element2.id))
        throw new RangeError(`gerak: element ${element2.id} follows itself through a loop`);
      reading.add(element2.id);
      try {
        const pose = compose(state, time);
        if (!sampling()) read.set(state, { time, pose });
        return { ...pose };
      } finally {
        reading.delete(element2.id);
      }
    }
  };
  const listeners = /* @__PURE__ */ new Set();
  const values = /* @__PURE__ */ new WeakMap();
  let ids = 0;
  let seq = 0;
  let scheduled = false;
  let dirty = false;
  let failed;
  const guard = (run, step) => (t, start) => {
    try {
      return step(t, start);
    } catch (error) {
      failed ??= run;
      throw error;
    }
  };
  const stepOn = (time, step) => {
    if (time === void 0) return step;
    switch (time.kind) {
      case "set":
      case "pausable":
        return step;
      case "smooth":
        return (t, start) => {
          const pose = step(t, start);
          if (pose === null)
            throw new RangeError(
              "gerak: a move on a smoothed value must not return null; wrap it with scrub"
            );
          return pose;
        };
    }
  };
  const emit = (call) => {
    for (const listener of listeners) listener(call);
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    clock.schedule(tick);
  };
  const watchers = /* @__PURE__ */ new Set();
  const setCrossings = /* @__PURE__ */ new WeakMap();
  const watchedCrossings = /* @__PURE__ */ new WeakMap();
  let crossOrder = 0;
  const timeSignal = {
    get current() {
      return clock.now();
    },
    get speed() {
      return 1e3;
    }
  };
  const stateOf = (value2) => {
    if (value2 === timeSignal)
      throw new TypeError(
        "gerak: engine.time() cannot be a run's time, a lane's weight or a smooth source"
      );
    const state = values.get(value2);
    if (state === void 0) throw new TypeError("gerak: this value was not made by this engine");
    return state;
  };
  const laneWeight = (weight) => {
    switch (typeof weight) {
      case "number":
        return { kind: "fixed", n: weight };
      case "object": {
        const value2 = stateOf(weight);
        if (value2.kind === "pausable")
          throw new TypeError("gerak: a pausable time cannot be a lane's weight");
        return { kind: "value", value: value2 };
      }
    }
  };
  const weightCall = (weight) => {
    if (weight === void 0) return void 0;
    switch (weight.kind) {
      case "fixed":
        return weight;
      case "value":
        return { kind: "value", value: weight.value.id };
    }
  };
  const weightSettling = (weight, now) => {
    switch (weight.kind) {
      case "fixed":
        return false;
      case "value":
        return settling(weight.value, now);
    }
  };
  const removedBy = (element2, now) => element2.removeAt !== void 0 && now >= element2.removeAt;
  const active = (element2, now) => {
    if (element2.written === void 0 || element2.removeAt !== void 0) return true;
    for (const lane of lanesInOrder(element2)) {
      if (weightSettling(lane.weight, now) || envelopeAt(lane.events, now, lane.epoch).fading || lane.events.some((event) => event.at > now))
        return true;
      for (const run of lane.runs) if (run.startAt > now || moving(element2, run, now)) return true;
    }
    return false;
  };
  const markCut = (element2) => {
    const cutting = [element2];
    const seen = /* @__PURE__ */ new Set();
    for (let cut = cutting.pop(); cut !== void 0; cut = cutting.pop()) {
      if (seen.has(cut)) continue;
      seen.add(cut);
      pendingCuts.add(cut);
      cutting.push(...derivedFrom.get(cut) ?? []);
    }
  };
  const detach = (element2) => {
    elements.delete(element2);
    starts.forget(element2);
    readers.delete(element2);
    for (const used of uses.get(element2) ?? []) users.get(used)?.delete(element2);
    uses.delete(element2);
    derivedFrom.delete(element2);
    for (const dependents of derivedFrom.values()) dependents.delete(element2);
    byId.delete(element2.id);
    read.delete(element2);
    writer.detach(element2.node);
    dirty = true;
  };
  const use = (element2, value2) => {
    const using = users.get(value2) ?? /* @__PURE__ */ new Set();
    using.add(element2);
    users.set(value2, using);
    const used = uses.get(element2) ?? /* @__PURE__ */ new Set();
    used.add(value2);
    uses.set(element2, used);
  };
  const settleBefore = () => {
    const now = clock.now();
    for (let next = starts.first(); next !== void 0 && next.at <= now; next = starts.first()) {
      if (elements.has(next.item)) learnStarted(next.item, now);
      starts.shift();
    }
    read.clear();
    return now;
  };
  const relearn = (now, changed = elements) => {
    read.clear();
    for (const element2 of changed) forget(element2, now);
    for (const element2 of changed) learnStarted(element2, now);
  };
  const around = (element2) => /* @__PURE__ */ new Set([element2, ...readers]);
  const takeFailed = () => {
    const run = failed;
    failed = void 0;
    return run;
  };
  const recover = (now, work, onError) => {
    while (true) {
      failed = void 0;
      try {
        return work();
      } catch (error) {
        let bad = takeFailed();
        if (bad === void 0 || bad.dropped) throw error;
        onError(error);
        while (bad !== void 0) {
          drop(bad);
          read.clear();
          try {
            relearn(now);
            break;
          } catch (next) {
            bad = takeFailed();
            if (bad === void 0 || bad.dropped) throw next;
          }
        }
      }
    }
  };
  const watchedAt = (source, now) => {
    switch (source.kind) {
      case "value":
        return valueAt(source.state, now);
      case "time":
        return now;
    }
  };
  const watchedMoving = (source, now) => {
    switch (source.kind) {
      case "value":
        return settling(source.state, now);
      case "time":
        return true;
    }
  };
  const runWatchers = (now, onError) => {
    let fired = false;
    for (const watcher of [...watchers]) {
      if (!watchers.has(watcher)) continue;
      const n = watchedAt(watcher.source, now);
      const last = watcher.passed;
      if (last !== void 0 && (last.n === n || Number.isNaN(last.n) && Number.isNaN(n)))
        continue;
      watcher.passed = { n };
      fired = true;
      try {
        watcher.fn(n);
      } catch (error) {
        if (watcher.stopOnError) watchers.delete(watcher);
        onError(error);
      }
    }
    return fired;
  };
  const addWatcher = (source, fn, stopOnError) => {
    const watcher = { source, fn, stopOnError, passed: void 0 };
    watchers.add(watcher);
    schedule();
    return () => {
      watchers.delete(watcher);
    };
  };
  const watch = (signal, fn) => {
    const source = signal === timeSignal ? { kind: "time" } : { kind: "value", state: stateOf(signal) };
    return addWatcher(source, fn, true);
  };
  const crossWatched = (signal, source, initial, entry) => {
    let group = watchedCrossings.get(signal);
    if (group === void 0) {
      const entries = /* @__PURE__ */ new Set();
      let prev = initial;
      const stop = addWatcher(
        source,
        (n) => {
          const before = prev;
          prev = n;
          let caught2;
          fireCrossings(entries, before, n, (error) => {
            caught2 ??= { error };
          });
          if (entries.size === 0 && watchedCrossings.get(signal) === group) {
            watchedCrossings.delete(signal);
            stop();
          }
          if (caught2 !== void 0) throw caught2.error;
        },
        false
      );
      group = { entries, stop };
      watchedCrossings.set(signal, group);
    }
    group.entries.add(entry);
    const activeGroup = group;
    return () => {
      activeGroup.entries.delete(entry);
      if (activeGroup.entries.size === 0 && watchedCrossings.get(signal) === activeGroup) {
        watchedCrossings.delete(signal);
        activeGroup.stop();
      }
    };
  };
  const cross = (signal, at, listener) => {
    const entry = { at, order: crossOrder++, listener };
    if (signal === timeSignal) return crossWatched(signal, { kind: "time" }, clock.now(), entry);
    const state = stateOf(signal);
    switch (state.kind) {
      case "set": {
        let entries = setCrossings.get(state);
        if (entries === void 0) {
          entries = /* @__PURE__ */ new Set();
          setCrossings.set(state, entries);
        }
        entries.add(entry);
        const activeEntries = entries;
        return () => {
          activeEntries.delete(entry);
        };
      }
      case "smooth":
      case "pausable":
        return crossWatched(signal, { kind: "value", state }, valueAt(state, clock.now()), entry);
    }
  };
  const drawnPose = (element2, now) => {
    const known = read.get(element2);
    if (known !== void 0 && known.time === now) return known.pose;
    const pose = compose(element2, now);
    if (derivedFrom.has(element2)) read.set(element2, { time: now, pose });
    return pose;
  };
  function draw() {
    failed = void 0;
    read.clear();
    const now = clock.now();
    let again = false;
    let caught2;
    const onError = (error) => {
      caught2 ??= { error };
      again = true;
    };
    const onWatchError = (error) => {
      caught2 ??= { error };
    };
    const leaving = [];
    for (const element2 of [...elements]) {
      if (removedBy(element2, now) && element2.exit.runs.length === 0) {
        leaving.push(element2);
        continue;
      }
      const pose = recover(now, () => drawnPose(element2, now), onError);
      const cut = pendingCuts.has(element2);
      if (element2.written === void 0 || cut || !samePose(pose, element2.written)) {
        if (cut) writer.cut?.(element2.node);
        writer.write(element2.node, pose);
        element2.written = pose;
        dirty = true;
      }
      const exitMoving = () => {
        const exit = element2.exit.runs[0];
        return exit !== void 0 && moving(element2, exit, now);
      };
      if (removedBy(element2, now) && !recover(now, exitMoving, onError)) {
        leaving.push(element2);
        continue;
      }
      if (recover(now, () => active(element2, now), onError)) again = true;
    }
    for (const element2 of leaving) detach(element2);
    if (leaving.length > 0 && readers.size > 0) again = true;
    for (const element2 of elements) recover(now, () => prune(element2, now - 1), onError);
    horizon = now - 1;
    if (runWatchers(now, onWatchError)) dirty = true;
    for (const watcher of watchers) if (watchedMoving(watcher.source, now)) again = true;
    if (dirty) {
      dirty = false;
      writer.flush?.();
    }
    pendingCuts.clear();
    if (again) schedule();
    if (caught2 !== void 0) throw caught2.error;
  }
  function tick() {
    scheduled = false;
    draw();
  }
  const declare = (element2, name, mode, order, weight) => {
    element2.ordered = void 0;
    const existing = element2.lanes.find((candidate) => candidate.name === name);
    if (existing !== void 0) {
      existing.mode = mode;
      existing.order = order ?? existing.order;
      existing.weight = weight ?? existing.weight;
      return existing;
    }
    const highest = Math.max(...element2.lanes.map((candidate) => candidate.order));
    const created = createLane(
      name,
      mode,
      order ?? highest + 1,
      element2.lanes.length,
      weight ?? FULL
    );
    element2.lanes.push(created);
    return created;
  };
  const element = (node, rest) => {
    const id = ids++;
    const state = {
      id,
      node,
      rest: { ...rest },
      lanes: [createLane(MAIN, "replace", 0, 0, FULL)],
      exit: createLane("", "replace", Number.POSITIVE_INFINITY, -1, FULL),
      ordered: void 0,
      removeAt: void 0,
      written: void 0
    };
    elements.add(state);
    byId.set(id, state);
    const live = () => elements.has(state) && !removedBy(state, clock.now());
    const own = {
      poseOf: (other, time) => {
        readers.add(state);
        return world.poseOf(other, time);
      }
    };
    const begin = (lane, runId, step, startAt, time, moveName, rests) => {
      const run = {
        id: runId,
        seq: seq++,
        lane,
        move: moveName === "" ? "anonymous" : moveName,
        startAt,
        time,
        segments: [],
        claimed: /* @__PURE__ */ new Set(),
        dropped: false
      };
      run.segments.push({
        kind: "move",
        from: startAt,
        step: guard(run, stepOn(time, step)),
        restsFrom: rests,
        learned: void 0
      });
      insertRun(lane, run);
      insertEvent(lane.events, { kind: "start", at: startAt, seq: run.seq });
      starts.push(startAt, state);
      return run;
    };
    const halt = (run, now) => {
      if (run.dropped) return false;
      if (now < run.startAt) {
        drop(run);
        return true;
      }
      if (takenOver(state, run, now)) return false;
      run.segments.push({ kind: "stop", from: now, frozen: void 0 });
      starts.push(now, state);
      return true;
    };
    emit({ kind: "element", time: clock.now(), element: id, node, rest: { ...rest } });
    state.written = { ...state.rest };
    writer.write(node, state.written);
    dirty = true;
    schedule();
    const handle = {
      id,
      node,
      lane: (name, lane) => {
        failed = void 0;
        const weight = lane.weight === void 0 ? void 0 : laneWeight(lane.weight);
        emit({
          kind: "lane",
          time: clock.now(),
          element: id,
          name,
          mode: lane.mode,
          order: lane.order,
          weight: weightCall(weight)
        });
        if (!live()) return;
        const now = settleBefore();
        declare(state, name, lane.mode, lane.order, weight);
        if (weight?.kind === "value") use(state, weight.value);
        relearn(now, around(state));
        schedule();
      },
      release: (name, release) => {
        failed = void 0;
        emit({
          kind: "release",
          time: clock.now(),
          element: id,
          name,
          ms: release.ms,
          at: release.at
        });
        const lane = state.lanes.find((candidate) => candidate.name === name);
        if (!live() || lane === void 0) return;
        const now = settleBefore();
        const at = Math.max(release.at ?? now, now);
        insertEvent(lane.events, { kind: "release", at, ms: release.ms, seq: seq++ });
        relearn(now, around(state));
        schedule();
      },
      run: (move, params, runOptions = {}) => {
        failed = void 0;
        const time = runOptions.time === void 0 ? void 0 : stateOf(runOptions.time);
        const runId = ids++;
        const laneName = runOptions.lane ?? MAIN;
        const bound = (use2) => use2(move, params);
        emit({
          kind: "run",
          time: clock.now(),
          element: id,
          run: runId,
          lane: laneName,
          at: runOptions.at,
          value: time?.id,
          bound
        });
        let runState;
        if (live()) {
          const now = settleBefore();
          const lane = state.lanes.find((candidate) => candidate.name === laneName) ?? declare(state, laneName, "add", void 0, void 0);
          const startAt = Math.max(runOptions.at ?? now, now);
          const made = begin(
            lane,
            runId,
            (t, start) => move(t, start, params, own),
            startAt,
            time,
            move.name,
            restsFrom(move, params)
          );
          if (time !== void 0) use(state, time);
          try {
            relearn(now, around(state));
          } catch (error) {
            drop(made);
            relearn(now, around(state));
            throw error;
          }
          schedule();
          runState = made;
        }
        return {
          change: (next) => {
            failed = void 0;
            emit({ kind: "change", time: clock.now(), run: runId, params: next });
            if (runState === void 0 || runState.dropped || !live()) return;
            const now = settleBefore();
            const saved = [...runState.segments];
            const rests = restsFrom(move, next);
            const step = guard(
              runState,
              stepOn(runState.time, (t, start) => move(t, start, next, own))
            );
            if (now < runState.startAt) {
              runState.segments = [
                {
                  kind: "move",
                  from: runState.startAt,
                  step,
                  restsFrom: rests,
                  learned: void 0
                }
              ];
              starts.push(runState.startAt, state);
            } else if (takenOver(state, runState, now)) return;
            else {
              runState.segments.push({
                kind: "move",
                from: now,
                step,
                restsFrom: rests,
                learned: void 0
              });
              starts.push(now, state);
            }
            try {
              relearn(now, around(state));
            } catch (error) {
              runState.segments = saved;
              relearn(now, around(state));
              throw error;
            }
            schedule();
          },
          stop: () => {
            failed = void 0;
            emit({ kind: "stop", time: clock.now(), run: runId });
            if (runState === void 0 || runState.dropped || !live()) return;
            const now = settleBefore();
            if (!halt(runState, now)) return;
            relearn(now, around(state));
            schedule();
          }
        };
      },
      stop: (stopOptions = {}) => {
        failed = void 0;
        const laneName = stopOptions.lane ?? MAIN;
        emit({ kind: "stopLane", time: clock.now(), element: id, lane: laneName });
        const lane = state.lanes.find((candidate) => candidate.name === laneName);
        if (!live() || lane === void 0) return;
        const now = settleBefore();
        let changed = false;
        for (const run of [...lane.runs]) if (halt(run, now)) changed = true;
        if (!changed) return;
        relearn(now, around(state));
        schedule();
      },
      cut: () => {
        emit({ kind: "cut", time: clock.now(), element: id });
        if (!live()) return;
        markCut(state);
        schedule();
      },
      runs: () => {
        if (!elements.has(state)) return [];
        const now = clock.now();
        return lanesInOrder(state).flatMap((lane) => lane.runs).filter((run) => !run.dropped).sort((a, b) => a.seq - b.seq).map((run) => ({
          lane: run.lane.name,
          move: run.move,
          at: run.startAt,
          state: runStatus(state, run, now)
        }));
      },
      remove: (...args) => {
        failed = void 0;
        const exit = isExit(args) ? args : void 0;
        const removeOptions = isExit(args) ? args[2] : args[0];
        const bound = exit && ((use2) => use2(exit[0], exit[1]));
        const step = exit && ((t, start) => exit[0](t, start, exit[1], own));
        const exitName = exit?.[0].name ?? "";
        const atOption = removeOptions !== void 0 && "at" in removeOptions ? removeOptions.at : void 0;
        const removeNow = removeOptions !== void 0 && "now" in removeOptions && removeOptions.now === true;
        if (removeNow && (bound !== void 0 || atOption !== void 0))
          throw new RangeError("gerak: remove with now takes no exit and no at");
        emit({
          kind: "remove",
          time: clock.now(),
          element: id,
          exit: bound,
          at: atOption,
          now: removeNow
        });
        if (removeNow) {
          if (!elements.has(state)) return;
          const now2 = settleBefore();
          if (state.removeAt !== void 0 && state.removeAt <= now2 && state.exit.runs.length === 0)
            return;
          for (const exitRun2 of [...state.exit.runs]) drop(exitRun2);
          state.removeAt = now2;
          relearn(now2, around(state));
          schedule();
          return;
        }
        if (!live() || state.removeAt !== void 0) return;
        const now = settleBefore();
        const at = Math.max(atOption ?? now, now);
        const exitRun = step === void 0 ? void 0 : begin(state.exit, ids++, step, at, void 0, exitName);
        state.removeAt = at;
        try {
          relearn(now, around(state));
        } catch (error) {
          if (exitRun !== void 0) drop(exitRun);
          state.removeAt = void 0;
          relearn(now, around(state));
          throw error;
        }
        schedule();
      }
    };
    ownHandles.add(handle);
    return handle;
  };
  const derive = (node, inputs, fn) => {
    if (inputs.length === 0)
      throw new RangeError("gerak: derive requires at least one input element");
    for (const input of inputs) {
      if (!ownHandles.has(input))
        throw new RangeError(`gerak: derive input ${input.id} is not an element of this engine`);
    }
    const now = clock.now();
    const initialPoses = inputs.map((input) => world.poseOf(input, now));
    const handle = element(node, fn(...initialPoses));
    handle.run(derived, { inputs: [...inputs], fn: onNewPoses(fn) });
    const state = byId.get(handle.id);
    if (state !== void 0) {
      for (const input of inputs) {
        const inputState = byId.get(input.id);
        if (inputState === void 0) continue;
        const dependents = derivedFrom.get(inputState) ?? /* @__PURE__ */ new Set();
        dependents.add(state);
        derivedFrom.set(inputState, dependents);
      }
    }
    return handle;
  };
  const value = (initial) => {
    const state = createValueState(ids++, initial);
    const handle = {
      get current() {
        return valueAt(state, clock.now());
      },
      get speed() {
        return speedAt(state, clock.now());
      },
      set: (n, setOptions) => {
        failed = void 0;
        const jump = setOptions?.jump === true;
        const now = clock.now();
        emit({ kind: "set", time: now, value: state.id, n, jump });
        let caught2;
        const onError = (error) => {
          caught2 ??= { error };
        };
        recover(now, settleBefore, onError);
        const previous = valueAt(state, now);
        setValue(state, now, n, now - 200, jump);
        read.clear();
        const using = users.get(state) ?? /* @__PURE__ */ new Set();
        if (jump) {
          for (const element2 of using) markCut(element2);
          for (const child of state.smoothed)
            for (const element2 of users.get(child) ?? []) markCut(element2);
        }
        recover(
          now,
          () => {
            for (const element2 of using) endValueRuns(element2, state, now, previous);
          },
          onError
        );
        const changed = /* @__PURE__ */ new Set([...using, ...readers]);
        for (const child of state.smoothed)
          for (const element2 of users.get(child) ?? []) changed.add(element2);
        recover(now, () => relearn(now, changed), onError);
        schedule();
        const entries = setCrossings.get(state);
        if (entries !== void 0) fireCrossings(entries, previous, n, onError);
        if (caught2 !== void 0) throw caught2.error;
      }
    };
    values.set(handle, state);
    emit({ kind: "value", time: clock.now(), value: state.id, initial });
    return handle;
  };
  const smooth = (source, smoothOptions = {}) => {
    const sourceState = stateOf(source);
    if (sourceState.kind !== "set")
      throw new TypeError("gerak: smooth source must be a value, not a smoothed value or a time");
    const stiffness = smoothOptions.stiffness ?? SPRING_STIFFNESS;
    const damping = smoothOptions.damping ?? SPRING_DAMPING;
    if (!Number.isFinite(stiffness) || !(stiffness > 0) || !Number.isFinite(damping) || !(damping > 0))
      throw new RangeError("gerak: smooth stiffness and damping must be finite and above 0");
    const now = clock.now();
    const state = createSmoothState(ids++, sourceState, now, { stiffness, damping });
    const handle = {
      get current() {
        return valueAt(state, clock.now());
      },
      get speed() {
        return speedAt(state, clock.now());
      }
    };
    values.set(handle, state);
    emit({
      kind: "smooth",
      time: now,
      value: state.id,
      source: sourceState.id,
      stiffness,
      damping
    });
    return handle;
  };
  const pausableTime = (pausableOptions = {}) => {
    const running = pausableOptions.running ?? true;
    const made = clock.now();
    const state = createPausableState(ids++, made, running);
    const turn = (on) => {
      failed = void 0;
      const now = clock.now();
      if (settling(state, now) === on) return;
      emit({ kind: on ? "resume" : "pause", time: now, value: state.id });
      let caught2;
      const onError = (error) => {
        caught2 ??= { error };
      };
      recover(now, settleBefore, onError);
      setRunning(state, now, on, now - 200);
      const changed = /* @__PURE__ */ new Set([...users.get(state) ?? [], ...readers]);
      recover(now, () => relearn(now, changed), onError);
      schedule();
      if (caught2 !== void 0) throw caught2.error;
    };
    const handle = {
      get current() {
        return valueAt(state, clock.now());
      },
      get speed() {
        return speedAt(state, clock.now());
      },
      get running() {
        return settling(state, clock.now());
      },
      pause: () => turn(false),
      resume: () => turn(true)
    };
    values.set(handle, state);
    emit({ kind: "pausableTime", time: made, value: state.id, running });
    return handle;
  };
  return {
    element,
    derive,
    value,
    smooth,
    draw,
    watch,
    cross,
    time: () => timeSignal,
    pausableTime,
    onCall: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
function drop(run) {
  run.dropped = true;
  const lane = run.lane;
  const at = lane.runs.indexOf(run);
  if (at >= 0) lane.runs.splice(at, 1);
  lane.events = lane.events.filter((event) => !startedBy(event, run));
}
function startedBy(event, run) {
  switch (event.kind) {
    case "release":
      return false;
    case "start":
      return event.seq === run.seq;
  }
}

// src/moves/math/numbers.ts
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
function mix(from, to, share) {
  return from + (to - from) * share;
}
function smoothstep(u) {
  return u * u * (3 - 2 * u);
}
function wrap(t, ms) {
  return (t % ms + ms) % ms;
}
function seeded(seed) {
  let state = Math.floor(seed) | 0;
  return () => {
    state = state + 1831565813 | 0;
    let mixed = Math.imul(state ^ state >>> 15, 1 | state);
    mixed = mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed) ^ mixed;
    return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
  };
}

// src/core/manual-clock.ts
function createManualClock(start = 0) {
  let now = start;
  let waiting = /* @__PURE__ */ new Set();
  const set = (time) => {
    if (!(time >= now)) throw new RangeError(`gerak: the clock cannot move from ${now} to ${time}`);
    now = time;
  };
  const to = (time) => {
    set(time);
    const ticks = waiting;
    waiting = /* @__PURE__ */ new Set();
    for (const tick of ticks) tick();
  };
  return {
    now: () => now,
    schedule: (tick) => {
      waiting.add(tick);
    },
    to,
    set,
    step: (ms) => to(now + ms),
    pending: () => waiting.size > 0
  };
}

// src/core/reader.ts
var READERS = "__gerakReaders";
var TIMELINES = "__gerakTimelines";
var VIRTUAL_TIME_FLAG = "__gerakVirtualTime";
var HIDDEN_OPACITY = 0.05;
function registerReader(reader, readNode) {
  const entry = readNode === void 0 ? { read: reader } : { read: reader, node: readNode };
  const existing = Reflect.get(globalThis, READERS);
  if (Array.isArray(existing)) existing.push(entry);
  else Reflect.set(globalThis, READERS, [entry]);
  return () => {
    const list = Reflect.get(globalThis, READERS);
    if (!Array.isArray(list)) return;
    const index = list.indexOf(entry);
    if (index !== -1) list.splice(index, 1);
  };
}
function registerTimeline(entry) {
  const existing = Reflect.get(globalThis, TIMELINES);
  if (Array.isArray(existing)) existing.push(entry);
  else Reflect.set(globalThis, TIMELINES, [entry]);
  return () => {
    const list = Reflect.get(globalThis, TIMELINES);
    if (!Array.isArray(list)) return;
    const index = list.indexOf(entry);
    if (index !== -1) list.splice(index, 1);
  };
}

// src/core/timeline.ts
function nodeLabel(node) {
  if (typeof node === "object" && node !== null) {
    const id = Reflect.get(node, "id");
    if (typeof id === "string" && id.length > 0) return id;
    const name = Reflect.get(node, "name");
    if (typeof name === "string" && name.length > 0) return name;
  }
  return "node";
}
function labelNodes(nodes) {
  const counts = /* @__PURE__ */ new Map();
  const labels = /* @__PURE__ */ new Map();
  for (const node of nodes) {
    const label = nodeLabel(node);
    const count = (counts.get(label) ?? 0) + 1;
    counts.set(label, count);
    labels.set(node, `${label}#${count}`);
  }
  return labels;
}
function createTimeline(options) {
  const { clock, writer, ms, build } = options;
  const loop2 = options.loop ?? false;
  if (!Number.isFinite(ms) || ms <= 0)
    throw new RangeError(`gerak: timeline ms must be finite and above 0, got ${ms}`);
  let sceneClock;
  let written = /* @__PURE__ */ new Set();
  let order = [];
  let seen = /* @__PURE__ */ new Set();
  let lastPoses = /* @__PURE__ */ new Map();
  let startCuts = /* @__PURE__ */ new Set();
  const kept = /* @__PURE__ */ new Set();
  let showDirty = false;
  let time = 0;
  let playing = false;
  let disposed = false;
  let scheduled = false;
  let anchorNow = 0;
  let anchorScene = 0;
  const listeners = /* @__PURE__ */ new Set();
  const notify = () => {
    for (const listener of [...listeners]) {
      if (listeners.has(listener)) listener(time);
    }
  };
  const show = (target) => {
    const rebuild = sceneClock === void 0 || target < sceneClock.now();
    const previous = rebuild ? written : void 0;
    if (rebuild) {
      written = /* @__PURE__ */ new Set();
      order = [];
      seen = /* @__PURE__ */ new Set();
      lastPoses = /* @__PURE__ */ new Map();
      startCuts = /* @__PURE__ */ new Set();
    }
    showDirty = false;
    try {
      if (rebuild) {
        const nextClock = createManualClock(0);
        sceneClock = nextClock;
        const buildWriter = {
          write: (node, pose) => {
            kept.delete(node);
            if (!seen.has(node)) {
              seen.add(node);
              order.push(node);
            }
            written.add(node);
            lastPoses.set(node, { ...pose });
            showDirty = true;
            writer.write(node, pose);
          },
          detach: (node) => {
            written.delete(node);
            lastPoses.delete(node);
            startCuts.delete(node);
            previous?.delete(node);
            kept.add(node);
            showDirty = true;
            writer.detach(node, { keep: true });
          },
          cut: (node) => {
            if (nextClock.now() === 0) startCuts.add(node);
            writer.cut?.(node);
          },
          flush: () => {
            showDirty = true;
          }
        };
        const engine = createEngine({ clock: nextClock, writer: buildWriter });
        build(engine);
      }
      sceneClock?.to(target);
    } finally {
      if (previous !== void 0) {
        for (const node of previous) {
          if (!written.has(node)) {
            kept.add(node);
            showDirty = true;
            writer.detach(node, { keep: true });
          }
        }
      }
      if (showDirty) {
        showDirty = false;
        writer.flush?.();
      }
      time = target;
    }
    notify();
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    clock.schedule(onTick);
  };
  const onTick = () => {
    scheduled = false;
    if (disposed || !playing) return;
    const raw = anchorScene + (clock.now() - anchorNow);
    if (!loop2 && raw >= ms) {
      playing = false;
      show(ms);
      return;
    }
    schedule();
    show(loop2 ? wrap(raw, ms) : raw);
  };
  const poses = () => {
    const labels = labelNodes(order);
    const out2 = {};
    for (const [node, pose] of lastPoses) {
      const key = labels.get(node);
      if (key !== void 0) out2[key] = { ...pose };
    }
    return out2;
  };
  const cuts = () => {
    const labels = labelNodes(order);
    const out2 = [];
    for (const node of lastPoses.keys()) {
      if (!startCuts.has(node)) continue;
      const key = labels.get(node);
      if (key !== void 0) out2.push(key);
    }
    return out2;
  };
  show(0);
  const unregister = registerTimeline({ ms, loop: loop2, poses, cuts });
  return {
    get ms() {
      return ms;
    },
    get time() {
      return time;
    },
    get playing() {
      return playing;
    },
    play: () => {
      if (disposed) throw new Error("gerak: timeline used after dispose");
      if (playing) return;
      if (!loop2 && time >= ms) show(0);
      playing = true;
      anchorNow = clock.now();
      anchorScene = time;
      schedule();
      notify();
    },
    pause: () => {
      if (disposed) return;
      playing = false;
      notify();
    },
    seek: (target) => {
      if (disposed) throw new Error("gerak: timeline used after dispose");
      if (!Number.isFinite(target))
        throw new RangeError(`gerak: timeline seek time must be finite, got ${target}`);
      const clamped = clamp(target, 0, ms);
      anchorNow = clock.now();
      anchorScene = clamped;
      show(clamped);
    },
    onTime: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      playing = false;
      const hadKept = kept.size > 0;
      for (const node of kept) writer.detach(node);
      kept.clear();
      if (hadKept) writer.flush?.();
      unregister();
      listeners.clear();
    }
  };
}

// src/core/collecting-writer.ts
function createCollectingWriter(clock) {
  const writes = [];
  const cuts = [];
  const detached = [];
  const flushes = [];
  return {
    writes,
    cuts,
    detached,
    flushes,
    write: (node, pose) => {
      writes.push({ time: clock.now(), node, pose: { ...pose } });
    },
    cut: (node) => {
      cuts.push({ time: clock.now(), node });
    },
    detach: (node, options) => {
      detached.push({ time: clock.now(), node, keep: options?.keep === true });
    },
    flush: () => {
      flushes.push(clock.now());
    },
    poseAt: (node, time) => {
      for (let i = writes.length - 1; i >= 0; i -= 1) {
        const written = writes[i];
        if (written !== void 0 && written.node === node && written.time <= time)
          return written.pose;
      }
      return void 0;
    }
  };
}

// src/moves/check.ts
function checkMs(name, ms) {
  if (!(ms > 0 && Number.isFinite(ms)))
    throw new RangeError(`${name}: ms must be a finite number above 0.`);
}
function checkFinite(name, numbers) {
  for (const [key, value] of Object.entries(numbers))
    if (!Number.isFinite(value)) throw new RangeError(`${name}: ${key} must be a finite number.`);
}

// src/moves/memo.ts
function memo(prepare) {
  const known = /* @__PURE__ */ new WeakMap();
  return (key) => {
    const found = known.get(key);
    if (found !== void 0) return found.value;
    const value = prepare(key);
    known.set(key, { value });
    return value;
  };
}

// src/moves/springs.ts
var SHIFTED = ["x", "y"];
function preparedOf(name, params, targets) {
  const options = {
    stiffness: params.stiffness ?? SPRING_STIFFNESS,
    damping: params.damping ?? SPRING_DAMPING
  };
  checkFinite(name, { ...targets, ...options });
  if (!(options.stiffness > 0) || !(options.damping > 0))
    throw new RangeError(`${name}: stiffness and damping must be above 0.`);
  return { options, landing: springLanding(1, 0, options) };
}
function settle(t, from, speed, to, spring2) {
  let end = 0;
  for (const [name, target] of Object.entries(to))
    if ((from[name] ?? identity(name)) !== target || (speed[name] ?? 0) !== 0) end = spring2.landing;
  if (t >= end + 1) return null;
  if (t >= end) return { ...to };
  const pose = {};
  for (const [name, target] of Object.entries(to)) {
    const offset = (from[name] ?? identity(name)) - target;
    pose[name] = target + spring(offset, speed[name] ?? 0, t / 1e3, spring2.options).offset;
  }
  return pose;
}
function kickRest(mode, name, began) {
  switch (mode) {
    case "add":
      return identity(name);
    case "replace":
      return began;
  }
}
var springToPrepared = memo(
  (params) => preparedOf("springTo", params, params.to)
);
var springTo = (t, start, params) => settle(t, start.pose, start.speed, params.to, springToPrepared(params));
var kicked = memo((params) => {
  const spring2 = preparedOf("kick", params, params.speed);
  const legs = memo((start) => {
    const speed = {};
    const from = {};
    const to = {};
    for (const [name, added] of Object.entries(params.speed)) {
      const began = start.pose[name] ?? identity(name);
      speed[name] = (start.speed[name] ?? 0) + added;
      from[name] = began;
      to[name] = params.rest?.[name] ?? kickRest(start.mode, name, began);
    }
    checkFinite("kick", to);
    return { speed, from, to };
  });
  return { spring: spring2, legs };
});
var kick = (t, start, params) => {
  const { spring: spring2, legs } = kicked(params);
  const { from, speed, to } = legs(start);
  return settle(t, from, speed, to, spring2);
};
var shiftPrepared = memo((params) => {
  const targets = {};
  for (const name of SHIFTED) {
    const by = params.by[name];
    if (by !== void 0) targets[name] = by;
  }
  return preparedOf("shift", params, targets);
});
var shift = (t, start, params) => {
  const from = {};
  const to = {};
  for (const name of SHIFTED) {
    const by = params.by[name];
    if (by === void 0) continue;
    from[name] = (start.pose[name] ?? 0) + by;
    to[name] = 0;
  }
  return settle(t, from, start.speed, to, shiftPrepared(params));
};

// src/moves/follow.ts
var caught = memo((params) => {
  const ms = params.ms ?? 200;
  const offset = params.offset ?? {};
  checkFinite("follow", { ms, ...offset });
  if (ms < 0) throw new RangeError("follow: ms must be 0 or more.");
  return { ms, offset };
});
var follow = (t, start, params, world) => {
  const { ms, offset } = caught(params);
  const lead = world.poseOf(params.target, start.at + t);
  const share = smoothstep(ms === 0 ? 1 : Math.min(1, t / ms));
  const pose = {};
  for (const name of params.props ?? ["x", "y"]) {
    const goal = (lead[name] ?? identity(name)) + (offset[name] ?? 0);
    const own = (start.pose[name] ?? identity(name)) + (start.speed[name] ?? 0) * t / 1e3;
    pose[name] = share === 1 ? goal : own + (goal - own) * share;
  }
  return pose;
};
restsAfter(follow, (params) => caught(params).ms);

// src/moves/math/ease.ts
var BACK = 1.70158;
var out = (curve) => (u) => 1 - curve(1 - u);
var inOut = (curve) => (u) => u < 0.5 ? curve(2 * u) / 2 : 1 - curve(2 - 2 * u) / 2;
var sineIn = (u) => 1 - Math.cos(u * Math.PI / 2);
var quadIn = (u) => u * u;
var cubicIn = (u) => u * u * u;
var quartIn = (u) => u ** 4;
var expoIn = (u) => u === 0 ? 0 : 2 ** (10 * u - 10);
var bounceOut = (u) => {
  const n = 7.5625;
  if (u < 1 / 2.75) return n * u * u;
  if (u < 2 / 2.75) return n * (u - 1.5 / 2.75) ** 2 + 0.75;
  if (u < 2.5 / 2.75) return n * (u - 2.25 / 2.75) ** 2 + 0.9375;
  return n * (u - 2.625 / 2.75) ** 2 + 0.984375;
};
function backEase(options) {
  const { amount, direction } = options;
  if (!(amount >= 0)) throw new RangeError("backEase: amount must be at least 0.");
  const curve = (u) => u * u * ((amount + 1) * u - amount);
  switch (direction) {
    case "in":
      return curve;
    case "out":
      return out(curve);
    case "inOut":
      return inOut(curve);
  }
}
var SETTLED = 1e-3;
function springEase(options) {
  const settle2 = springMemory(options, SETTLED) / 2;
  if (!Number.isFinite(settle2)) throw new RangeError("springEase: damping must be above 0.");
  const left = spring(-1, 0, settle2, options).offset;
  return (u) => u <= 0 ? 0 : u >= 1 ? 1 : 1 + spring(-1, 0, u * settle2, options).offset - u * left;
}
function cubicBezier(x1, y1, x2, y2) {
  if (![x1, x2].every((x) => x >= 0 && x <= 1))
    throw new RangeError("cubicBezier: x1 and x2 must be in [0, 1].");
  if (!Number.isFinite(y1) || !Number.isFinite(y2))
    throw new RangeError("cubicBezier: y1 and y2 must be finite.");
  const coefficients = (p1, p2) => {
    const c = 3 * p1;
    const b = 3 * (p2 - p1) - c;
    return { a: 1 - c - b, b, c };
  };
  const X = coefficients(x1, x2);
  const Y = coefficients(y1, y2);
  const sample = (k, t) => ((k.a * t + k.b) * t + k.c) * t;
  const slope = (t) => (3 * X.a * t + 2 * X.b) * t + X.c;
  const solve = (u) => {
    let t = u;
    for (let i = 0; i < 8; i++) {
      const error = sample(X, t) - u;
      const d = slope(t);
      if (Math.abs(d) < 1e-6) break;
      const next = t - error / d;
      if (!(next >= 0 && next <= 1)) break;
      if (Math.abs(next - t) < 1e-12) return next;
      t = next;
    }
    let lo = 0;
    let hi = 1;
    t = u;
    for (let i = 0; i < 60; i++) {
      const error = sample(X, t) - u;
      if (error < 0) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return t;
  };
  return (u) => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    return sample(Y, solve(u));
  };
}
var elasticOut = (u) => u === 0 || u === 1 ? u : 2 ** (-10 * u) * Math.sin((u * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
var ease = Object.freeze({
  linear: (u) => u,
  sineIn,
  sineOut: out(sineIn),
  sineInOut: inOut(sineIn),
  quadIn,
  quadOut: out(quadIn),
  quadInOut: inOut(quadIn),
  cubicIn,
  cubicOut: out(cubicIn),
  cubicInOut: inOut(cubicIn),
  quartIn,
  quartOut: out(quartIn),
  quartInOut: inOut(quartIn),
  expoIn,
  expoOut: out(expoIn),
  expoInOut: inOut(expoIn),
  backIn: backEase({ amount: BACK, direction: "in" }),
  backOut: backEase({ amount: BACK, direction: "out" }),
  backInOut: backEase({ amount: BACK, direction: "inOut" }),
  elasticOut,
  bounceOut,
  bounceIn: out(bounceOut)
});

// src/moves/timed.ts
function shareAt(t, ms) {
  return t >= ms + 1 ? null : clamp(t / ms, 0, 1);
}
var easeToChecked = memo((params) => {
  checkMs("easeTo", params.ms);
  checkFinite("easeTo", params.to);
  return params;
});
var easeTo = (t, start, params) => {
  easeToChecked(params);
  const u = shareAt(t, params.ms);
  if (u === null) return null;
  if (u === 1) return { ...params.to };
  const eased = (params.ease ?? ease.cubicInOut)(u);
  const pose = {};
  for (const [name, target] of Object.entries(params.to))
    pose[name] = mix(start.pose[name] ?? identity(name), target, eased);
  return pose;
};
var arcChecked = memo((params) => {
  checkMs("arc", params.ms);
  checkFinite("arc", { ...params.to, height: params.height });
  return params;
});
var arc = (t, start, params) => {
  arcChecked(params);
  const u = shareAt(t, params.ms);
  if (u === null) return null;
  if (u === 1) return { ...params.to, y: params.to.y ?? start.pose.y ?? 0 };
  const seconds = params.ms / 1e3;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
  const h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2;
  const pose = {};
  const names = /* @__PURE__ */ new Set([...Object.keys(params.to), "y"]);
  for (const name of names) {
    const from = start.pose[name] ?? identity(name);
    const target = params.to[name] ?? from;
    pose[name] = h00 * from + h10 * seconds * (start.speed[name] ?? 0) + h01 * target;
  }
  pose.y = (pose.y ?? 0) - params.height * 16 * u * u * (1 - u) * (1 - u);
  return pose;
};
var thrown = memo((params) => {
  checkMs("throwOut", params.ms);
  const gravity = params.gravity ?? 1200;
  const spin = params.spin ?? 0;
  checkFinite("throwOut", { vx: params.vx, vy: params.vy, gravity, spin });
  return { gravity, spin };
});
var throwOut = (t, start, params) => {
  const { gravity, spin } = thrown(params);
  const u = shareAt(t, params.ms);
  if (u === null) return null;
  const s = u * params.ms / 1e3;
  const pose = {
    x: (start.pose.x ?? 0) + ((start.speed.x ?? 0) + params.vx) * s,
    y: (start.pose.y ?? 0) + ((start.speed.y ?? 0) + params.vy) * s + 0.5 * gravity * s * s
  };
  if (params.spin !== void 0)
    pose.rotate = (start.pose.rotate ?? 0) + ((start.speed.rotate ?? 0) + spin) * s;
  if (params.fade ?? true) pose.opacity = (start.pose.opacity ?? 1) * (1 - u);
  return pose;
};

// src/moves/periodic.ts
function phaseShare(t, ms) {
  const u = clamp(t / (ms / 4), 0, 1);
  return smoothstep(u);
}
var phaseOf = memo((params) => {
  checkMs("oscillate", params.ms);
  const phase = params.phase ?? 0;
  checkFinite("oscillate", { ...params.by, phase });
  return phase;
});
var oscillate = (t, start, params) => {
  const phase = phaseOf(params);
  const share = params.fromRest === false || phase === 0 ? 1 : phaseShare(t, params.ms);
  const wrapped = wrap(t + phase * share * params.ms, params.ms);
  const factor = Math.sin(2 * Math.PI * wrapped / params.ms);
  const pose = {};
  for (const [name, amplitude] of Object.entries(params.by))
    pose[name] = (start.pose[name] ?? identity(name)) + amplitude * factor;
  return pose;
};
var BISECTIONS = 52;
function loop(move, options) {
  checkMs("loop", options.ms);
  const ends = /* @__PURE__ */ new WeakMap();
  const lastGiven = (start, params, world) => {
    const known = ends.get(start);
    if (known !== void 0 && known.params === params) return known.given;
    let given = 0;
    let ended2 = options.ms;
    if (move(given, start, params, world) === null)
      throw new RangeError("loop: move gives no pose at its start.");
    for (let i = 0; i < BISECTIONS; i += 1) {
      const middle = (given + ended2) / 2;
      if (move(middle, start, params, world) === null) ended2 = middle;
      else given = middle;
    }
    ends.set(start, { params, given });
    return given;
  };
  return (t, start, params, world) => {
    const pose = move(wrap(t, options.ms), start, params, world);
    if (pose !== null) return pose;
    const last = move(lastGiven(start, params, world), start, params, world);
    if (last === null) throw new RangeError("loop: move gives no pose at its start.");
    return last;
  };
}

// src/moves/scrub.ts
function scrub(move, options) {
  checkMs("scrub", options.ms);
  return (t, start, params, world) => {
    const pose = move(clamp(t, 0, options.ms), start, params, world);
    if (pose === null) throw new RangeError("scrub: move ended inside [0, ms].");
    return pose;
  };
}

// src/moves/stepped.ts
var STEPPED = /* @__PURE__ */ Symbol.for("gerak.stepped");
function gridIndex(time, fps) {
  return Math.floor(time * fps / 1e3 + 1e-6);
}
function stepped(move, options) {
  const { fps } = options;
  if (!Number.isFinite(fps) || fps <= 0)
    throw new RangeError("stepped: fps must be a finite number above 0.");
  const wrapped = (t, start, params, world) => {
    const snapped = gridIndex(start.at + t, fps) * 1e3 / fps - start.at;
    return move(Math.max(0, snapped), start, params, world);
  };
  Object.defineProperty(wrapped, STEPPED, { value: fps });
  return wrapped;
}

// src/moves/keyframes.ts
function checkStops(stops) {
  const last = stops[stops.length - 1];
  if (last === void 0) throw new RangeError("keyframes: stops must not be empty.");
  let prevAt = 0;
  for (const stop of stops) {
    if (!Number.isFinite(stop.at) || stop.at < 0)
      throw new RangeError("keyframes: stop.at must be a finite number at least 0.");
    if (stop.at < prevAt)
      throw new RangeError(`keyframes: stop at ${stop.at} comes before ${prevAt}.`);
    checkFinite("keyframes", stop.to);
    prevAt = stop.at;
  }
  return last.at;
}
function slopesOf(knots, end) {
  const n = knots.length;
  const d = [];
  for (let i = 0; i < n - 1; i++) {
    const a = knots[i];
    const b = knots[i + 1];
    if (a === void 0 || b === void 0) continue;
    d.push((b.value - a.value) / (b.at - a.at));
  }
  let endSlope;
  switch (end) {
    case "rest":
      endSlope = 0;
      break;
    case "moving":
      endSlope = d[n - 2] ?? 0;
      break;
  }
  const m = [0];
  for (let i = 1; i < n - 1; i++) {
    const d0 = d[i - 1];
    const d1 = d[i];
    const prev = knots[i - 1];
    const cur = knots[i];
    const next = knots[i + 1];
    if (d0 === void 0 || d1 === void 0 || prev === void 0 || cur === void 0 || next === void 0 || d0 * d1 <= 0) {
      m.push(0);
    } else {
      const h0 = cur.at - prev.at;
      const h1 = next.at - cur.at;
      const w1 = 2 * h1 + h0;
      const w2 = h1 + 2 * h0;
      m.push((w1 + w2) / (w1 / d0 + w2 / d1));
    }
  }
  m.push(endSlope);
  return m;
}
function sampleSmooth({ knots, slopes: m }, t) {
  const n = knots.length;
  const first = knots[0];
  const last = knots[n - 1];
  if (first === void 0 || last === void 0) return 0;
  if (n === 1 || t <= first.at) return first.value;
  if (t >= last.at) return last.value;
  let i = 0;
  while (i < n - 2) {
    const next = knots[i + 1];
    if (next === void 0 || t <= next.at) break;
    i++;
  }
  const a = knots[i];
  const b = knots[i + 1];
  const m0 = m[i];
  const m1 = m[i + 1];
  if (a === void 0 || b === void 0 || m0 === void 0 || m1 === void 0) return last.value;
  const h = b.at - a.at;
  const u = (t - a.at) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a.value + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b.value + (u3 - u2) * h * m1;
}
function smoothKnots(stops, startPose) {
  const byKey = /* @__PURE__ */ new Map();
  const atZero = /* @__PURE__ */ new Set();
  for (const stop of stops) {
    if (stop.ease !== void 0)
      throw new RangeError("keyframes: smooth cannot be combined with stop.ease.");
    for (const [name, target] of Object.entries(stop.to)) {
      let knots = byKey.get(name);
      if (knots === void 0) {
        knots = [{ at: 0, value: startPose[name] ?? identity(name) }];
        byKey.set(name, knots);
      }
      if (stop.at === 0) {
        if (atZero.has(name))
          throw new RangeError(`keyframes: duplicate stop at 0 for "${name}" with smooth.`);
        atZero.add(name);
        knots[0] = { at: 0, value: target };
      } else {
        const prev = knots[knots.length - 1];
        if (prev !== void 0 && prev.at === stop.at)
          throw new RangeError(
            `keyframes: duplicate stop at ${stop.at} for "${name}" with smooth.`
          );
        knots.push({ at: stop.at, value: target });
      }
    }
  }
  return byKey;
}
var prepared = memo((params) => {
  const { stops, smooth } = params;
  const lastAt = checkStops(stops);
  if (smooth === void 0) return { lastAt, splines: void 0 };
  const end = smooth === true ? "rest" : smooth.end;
  const splines = memo((start) => {
    const byKey = /* @__PURE__ */ new Map();
    for (const [name, knots] of smoothKnots(stops, start.pose))
      byKey.set(name, { knots, slopes: slopesOf(knots, end) });
    return byKey;
  });
  return { lastAt, splines };
});
var keyframes = (t, start, params) => {
  const { stops } = params;
  const { lastAt, splines } = prepared(params);
  if (splines !== void 0) {
    const byKey = splines(start);
    if (t >= lastAt + 1) return null;
    const pose2 = {};
    for (const [name, spline] of byKey) pose2[name] = sampleSmooth(spline, t);
    return pose2;
  }
  if (t >= lastAt + 1) return null;
  const pose = {};
  for (const stop of stops)
    for (const name of Object.keys(stop.to))
      if (!(name in pose)) pose[name] = start.pose[name] ?? identity(name);
  let prevAt = 0;
  for (const stop of stops) {
    const u = t >= stop.at ? 1 : t <= prevAt ? 0 : (t - prevAt) / (stop.at - prevAt);
    if (u === 1) {
      for (const [name, target] of Object.entries(stop.to)) pose[name] = target;
    } else if (u > 0) {
      const eased = (stop.ease ?? ease.linear)(u);
      for (const [name, target] of Object.entries(stop.to))
        pose[name] = mix(pose[name] ?? target, target, eased);
    }
    prevAt = stop.at;
  }
  return pose;
};

// src/moves/path/arc-length.ts
var SAMPLES = 32;
function arcLength(segments, pointAt) {
  const table = [{ length: 0, segment: 0, t: 0 }];
  let length = 0;
  for (let segment = 0; segment < segments; segment += 1) {
    let last = pointAt(segment, 0);
    for (let i = 1; i <= SAMPLES; i += 1) {
      const t = i / SAMPLES;
      const next = pointAt(segment, t);
      length += Math.sqrt((next.x - last.x) ** 2 + (next.y - last.y) ** 2);
      table.push({ length, segment, t });
      last = next;
    }
  }
  const total = length;
  const locate = (distance) => {
    const goal = Math.max(0, Math.min(total, distance));
    let low = 0;
    let high = table.length - 1;
    while (high - low > 1) {
      const mid = low + high >> 1;
      if ((table[mid]?.length ?? 0) <= goal) low = mid;
      else high = mid;
    }
    const from = table[low];
    const to = table[high];
    if (from === void 0 || to === void 0) return { segment: 0, t: 0 };
    const span = to.length - from.length;
    const fraction = span > 0 ? (goal - from.length) / span : 0;
    const fromT = from.segment === to.segment ? from.t : 0;
    return { segment: to.segment, t: fromT + (to.t - fromT) * fraction };
  };
  return { total, locate };
}

// src/moves/path/path-data.ts
var COMMAND_ARITY = {
  m: 2,
  l: 2,
  h: 1,
  v: 1,
  c: 6,
  s: 4,
  q: 4,
  t: 2,
  a: 7,
  z: 0
};
function line(x0, y0, x3, y3) {
  return [
    x0,
    y0,
    x0 + (x3 - x0) / 3,
    y0 + (y3 - y0) / 3,
    x0 + (x3 - x0) * 2 / 3,
    y0 + (y3 - y0) * 2 / 3,
    x3,
    y3
  ];
}
function raised(x0, y0, qx, qy, x2, y2) {
  return [
    x0,
    y0,
    x0 + (qx - x0) * 2 / 3,
    y0 + (qy - y0) * 2 / 3,
    x2 + (qx - x2) * 2 / 3,
    y2 + (qy - y2) * 2 / 3,
    x2,
    y2
  ];
}
function arcTuples(x0, y0, rxIn, ryIn, degrees, large, sweep, x1, y1) {
  if (x0 === x1 && y0 === y1) return [];
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0) return [line(x0, y0, x1, y1)];
  const phi = degrees * Math.PI / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x0 - x1) / 2;
  const dy = (y0 - y1) / 2;
  const px = cos * dx + sin * dy;
  const py = -sin * dx + cos * dy;
  const grown = (px / rx) ** 2 + (py / ry) ** 2;
  if (grown > 1) {
    rx *= Math.sqrt(grown);
    ry *= Math.sqrt(grown);
  }
  const numerator = (rx * ry) ** 2 - (rx * py) ** 2 - (ry * px) ** 2;
  const denominator = (rx * py) ** 2 + (ry * px) ** 2;
  const factor = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, numerator / denominator));
  const cxp = factor * rx * py / ry;
  const cyp = -factor * ry * px / rx;
  const cx = cos * cxp - sin * cyp + (x0 + x1) / 2;
  const cy = sin * cxp + cos * cyp + (y0 + y1) / 2;
  const angle = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const start = angle(1, 0, (px - cxp) / rx, (py - cyp) / ry);
  let sweepBy = angle((px - cxp) / rx, (py - cyp) / ry, (-px - cxp) / rx, (-py - cyp) / ry);
  if (!sweep && sweepBy > 0) sweepBy -= 2 * Math.PI;
  if (sweep && sweepBy < 0) sweepBy += 2 * Math.PI;
  const count = Math.max(1, Math.ceil(Math.abs(sweepBy) / (Math.PI / 2) - 1e-9));
  const step = sweepBy / count;
  const k = 4 / 3 * Math.tan(step / 4);
  const at = (theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return [
      cx + rx * c * cos - ry * s * sin,
      cy + rx * c * sin + ry * s * cos,
      -rx * s * cos - ry * c * sin,
      -rx * s * sin + ry * c * cos
    ];
  };
  const out2 = [];
  let [ax, ay, adx, ady] = at(start);
  for (let index = 0; index < count; index += 1) {
    const [bx, by, bdx, bdy] = at(start + step * (index + 1));
    const ex = index === count - 1 ? x1 : bx;
    const ey = index === count - 1 ? y1 : by;
    out2.push([
      index === 0 ? x0 : ax,
      index === 0 ? y0 : ay,
      ax + k * adx,
      ay + k * ady,
      bx - k * bdx,
      by - k * bdy,
      ex,
      ey
    ]);
    [ax, ay, adx, ady] = [bx, by, bdx, bdy];
  }
  return out2;
}
var Scanner = class {
  index = 0;
  text;
  constructor(text) {
    this.text = text;
  }
  skip() {
    while (this.index < this.text.length && /[\s,]/.test(this.text.charAt(this.index)))
      this.index += 1;
  }
  number() {
    this.skip();
    const match = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(this.text.slice(this.index));
    if (match === null) return void 0;
    this.index += match[0].length;
    return Number(match[0]);
  }
  flag() {
    this.skip();
    const char = this.text.charAt(this.index);
    if (char !== "0" && char !== "1") return void 0;
    this.index += 1;
    return char === "1";
  }
};
function fromTuple(c) {
  return { x0: c[0], y0: c[1], x1: c[2], y1: c[3], x2: c[4], y2: c[5], x3: c[6], y3: c[7] };
}
function pathFrom(data) {
  const scanner = new Scanner(data);
  const outlines = [];
  let cubics = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let control;
  let quadratic;
  let command = "";
  let started = false;
  const finish = (closed) => {
    if (cubics.length > 0 || closed) outlines.push(cubics);
    cubics = [];
  };
  const lineTo = (nx, ny) => {
    cubics.push(line(x, y, nx, ny));
    x = nx;
    y = ny;
  };
  const curveTo = (cubic) => {
    cubics.push(cubic);
    x = cubic[6];
    y = cubic[7];
  };
  const fail = (why) => {
    finish(false);
    return { outlines: outlines.map((outline) => outline.map(fromTuple)), error: why };
  };
  for (; ; ) {
    scanner.skip();
    if (scanner.index >= data.length) break;
    const char = data.charAt(scanner.index);
    if (/[a-zA-Z]/.test(char)) {
      if (COMMAND_ARITY[char.toLowerCase()] === void 0) return fail(`unknown command "${char}"`);
      command = char;
      scanner.index += 1;
    } else if (command === "" || command.toLowerCase() === "z") {
      return fail("numbers with no command to take them");
    }
    if (!started && command.toLowerCase() !== "m") return fail("data does not start with a move");
    const lower = command.toLowerCase();
    const relative = command !== command.toUpperCase();
    if (lower === "z") {
      if (cubics.length > 0 && (x !== startX || y !== startY))
        cubics.push(line(x, y, startX, startY));
      finish(true);
      x = startX;
      y = startY;
      control = void 0;
      quadratic = void 0;
      continue;
    }
    const values = [];
    const arity = COMMAND_ARITY[lower] ?? 0;
    for (let at = 0; at < arity; at += 1) {
      const isFlag = lower === "a" && (at === 3 || at === 4);
      if (isFlag) {
        const flag = scanner.flag();
        if (flag === void 0) return fail("bad arc flag");
        values.push(flag ? 1 : 0);
      } else {
        const value = scanner.number();
        if (value === void 0) return fail(`missing number for "${command}"`);
        values.push(value);
      }
    }
    const [v0 = 0, v1 = 0, v2 = 0, v3 = 0, v4 = 0, v5 = 0, v6 = 0] = values;
    const ox = relative ? x : 0;
    const oy = relative ? y : 0;
    let nextControl;
    let nextQuadratic;
    switch (lower) {
      case "m":
        finish(false);
        x = ox + v0;
        y = oy + v1;
        startX = x;
        startY = y;
        started = true;
        command = relative ? "l" : "L";
        break;
      case "l":
        lineTo(ox + v0, oy + v1);
        break;
      case "h":
        lineTo(ox + v0, y);
        break;
      case "v":
        lineTo(x, oy + v0);
        break;
      case "c":
        curveTo([x, y, ox + v0, oy + v1, ox + v2, oy + v3, ox + v4, oy + v5]);
        nextControl = [ox + v2, oy + v3];
        break;
      case "s": {
        const [cx, cy] = control === void 0 ? [x, y] : [2 * x - control[0], 2 * y - control[1]];
        curveTo([x, y, cx, cy, ox + v0, oy + v1, ox + v2, oy + v3]);
        nextControl = [ox + v0, oy + v1];
        break;
      }
      case "q": {
        const qx = ox + v0;
        const qy = oy + v1;
        curveTo(raised(x, y, qx, qy, ox + v2, oy + v3));
        nextQuadratic = [qx, qy];
        break;
      }
      case "t": {
        const [qx, qy] = quadratic === void 0 ? [x, y] : [2 * x - quadratic[0], 2 * y - quadratic[1]];
        curveTo(raised(x, y, qx, qy, ox + v0, oy + v1));
        nextQuadratic = [qx, qy];
        break;
      }
      case "a": {
        const nx = ox + v5;
        const ny = oy + v6;
        cubics.push(...arcTuples(x, y, v0, v1, v2, v3 === 1, v4 === 1, nx, ny));
        x = nx;
        y = ny;
        break;
      }
      default:
        return fail(`unknown command "${command}"`);
    }
    control = nextControl;
    quadratic = nextQuadratic;
  }
  finish(false);
  return { outlines: outlines.map((outline) => outline.map(fromTuple)) };
}

// src/moves/path.ts
var HEADING_STEPS = 64;
function headingOf(c, t) {
  const slope = slopeOf(c, t);
  const radians = slope.dx === 0 && slope.dy === 0 ? Math.atan2(c.y3 - c.y0, c.x3 - c.x0) : Math.atan2(slope.dy, slope.dx);
  return radians * 180 / Math.PI;
}
function nearestTurn(heading, near) {
  return heading + 360 * Math.round((near - heading) / 360);
}
function pointOf(c, t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const d = 3 * u * t * t;
  const e = t * t * t;
  return {
    x: a * c.x0 + b * c.x1 + d * c.x2 + e * c.x3,
    y: a * c.y0 + b * c.y1 + d * c.y2 + e * c.y3
  };
}
function slopeOf(c, t) {
  const u = 1 - t;
  const a = 3 * u * u;
  const b = 6 * u * t;
  const d = 3 * t * t;
  return {
    dx: a * (c.x1 - c.x0) + b * (c.x2 - c.x1) + d * (c.x3 - c.x2),
    dy: a * (c.y1 - c.y0) + b * (c.y2 - c.y1) + d * (c.y3 - c.y2)
  };
}
function path(data) {
  let segments;
  if (typeof data === "string") {
    const read = pathFrom(data);
    if (read.error !== void 0) throw new RangeError(`path: ${read.error}.`);
    if (read.outlines.length === 0) throw new RangeError("path: the path has no segments.");
    if (read.outlines.length > 1) throw new RangeError("path: expected a single subpath.");
    segments = read.outlines[0] ?? [];
  } else {
    segments = [...data];
  }
  if (segments.length === 0) throw new RangeError("path: the path has no segments.");
  for (const c of segments) {
    checkFinite("path", {
      x0: c.x0,
      y0: c.y0,
      x1: c.x1,
      y1: c.y1,
      x2: c.x2,
      y2: c.y2,
      x3: c.x3,
      y3: c.y3
    });
  }
  const arc2 = arcLength(segments.length, (index, t) => {
    const c = segments[index];
    if (c === void 0) throw new RangeError("path: the path has no segments.");
    return pointOf(c, t);
  });
  const turns = [];
  segments.forEach((cubic, segment) => {
    for (let i = 0; i <= HEADING_STEPS; i += 1) {
      const heading = headingOf(cubic, i / HEADING_STEPS);
      const before = turns[segment * (HEADING_STEPS + 1) + i - 1];
      turns.push(before === void 0 ? heading : nearestTurn(heading, before));
    }
  });
  const sample = (share) => {
    const { segment, t } = arc2.locate(clamp(share, 0, 1) * arc2.total);
    const cubic = segments[segment];
    if (cubic === void 0) throw new RangeError("path: the path has no segments.");
    const point = pointOf(cubic, t);
    const heading = headingOf(cubic, t);
    const before = turns[segment * (HEADING_STEPS + 1) + Math.floor(t * HEADING_STEPS)] ?? heading;
    return { x: point.x, y: point.y, heading: nearestTurn(heading, before) };
  };
  return { length: arc2.total, sample };
}
var firstOf = memo((travelled) => travelled.sample(0));
var along = (t, start, params) => {
  checkMs("along", params.ms);
  if (t >= params.ms + 1) return null;
  const u = (params.ease ?? ease.linear)(clamp(t / params.ms, 0, 1));
  checkFinite("along", { u });
  const first = firstOf(params.path);
  const here = params.path.sample(u);
  const pose = {
    x: (start.pose.x ?? 0) + (here.x - first.x),
    y: (start.pose.y ?? 0) + (here.y - first.y)
  };
  if (params.rotate) pose.rotate = (start.pose.rotate ?? 0) + (here.heading - first.heading);
  return pose;
};

// src/moves/stagger.ts
function stagger(i, count, options) {
  if (!Number.isInteger(count) || count < 1)
    throw new RangeError("stagger: count must be a whole number of at least 1.");
  if (!Number.isInteger(i) || i < 0 || i >= count)
    throw new RangeError(`stagger: i must be a whole number from 0 to ${count - 1}.`);
  const { each, from = "start" } = options;
  if (!Number.isFinite(each) || each < 0)
    throw new RangeError("stagger: each must be a finite number at least 0.");
  let distance;
  if (typeof from === "number") {
    if (!Number.isFinite(from)) throw new RangeError("stagger: from must be a finite number.");
    distance = Math.abs(i - from);
  } else {
    switch (from) {
      case "start":
        distance = i;
        break;
      case "end":
        distance = count - 1 - i;
        break;
      case "center": {
        const low = Math.floor((count - 1) / 2);
        const high = Math.ceil((count - 1) / 2);
        distance = i < low ? low - i : i > high ? i - high : 0;
        break;
      }
    }
  }
  return each * distance;
}

// src/moves/math/space3d.ts
var EPSILON = 1e-9;
var EULER_ORDER_3D = "ZXY";
function radiansOf(degrees) {
  return Number.isFinite(degrees) ? degrees % 360 * Math.PI / 180 : 0;
}
function matrixFromEuler3d(euler) {
  const z = radiansOf(euler.rotate);
  const x = radiansOf(euler.rotateX);
  const y = radiansOf(euler.rotateY);
  const cz = Math.cos(z);
  const sz = Math.sin(z);
  const cx = Math.cos(x);
  const sx = Math.sin(x);
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  return [
    cz * cy - sz * sx * sy,
    -sz * cx,
    cz * sy + sz * sx * cy,
    sz * cy + cz * sx * sy,
    cz * cx,
    sz * sy - cz * sx * cy,
    -cx * sy,
    sx,
    cx * cy
  ];
}
function focalAndAspect(who, lens, stage) {
  if (!(lens.fov > 0 && lens.fov < 180))
    throw new RangeError(`${who}: fov must be above 0 and below 180.`);
  if (!(stage.width > 0 && stage.height > 0))
    throw new RangeError(`${who}: the stage needs a size.`);
  const aspect = lens.aspect ?? stage.width / stage.height;
  if (!(aspect > 0) || !Number.isFinite(aspect))
    throw new RangeError(`${who}: aspect must be finite and above 0.`);
  return { focal: 1 / Math.tan(lens.fov * Math.PI / 360), aspect };
}
function viewSize3d(lens, stage, depth) {
  const { focal, aspect } = focalAndAspect("viewSize3d", lens, stage);
  if (!(depth > EPSILON) || !Number.isFinite(depth))
    throw new RangeError("viewSize3d: depth must be in front of the lens.");
  const height = 2 * depth / focal;
  const width = height * aspect;
  return { width, height, unitsPerPx: height / stage.height };
}
function project3d(point, lens, stage) {
  if (![point.x, point.y, point.z].every(Number.isFinite))
    throw new RangeError("project3d: the point must be finite.");
  const { focal, aspect } = focalAndAspect("project3d", lens, stage);
  const turn = matrixFromEuler3d({
    rotate: lens.rotate ?? 0,
    rotateX: lens.rotateX ?? 0,
    rotateY: lens.rotateY ?? 0
  });
  const dx = point.x - (lens.x ?? 0);
  const dy = point.y - (lens.y ?? 0);
  const dz = point.z - (lens.z ?? 0);
  const right = turn[0] * dx + turn[3] * dy + turn[6] * dz;
  const up = turn[1] * dx + turn[4] * dy + turn[7] * dz;
  const depth = -(turn[2] * dx + turn[5] * dy + turn[8] * dz);
  const across = depth > EPSILON ? right * focal / (aspect * depth) : 0;
  const down = depth > EPSILON ? up * focal / depth : 0;
  return {
    x: (across + 1) / 2 * stage.width + 0,
    y: (1 - down) / 2 * stage.height + 0,
    depth,
    visible: depth > EPSILON
  };
}
function unproject3d(point, lens, stage, depth) {
  const { focal, aspect } = focalAndAspect("unproject3d", lens, stage);
  if (!(depth > EPSILON) || !Number.isFinite(depth))
    throw new RangeError("unproject3d: depth must be in front of the lens.");
  const turn = matrixFromEuler3d({
    rotate: lens.rotate ?? 0,
    rotateX: lens.rotateX ?? 0,
    rotateY: lens.rotateY ?? 0
  });
  const across = point.x / stage.width * 2 - 1;
  const down = 1 - point.y / stage.height * 2;
  const right = across * aspect * depth / focal;
  const up = down * depth / focal;
  const back = -depth;
  return {
    x: (lens.x ?? 0) + turn[0] * right + turn[1] * up + turn[2] * back,
    y: (lens.y ?? 0) + turn[3] * right + turn[4] * up + turn[5] * back,
    z: (lens.z ?? 0) + turn[6] * right + turn[7] * up + turn[8] * back
  };
}

// src/dom/drawing.ts
var UNSEEN_OPACITY = 1e-3;
var NEAR_MARGIN = "50%";
function isDomNode(node) {
  return typeof Element !== "undefined" && node instanceof Element && "style" in node;
}
function hide(node, hidden) {
  if (hidden) node.style.visibility = "hidden";
  else node.style.removeProperty("visibility");
}
function createDrawings() {
  const drawings = /* @__PURE__ */ new Map();
  let observer;
  const observe = (node) => {
    if (observer === void 0) {
      const options = { root: document, rootMargin: NEAR_MARGIN, scrollMargin: NEAR_MARGIN };
      observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting, boundingClientRect: box } of entries) {
          if (!isDomNode(target) || drawings.get(target) !== "near") continue;
          hide(target, !isIntersecting && box.width > 0 && box.height > 0);
        }
      }, options);
    }
    observer.observe(node);
  };
  return {
    set: (node, drawing) => {
      const before = drawings.get(node) ?? "auto";
      if (before === drawing) return;
      if (before === "near") observer?.unobserve(node);
      if (drawing === "auto") drawings.delete(node);
      else drawings.set(node, drawing);
      hide(node, drawing === "none");
      if (drawing === "near") observe(node);
    },
    opacity: (node, opacity) => drawings.get(node) === "ahead" ? Math.max(opacity, UNSEEN_OPACITY) : opacity,
    dispose: () => {
      observer?.disconnect();
      for (const node of drawings.keys()) hide(node, false);
      drawings.clear();
    }
  };
}

// src/dom/clock.ts
var FOLLOWS_WITHIN = 100;
function createFrameClock() {
  let last = -Infinity;
  let drawnAt = -Infinity;
  let waiting = 0;
  let ticking = false;
  return {
    now: () => {
      const real = performance.now();
      if (Reflect.get(globalThis, VIRTUAL_TIME_FLAG) === true) return real;
      if (ticking || waiting > 0 && real - drawnAt < FOLLOWS_WITHIN) return last;
      last = Math.max(last, real);
      return last;
    },
    schedule: (tick) => {
      waiting += 1;
      requestAnimationFrame((time) => {
        waiting -= 1;
        last = Math.max(last, time);
        drawnAt = performance.now();
        ticking = true;
        try {
          tick();
        } finally {
          ticking = false;
        }
      });
    }
  };
}

// src/dom/canvas.ts
function particleName(node) {
  const name = Reflect.get(node, "name");
  return typeof name === "string" ? name : "";
}
function turnedSize(width, height, degrees) {
  const turn = degrees * Math.PI / 180;
  const cos = Math.abs(Math.cos(turn));
  const sin = Math.abs(Math.sin(turn));
  return { width: width * cos + height * sin, height: width * sin + height * cos };
}
function finiteOr(value, fallback2) {
  return value !== void 0 && Number.isFinite(value) ? value : fallback2;
}
function createCanvasWriter(options) {
  const { canvas, draw } = options;
  const context = canvas.getContext("2d");
  if (context === null) throw new TypeError("canvas has no 2D context");
  const entries = /* @__PURE__ */ new Map();
  const kept = /* @__PURE__ */ new Map();
  let cuts = /* @__PURE__ */ new WeakMap();
  let nextOrder = 0;
  let dirty = false;
  let disposed = false;
  let cssWidth;
  const readEntry = (entry, rect, shown) => {
    const { pose } = entry;
    const k = canvas.clientWidth === 0 ? 1 : rect.width / canvas.clientWidth;
    const scale = finiteOr(pose.scale, 1);
    const own = options.size?.(entry.node) ?? { width: 0, height: 0 };
    const drawn = turnedSize(
      Math.abs(own.width * scale * finiteOr(pose.scaleX, 1)) * k,
      Math.abs(own.height * scale * finiteOr(pose.scaleY, 1)) * k,
      finiteOr(pose.rotate, 0)
    );
    const opacity = clamp(finiteOr(pose.opacity, 1), 0, 1);
    return {
      x: rect.left + finiteOr(pose.x, 0) * k,
      y: rect.top + finiteOr(pose.y, 0) * k,
      width: drawn.width,
      height: drawn.height,
      opacity,
      hidden: !shown || opacity < HIDDEN_OPACITY,
      pose: { ...pose },
      surface: canvas,
      cuts: cuts.get(entry.node) ?? 0
    };
  };
  const canvasShown = (rect) => rect.width > 0 && rect.height > 0 && canvas.checkVisibility({ visibilityProperty: true });
  const unregister = registerReader(
    (names) => {
      const wanted = new Set(names);
      const out2 = {};
      const rect = canvas.getBoundingClientRect();
      const shown = canvasShown(rect);
      for (const entry of entries.values()) {
        const name = particleName(entry.node);
        if (name === "" || !wanted.has(name)) continue;
        out2[`${name}#${entry.order}`] = readEntry(entry, rect, shown);
      }
      return out2;
    },
    (node) => {
      for (const entry of entries.values()) {
        if (entry.node !== node) continue;
        const rect = canvas.getBoundingClientRect();
        return readEntry(entry, rect, canvasShown(rect));
      }
      return void 0;
    }
  );
  const render = () => {
    dirty = false;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    cssWidth ??= canvas.clientWidth;
    const ratio = cssWidth === 0 ? 1 : canvas.width / cssWidth;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const ordered = [...entries.values()].sort(
      (a, b) => finiteOr(a.pose.z, 0) - finiteOr(b.pose.z, 0) || a.order - b.order
    );
    for (const { node, pose } of ordered) {
      const opacity = clamp(finiteOr(pose.opacity, 1), 0, 1);
      if (opacity === 0) continue;
      const x = finiteOr(pose.x, 0);
      const y = finiteOr(pose.y, 0);
      const rotate = finiteOr(pose.rotate, 0);
      const scale = finiteOr(pose.scale, 1);
      const scaleX = scale * finiteOr(pose.scaleX, 1);
      const scaleY = scale * finiteOr(pose.scaleY, 1);
      context.save();
      try {
        context.beginPath();
        if (x !== 0 || y !== 0) context.translate(x, y);
        if (rotate !== 0) context.rotate(rotate * Math.PI / 180);
        if (scaleX !== 1 || scaleY !== 1) context.scale(scaleX, scaleY);
        context.globalAlpha = opacity;
        draw(context, node, pose);
      } finally {
        context.restore();
      }
    }
  };
  const observer = new ResizeObserver(() => {
    if (cssWidth === void 0 || cssWidth === canvas.clientWidth) return;
    cssWidth = void 0;
    render();
  });
  observer.observe(canvas);
  return {
    write: (node, pose) => {
      if (disposed) throw new Error("gerak: write after dispose");
      const existing = entries.get(node);
      if (existing !== void 0) {
        existing.pose = { ...pose };
      } else {
        const savedOrder = kept.get(node);
        if (savedOrder !== void 0) {
          kept.delete(node);
          entries.set(node, { node, pose: { ...pose }, order: savedOrder });
        } else {
          entries.set(node, { node, pose: { ...pose }, order: nextOrder });
          nextOrder += 1;
        }
      }
      dirty = true;
    },
    cut: (node) => {
      if (disposed) return;
      cuts.set(node, (cuts.get(node) ?? 0) + 1);
    },
    detach: (node, detachOptions) => {
      if (disposed) return;
      if (detachOptions?.keep) {
        const existing = entries.get(node);
        if (existing !== void 0) {
          entries.delete(node);
          kept.set(node, existing.order);
          dirty = true;
        }
        return;
      }
      kept.delete(node);
      if (entries.delete(node)) dirty = true;
    },
    flush: () => {
      if (disposed || !dirty) return;
      render();
    },
    redraw: () => {
      if (disposed) return;
      cssWidth = void 0;
      render();
    },
    dispose: () => {
      if (disposed) return;
      entries.clear();
      kept.clear();
      unregister();
      observer.disconnect();
      cuts = /* @__PURE__ */ new WeakMap();
      disposed = true;
    }
  };
}

// src/dom/layout.ts
var THRESHOLD = 0.01;
var DEFAULT_LANE = "layout";
function withoutInlineTransforms(nodes, read) {
  const saved = [];
  const seen = /* @__PURE__ */ new Set();
  for (const node of nodes) {
    if (seen.has(node)) continue;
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
  } finally {
    for (const entry of saved) {
      entry.node.style.setProperty("transform", entry.value, entry.priority);
    }
  }
}
function place(node, origin, options) {
  const drawn = options?.drawn === true;
  if (origin === void 0) {
    return withoutInlineTransforms(drawn ? [] : [node], () => {
      const rect = node.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2 + window.scrollX,
        y: rect.top + rect.height / 2 + window.scrollY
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
      y: rect.top + rect.height / 2 - (originRect.top + topInset)
    };
  });
}
function relayout(engine, elements, change, options) {
  const list = [...elements];
  const before = /* @__PURE__ */ new Map();
  for (const element of list) {
    if (element.node.isConnected) before.set(element, place(element.node));
  }
  change();
  const rawMoves = /* @__PURE__ */ new Map();
  const moved = [];
  for (const [element, start] of before) {
    if (!element.node.isConnected) continue;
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
      if (found !== void 0) {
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
        ...options?.stiffness !== void 0 ? { stiffness: options.stiffness } : {},
        ...options?.damping !== void 0 ? { damping: options.damping } : {}
      };
      element.run(shift, params, { lane });
    }
  }
  engine.draw();
}

// src/dom/hidden.ts
function pauseWhenHidden(time, element) {
  let onScreen = true;
  let paused = false;
  const update = (hidden) => {
    if (hidden && time.running) {
      time.pause();
      paused = true;
    } else if (!hidden && paused) {
      paused = false;
      time.resume();
    }
  };
  const look = () => update(!onScreen || document.hidden);
  const observer = new IntersectionObserver((entries) => {
    onScreen = entries.at(-1)?.isIntersecting ?? onScreen;
    look();
  });
  observer.observe(element);
  document.addEventListener("visibilitychange", look);
  look();
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", look);
    update(false);
  };
}

// src/dom/ready.ts
function ready(promise) {
  if (window.__gerakReady === void 0) {
    window.__gerakReady = [];
  }
  window.__gerakReady.push(promise);
}

// src/dom/scroll.ts
function axisOf(axis) {
  switch (axis) {
    case "y":
      return {
        scrollOffset: (target) => target.scrollTop,
        scrollSize: (target) => target.scrollHeight,
        clientSize: (target) => target.clientHeight,
        rectStart: (rect) => rect.top,
        rectEnd: (rect) => rect.bottom,
        rectSize: (rect) => rect.height,
        windowSize: () => window.innerHeight
      };
    case "x":
      return {
        scrollOffset: (target) => target.scrollLeft,
        scrollSize: (target) => target.scrollWidth,
        clientSize: (target) => target.clientWidth,
        rectStart: (rect) => rect.left,
        rectEnd: (rect) => rect.right,
        rectSize: (rect) => rect.width,
        windowSize: () => window.innerWidth
      };
  }
}
function readScroll(options) {
  const container = options?.container;
  const section = options?.section;
  const axis = axisOf(options?.axis ?? "y");
  if (section === void 0) {
    const target = container ?? document.scrollingElement ?? document.documentElement;
    const range = axis.scrollSize(target) - axis.clientSize(target);
    return range <= 0 ? 0 : clamp(axis.scrollOffset(target) / range, 0, 1);
  }
  const viewRect = container?.getBoundingClientRect();
  const viewStart = viewRect !== void 0 ? axis.rectStart(viewRect) : 0;
  const viewSize = viewRect !== void 0 ? axis.rectSize(viewRect) : axis.windowSize();
  const viewEnd = viewRect !== void 0 ? axis.rectEnd(viewRect) : viewSize;
  const rect = section.getBoundingClientRect();
  const rectStart = axis.rectStart(rect);
  const rectSize = axis.rectSize(rect);
  const span = options?.span ?? "pass";
  switch (span) {
    case "pass": {
      const denom = rectSize + viewSize;
      return denom <= 0 ? 0 : clamp((viewEnd - rectStart) / denom, 0, 1);
    }
    case "pin": {
      const denom = rectSize - viewSize;
      return denom <= 0 ? rectStart <= viewStart ? 1 : 0 : clamp((viewStart - rectStart) / denom, 0, 1);
    }
    default: {
      const never = span;
      return never;
    }
  }
}
function scrollValue(engine, options) {
  let current = readScroll(options);
  const value = engine.value(current);
  const stops = /* @__PURE__ */ new Set();
  const listeners = /* @__PURE__ */ new Set();
  let stopped = false;
  const update = () => {
    if (stopped) return;
    const next = readScroll(options);
    if (next === current) return;
    current = next;
    let caught2;
    try {
      value.set(next);
    } catch (error) {
      caught2 = { error };
    }
    for (const entry of [...listeners]) {
      if (!listeners.has(entry)) continue;
      try {
        entry.fn(next);
      } catch (error) {
        listeners.delete(entry);
        caught2 ??= { error };
      }
    }
    if (caught2 !== void 0) throw caught2.error;
  };
  const scrollTarget = options?.container ?? window;
  scrollTarget.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  let observer;
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(update);
    const observed = /* @__PURE__ */ new Set();
    if (document.documentElement !== null) observed.add(document.documentElement);
    if (options?.container !== void 0) observed.add(options.container);
    if (options?.section !== void 0) observed.add(options.section);
    for (const target of observed) observer.observe(target);
  }
  return {
    value,
    cross: (at, listener) => {
      if (stopped) return () => {
      };
      const off = engine.cross(value, at, listener);
      const stop = () => {
        stops.delete(stop);
        off();
      };
      stops.add(stop);
      return stop;
    },
    onChange: (listener) => {
      if (stopped) return () => {
      };
      listener(current);
      const entry = { fn: listener };
      listeners.add(entry);
      return () => {
        listeners.delete(entry);
      };
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      listeners.clear();
      scrollTarget.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
      for (const off of [...stops]) off();
      stops.clear();
    }
  };
}
function reducedMotion() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// src/dom/scrubber.ts
function scrubber(timeline, options) {
  const parent = options?.parent ?? document.body;
  const bar = document.createElement("div");
  bar.style.position = "fixed";
  bar.style.left = "0";
  bar.style.right = "0";
  bar.style.bottom = "0";
  bar.style.zIndex = "2147483647";
  bar.style.display = "flex";
  bar.style.alignItems = "center";
  bar.style.gap = "8px";
  bar.style.padding = "8px 12px";
  bar.style.background = "rgba(18, 18, 18, 0.9)";
  bar.style.color = "#fff";
  bar.style.font = "12px/1 monospace";
  const button = document.createElement("button");
  button.type = "button";
  const range = document.createElement("input");
  range.type = "range";
  range.min = "0";
  range.max = String(timeline.ms);
  range.step = "1";
  range.style.flex = "1";
  range.setAttribute("aria-label", "Scene time in ms");
  const readout = document.createElement("span");
  const sync = (time) => {
    const rounded = Math.round(time);
    range.value = String(rounded);
    readout.textContent = `${rounded} ms`;
    button.textContent = timeline.playing ? "Pause" : "Play";
  };
  const onButtonClick = () => {
    if (timeline.playing) timeline.pause();
    else timeline.play();
  };
  const onRangeInput = () => {
    const target = Number(range.value);
    timeline.pause();
    timeline.seek(target);
  };
  button.addEventListener("click", onButtonClick);
  range.addEventListener("input", onRangeInput);
  bar.append(button, range, readout);
  parent.append(bar);
  sync(timeline.time);
  const off = timeline.onTime(sync);
  return () => {
    off();
    button.removeEventListener("click", onButtonClick);
    range.removeEventListener("input", onRangeInput);
    bar.remove();
  };
}

// src/dom/text.ts
var splits = /* @__PURE__ */ new WeakMap();
function visuallyHiddenSpan(doc, text) {
  const span = doc.createElement("span");
  span.textContent = text;
  Object.assign(span.style, {
    position: "absolute",
    width: "1px",
    height: "1px",
    padding: "0",
    margin: "-1px",
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
    border: "0"
  });
  return span;
}
function hiddenSpan(doc) {
  const span = doc.createElement("span");
  span.setAttribute("aria-hidden", "true");
  return span;
}
function spaceSpan(doc) {
  const span = hiddenSpan(doc);
  span.style.whiteSpace = "pre-wrap";
  span.textContent = " ";
  return span;
}
function textOf(node) {
  const last = splits.get(node);
  const children = [...node.childNodes];
  if (last !== void 0 && children.length === last.children.length && children.every((child, i) => child === last.children[i]))
    return last.text;
  return node.textContent ?? "";
}
function splitText(node, options) {
  const raw = textOf(node);
  const text = raw.replace(/\s+/g, " ").trim();
  const doc = node.ownerDocument;
  const children = [];
  const result = [];
  if (text !== "") {
    children.push(visuallyHiddenSpan(doc, text));
    const words = text.split(" ");
    const by = options?.by ?? "letters";
    const segmenter = new Intl.Segmenter(void 0, { granularity: "grapheme" });
    words.forEach((word, i) => {
      if (i > 0) children.push(spaceSpan(doc));
      const wordSpan = hiddenSpan(doc);
      wordSpan.style.display = "inline-block";
      switch (by) {
        case "words":
          wordSpan.textContent = word;
          result.push(wordSpan);
          break;
        case "letters":
          wordSpan.style.whiteSpace = "nowrap";
          for (const { segment } of segmenter.segment(word)) {
            const letterSpan = doc.createElement("span");
            letterSpan.style.display = "inline-block";
            letterSpan.textContent = segment;
            wordSpan.append(letterSpan);
            result.push(letterSpan);
          }
          break;
      }
      children.push(wordSpan);
    });
  }
  node.replaceChildren(...children);
  splits.set(node, { text: raw, children });
  return result;
}

// src/dom/index.ts
var TRANSFORM = [
  "x",
  "y",
  "depth",
  "perspective",
  "rotate",
  "rotateX",
  "rotateY",
  "scale",
  "scaleX",
  "scaleY"
];
var TURN_AXES = [...EULER_ORDER_3D].flatMap(
  (letter) => letter === "X" || letter === "Y" || letter === "Z" ? [letter] : []
);
function turnKey(axis) {
  switch (axis) {
    case "X":
      return "rotateX";
    case "Y":
      return "rotateY";
    case "Z":
      return "rotate";
  }
}
function isTransform(name) {
  return TRANSFORM.some((candidate) => candidate === name);
}
function cssTransform(pose) {
  const parts = [];
  if (pose.perspective !== void 0 && Number.isFinite(pose.perspective) && pose.perspective > 0) {
    parts.push(`perspective(${pose.perspective}px)`);
  }
  if (pose.depth !== void 0) {
    parts.push(`translate3d(${pose.x ?? 0}px, ${pose.y ?? 0}px, ${pose.depth}px)`);
  } else if (pose.x !== void 0 || pose.y !== void 0) {
    parts.push(`translate(${pose.x ?? 0}px, ${pose.y ?? 0}px)`);
  }
  for (const axis of TURN_AXES) {
    const key = turnKey(axis);
    const value = pose[key];
    if (value !== void 0) parts.push(`${key}(${value}deg)`);
  }
  for (const name of ["scale", "scaleX", "scaleY"]) {
    const value = pose[name];
    if (value !== void 0) parts.push(`${name}(${value})`);
  }
  return parts.join(" ");
}
function cssEntry(name, value) {
  switch (name) {
    case "opacity":
      return ["opacity", String(value)];
    case "z":
      return ["z-index", String(Math.round(value) || 0)];
    default:
      return [`--${name}`, String(value)];
  }
}
function poseShows(pose) {
  return pose.opacity === void 0 || pose.opacity > 0;
}
function matrixDiffers(drawn, written) {
  try {
    const a = new DOMMatrix(drawn === "none" ? "" : drawn).toFloat64Array();
    const b = new DOMMatrix(written).toFloat64Array();
    return a.some((value, i) => Math.abs(value - (b[i] ?? 0)) > 0.01);
  } catch {
    return false;
  }
}
function animationName(animation) {
  if (typeof CSSTransition !== "undefined" && animation instanceof CSSTransition)
    return `the CSS transition on ${animation.transitionProperty}`;
  if (typeof CSSAnimation !== "undefined" && animation instanceof CSSAnimation)
    return `the CSS animation "${animation.animationName}"`;
  return animation.id === "" ? "a script's animation" : `the script animation "${animation.id}"`;
}
function setBy(node, property) {
  const names = node.getAnimations().flatMap((animation) => {
    const effect = animation.effect;
    if (!(effect instanceof KeyframeEffect) || effect.getComputedTiming().progress === null)
      return [];
    return effect.getKeyframes().some((frame) => property in frame) ? [animationName(animation)] : [];
  });
  return names.length === 0 ? "" : `, set by ${names.join(" and ")}`;
}
function readDom(node, record, cutCount) {
  const box = node.getBoundingClientRect();
  let shown = box.width > 0 && box.height > 0;
  let opacity = 1;
  let undisplayed = false;
  for (let at = node; at !== null; at = at.parentElement) {
    const style2 = getComputedStyle(at);
    const own = Number(style2.opacity);
    if (Number.isFinite(own)) opacity *= own;
    if (style2.display === "none") undisplayed = true;
    if (style2.display === "none" || style2.visibility === "hidden") shown = false;
  }
  if (opacity < HIDDEN_OPACITY) shown = false;
  const style = getComputedStyle(node);
  const reasons = [];
  const wrote = record.styled.opacity;
  if (wrote !== void 0 && Math.abs(Number(style.opacity) - wrote) > 0.02)
    reasons.push(`its opacity is ${style.opacity}, written ${wrote}${setBy(node, "opacity")}`);
  if (record.transform !== "" && matrixDiffers(style.transform, record.transform))
    reasons.push(
      `its transform is ${style.transform}, written ${record.transform}${setBy(node, "transform")}`
    );
  if (undisplayed && poseShows(record.pose)) reasons.push("display is none on it or an ancestor");
  const entry = {
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
    width: box.width,
    height: box.height,
    opacity,
    hidden: !shown,
    pose: { ...record.pose },
    surface: node,
    cuts: cutCount
  };
  return reasons.length === 0 ? entry : { ...entry, differs: reasons.join("; ") };
}
function createDomWriter(options) {
  const custom = options?.custom;
  let written = /* @__PURE__ */ new WeakMap();
  let writtenCustom = /* @__PURE__ */ new WeakMap();
  let records = /* @__PURE__ */ new WeakMap();
  let cuts = /* @__PURE__ */ new WeakMap();
  const refs = /* @__PURE__ */ new Set();
  const places = /* @__PURE__ */ new Map();
  const drawings = createDrawings();
  let count = 0;
  let disposed = false;
  const unregister = registerReader(
    (names) => {
      const wanted = new Set(names);
      const out2 = {};
      for (const ref of refs) {
        const node = ref.deref();
        const record = node === void 0 ? void 0 : records.get(node);
        if (node === void 0 || record === void 0 || !node.isConnected) {
          refs.delete(ref);
          continue;
        }
        if (node.id === "" || !wanted.has(node.id)) continue;
        out2[`${node.id}#${record.n}`] = readDom(node, record, cuts.get(node) ?? 0);
      }
      return out2;
    },
    (node) => {
      if (!(node instanceof Element)) return void 0;
      const record = records.get(node);
      return record === void 0 || !node.isConnected ? void 0 : readDom(node, record, cuts.get(node) ?? 0);
    }
  );
  return {
    write: (node, given) => {
      if (disposed) throw new Error("gerak: write after dispose");
      const placeholder = places.get(node);
      if (placeholder !== void 0) {
        places.delete(node);
        if (placeholder.parentNode !== null) placeholder.replaceWith(node);
      }
      const pose = {};
      const stylePose = {};
      const nowCustom = /* @__PURE__ */ new Set();
      for (const [name, value] of Object.entries(given)) {
        if (!Number.isFinite(value)) continue;
        pose[name] = value;
        if (custom !== void 0 && Object.hasOwn(custom, name)) nowCustom.add(name);
        else stylePose[name] = value;
      }
      const now = /* @__PURE__ */ new Set();
      const transform = cssTransform(stylePose);
      if (transform !== "") {
        node.style.transform = transform;
        now.add("transform");
      }
      for (const [name, value] of Object.entries(stylePose)) {
        if (isTransform(name)) continue;
        const shown = name === "opacity" ? drawings.opacity(node, value) : value;
        const [property, cssValue] = cssEntry(name, shown);
        node.style.setProperty(property, cssValue);
        now.add(property);
      }
      for (const property of written.get(node) ?? [])
        if (!now.has(property)) node.style.removeProperty(property);
      written.set(node, now);
      const record = records.get(node);
      if (record === void 0) {
        records.set(node, { n: count, pose, styled: stylePose, transform });
        refs.add(new WeakRef(node));
        count += 1;
      } else {
        record.pose = pose;
        record.styled = stylePose;
        record.transform = transform;
      }
      if (custom !== void 0) {
        for (const name of nowCustom) custom[name]?.(node, pose[name], pose);
        for (const name of writtenCustom.get(node) ?? [])
          if (!nowCustom.has(name)) custom[name]?.(node, void 0, pose);
        writtenCustom.set(node, nowCustom);
      }
    },
    cut: (node) => {
      if (disposed) return;
      cuts.set(node, (cuts.get(node) ?? 0) + 1);
    },
    detach: (node, detachOptions) => {
      if (disposed) return;
      if (detachOptions?.keep) {
        if (places.has(node)) return;
        if (node.parentNode !== null) {
          const placeholder2 = document.createComment("");
          node.replaceWith(placeholder2);
          places.set(node, placeholder2);
        }
        return;
      }
      const placeholder = places.get(node);
      if (placeholder !== void 0) {
        placeholder.remove();
        places.delete(node);
      }
      records.delete(node);
      drawings.set(node, "auto");
      node.remove();
    },
    drawing: (node, drawing) => {
      if (disposed) throw new Error("gerak: drawing after dispose");
      drawings.set(node, drawing);
      const opacity = records.get(node)?.styled.opacity;
      if (opacity !== void 0) node.style.opacity = String(drawings.opacity(node, opacity));
    },
    dispose: () => {
      if (disposed) return;
      for (const placeholder of places.values()) placeholder.remove();
      places.clear();
      drawings.dispose();
      unregister();
      refs.clear();
      records = /* @__PURE__ */ new WeakMap();
      written = /* @__PURE__ */ new WeakMap();
      writtenCustom = /* @__PURE__ */ new WeakMap();
      cuts = /* @__PURE__ */ new WeakMap();
      disposed = true;
    }
  };
}
function composeWriters(...writers) {
  let disposed = false;
  const composed = {
    write: (node, pose) => {
      if (disposed) throw new Error("gerak: write after dispose");
      for (const writer of writers) writer.write(node, pose);
    },
    detach: (node, options) => {
      for (const writer of writers) writer.detach(node, options);
    }
  };
  if (writers.some((writer) => writer.cut !== void 0)) {
    composed.cut = (node) => {
      for (const writer of writers) writer.cut?.(node);
    };
  }
  if (writers.some((writer) => writer.flush !== void 0)) {
    composed.flush = () => {
      for (const writer of writers) writer.flush?.();
    };
  }
  if (writers.some((writer) => writer.dispose !== void 0)) {
    composed.dispose = () => {
      if (disposed) return;
      disposed = true;
      for (const writer of new Set(writers)) writer.dispose?.();
    };
  }
  return composed;
}
function routeWriters(is, a, b) {
  let disposed = false;
  const routed = {
    write: (node, pose) => {
      if (disposed) throw new Error("gerak: write after dispose");
      if (is(node)) a.write(node, pose);
      else b.write(node, pose);
    },
    detach: (node, options) => {
      if (is(node)) a.detach(node, options);
      else b.detach(node, options);
    }
  };
  if (a.cut !== void 0 || b.cut !== void 0) {
    routed.cut = (node) => {
      if (is(node)) a.cut?.(node);
      else b.cut?.(node);
    };
  }
  if (a.flush !== void 0 || b.flush !== void 0) {
    routed.flush = () => {
      a.flush?.();
      b.flush?.();
    };
  }
  if (a.dispose !== void 0 || b.dispose !== void 0) {
    routed.dispose = () => {
      if (disposed) return;
      disposed = true;
      a.dispose?.();
      if (!Object.is(a, b)) b.dispose?.();
    };
  }
  return routed;
}

// src/rig/index.ts
var DEG_TO_RAD = Math.PI / 180;
var RAD_TO_DEG = 180 / Math.PI;
function isElement(target) {
  return typeof Reflect.get(target, "run") === "function";
}
function clampUnit(n) {
  return n < -1 ? -1 : n > 1 ? 1 : n;
}
function rig(engine, driver, spec, nodeOf) {
  const byName = /* @__PURE__ */ new Map();
  for (const joint of spec.joints) {
    if (byName.has(joint.name)) throw new RangeError(`rig: duplicate joint "${joint.name}"`);
    if (joint.parent !== void 0 && !byName.has(joint.parent))
      throw new RangeError(
        `rig: joint "${joint.name}" references unknown or later parent "${joint.parent}"`
      );
    if (!Number.isFinite(joint.length) || joint.length < 0)
      throw new RangeError(
        `rig: joint "${joint.name}" length must be finite and at least 0, got ${joint.length}`
      );
    if (!Number.isFinite(joint.rest))
      throw new RangeError(`rig: joint "${joint.name}" rest must be finite, got ${joint.rest}`);
    byName.set(joint.name, joint);
  }
  const ik = spec.ik;
  let upperLength = 0;
  let lowerLength = 0;
  if (ik !== void 0) {
    const upper = byName.get(ik.upper);
    const lower = byName.get(ik.lower);
    if (upper === void 0) throw new RangeError(`rig: unknown IK upper joint "${ik.upper}"`);
    if (lower === void 0) throw new RangeError(`rig: unknown IK lower joint "${ik.lower}"`);
    if (lower.parent !== ik.upper)
      throw new RangeError(
        `rig: IK lower joint "${ik.lower}" must have "${ik.upper}" as its parent`
      );
    upperLength = upper.length;
    lowerLength = lower.length;
  }
  const targetEl = ik !== void 0 && isElement(ik.target) ? ik.target : void 0;
  const targetPoint = ik !== void 0 && !isElement(ik.target) ? ik.target : void 0;
  const elements = {};
  for (const joint of spec.joints) {
    const parentEl = joint.parent === void 0 ? void 0 : elements[joint.parent];
    if (ik !== void 0 && joint.name === ik.upper) {
      const inputs = [driver];
      if (parentEl !== void 0) inputs.push(parentEl);
      if (targetEl !== void 0) inputs.push(targetEl);
      const l1 = upperLength;
      const l2 = lowerLength;
      const bend = ik.bend;
      elements[joint.name] = engine.derive(nodeOf(joint.name), inputs, (...poses) => {
        const driverPose = poses[0] ?? {};
        const parentPose = parentEl !== void 0 ? poses[1] ?? {} : void 0;
        const targetPose = targetEl !== void 0 ? poses[parentEl !== void 0 ? 2 : 1] ?? {} : void 0;
        const sx = parentPose !== void 0 ? parentPose.x ?? 0 : driverPose.x ?? 0;
        const sy = parentPose !== void 0 ? parentPose.y ?? 0 : driverPose.y ?? 0;
        const parentDeg = parentPose !== void 0 ? parentPose.rotate ?? 0 : driverPose.rotate ?? 0;
        const tx = targetPose !== void 0 ? targetPose.x ?? 0 : targetPoint?.x ?? 0;
        const ty = targetPose !== void 0 ? targetPose.y ?? 0 : targetPoint?.y ?? 0;
        const dx = tx - sx;
        const dy = ty - sy;
        const d = Math.hypot(dx, dy);
        const base = d === 0 ? (parentDeg + joint.rest) * DEG_TO_RAD : Math.atan2(dy, dx);
        let theta = base;
        if (Math.abs(l1 - l2) < d && d < l1 + l2) {
          const a = Math.acos(clampUnit((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
          theta = bend === "cw" ? base - a : base + a;
        }
        return {
          x: sx + l1 * Math.cos(theta),
          y: sy + l1 * Math.sin(theta),
          rotate: theta * RAD_TO_DEG
        };
      });
    } else if (ik !== void 0 && joint.name === ik.lower && parentEl !== void 0) {
      const inputs = targetEl !== void 0 ? [driver, parentEl, targetEl] : [driver, parentEl];
      const l1 = upperLength;
      const l2 = lowerLength;
      elements[joint.name] = engine.derive(nodeOf(joint.name), inputs, (...poses) => {
        const upperPose = poses[1] ?? {};
        const targetPose = targetEl !== void 0 ? poses[2] ?? {} : void 0;
        const ex = upperPose.x ?? 0;
        const ey = upperPose.y ?? 0;
        const upperRad = (upperPose.rotate ?? 0) * DEG_TO_RAD;
        const sx = ex - l1 * Math.cos(upperRad);
        const sy = ey - l1 * Math.sin(upperRad);
        const tx = targetPose !== void 0 ? targetPose.x ?? 0 : targetPoint?.x ?? 0;
        const ty = targetPose !== void 0 ? targetPose.y ?? 0 : targetPoint?.y ?? 0;
        const dx = tx - sx;
        const dy = ty - sy;
        const d = Math.hypot(dx, dy);
        let theta;
        if (Math.abs(l1 - l2) < d && d < l1 + l2) {
          theta = Math.atan2(ty - ey, tx - ex);
        } else {
          theta = d === 0 ? upperRad : Math.atan2(dy, dx);
        }
        return {
          x: ex + l2 * Math.cos(theta),
          y: ey + l2 * Math.sin(theta),
          rotate: theta * RAD_TO_DEG
        };
      });
    } else {
      const inputs = parentEl === void 0 ? [driver] : [driver, parentEl];
      elements[joint.name] = engine.derive(nodeOf(joint.name), inputs, (...poses) => {
        const driverPose = poses[0] ?? {};
        const parentPose = parentEl !== void 0 ? poses[1] ?? {} : void 0;
        const sx = parentPose !== void 0 ? parentPose.x ?? 0 : driverPose.x ?? 0;
        const sy = parentPose !== void 0 ? parentPose.y ?? 0 : driverPose.y ?? 0;
        const parentDeg = parentPose !== void 0 ? parentPose.rotate ?? 0 : driverPose.rotate ?? 0;
        const deg = parentDeg + joint.rest + (driverPose[joint.name] ?? 0);
        const rad = deg * DEG_TO_RAD;
        return {
          x: sx + joint.length * Math.cos(rad),
          y: sy + joint.length * Math.sin(rad),
          rotate: deg
        };
      });
    }
  }
  return elements;
}
export {
  EULER_ORDER_3D,
  along,
  arc,
  backEase,
  clamp,
  composeWriters,
  createCanvasWriter,
  createCollectingWriter,
  createDomWriter,
  createEngine,
  createFrameClock,
  createManualClock,
  createTimeline,
  cssTransform,
  cubicBezier,
  ease,
  easeTo,
  follow,
  identity,
  isDomNode,
  keyframes,
  kick,
  loop,
  mix,
  oscillate,
  path,
  pauseWhenHidden,
  place,
  project3d,
  ready,
  reducedMotion,
  registerReader,
  relayout,
  rig,
  routeWriters,
  scrollValue,
  scrub,
  scrubber,
  seeded,
  shift,
  splitText,
  spring,
  springEase,
  springMemory,
  springTo,
  stagger,
  stepped,
  throwOut,
  unproject3d,
  viewSize3d,
  wrap
};
