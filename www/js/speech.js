// ram · speech (docs/SPEC.md 8.2). One interface, two back ends, English (en-GB) only.
//   const s = createSpeech();  s.onPartial(text => …); s.onFinal(text => …); s.onError(kind => …);
//   await s.start();  …  s.stop();   (or s.cancel(): no onFinal)
// APK: Android's SpeechRecognizer through @capacitor-community/speech-recognition, reached at run time through
// window.Capacitor.Plugins.SpeechRecognition, so www/ imports nothing. Web preview: webkitSpeechRecognition where the
// browser has it. Either recogniser ends by itself after a silence; this module starts it again and joins the
// pieces, so from start to stop it is one session. onFinal gets the joined text once, after stop.
// Error kinds (one line each in the capture sheet): denied, unavailable, offline, failed. "Nothing heard" is an
// empty onFinal: the sheet says so.

export const LANG = "en-GB";
const RESTART_MS = 350; // after a segment ends, the wait for its final words before listening again
const FINAL_WAIT_MS = 800; // after stop, the wait for the last words
const QUICK_MS = 1500; // a segment that ends sooner than this with nothing heard counts as a failure
const QUICK_FAILS = 3; // three in a row and recognition has failed
const WATCH_MS = 1000; // the APK plugin reports no error after start: its listening flag is polled

export const ERROR_LINES = {
  denied: "Microphone access was denied.",
  unavailable: "No speech recogniser on this phone.",
  offline: "Offline: speech needs the network.",
  failed: "Speech recognition failed.",
  nothing: "No speech heard.",
};

/** Pieces of one session: the finished segments, and the segment being heard now. */
export class Joiner {
  constructor() {
    this.pieces = [];
    this.current = "";
  }
  set(text) {
    this.current = String(text ?? "").trim();
  }
  commit() {
    if (this.current) this.pieces.push(this.current);
    this.current = "";
  }
  text() {
    return [...this.pieces, this.current].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  }
}

/** Which back end this page has: "native", "web" or null (the sheet then opens on "Type instead"). */
export function speechBackend(scope = globalThis) {
  const cap = scope.Capacitor;
  if (cap?.isNativePlatform?.()) return cap.Plugins?.SpeechRecognition ? "native" : null;
  return scope.webkitSpeechRecognition || scope.SpeechRecognition ? "web" : null;
}

export function createSpeech({ scope = globalThis, timers = globalThis } = {}) {
  const kind = speechBackend(scope);
  /** @type {(text: string) => void} */
  let partialFn = () => {};
  /** @type {(text: string) => void} */
  let finalFn = () => {};
  /** @type {(kind: string) => void} */
  let errorFn = () => {};
  const api = {
    kind,
    onPartial(fn) { partialFn = fn; },
    onFinal(fn) { finalFn = fn; },
    onError(fn) { errorFn = fn; },
    start: async () => { errorFn("unavailable"); },
    stop: () => { finalFn(""); },
    cancel: () => {},
  };
  if (kind === "native") Object.assign(api, nativeBackend(scope, timers, (t) => partialFn(t), (t) => finalFn(t), (k) => errorFn(k)));
  if (kind === "web") Object.assign(api, webBackend(scope, timers, (t) => partialFn(t), (t) => finalFn(t), (k) => errorFn(k)));
  return api;
}

// ---- APK ----

function nativeBackend(scope, timers, partial, final, error) {
  const P = scope.Capacitor.Plugins.SpeechRecognition;
  let j;
  let active = false;
  let handles = [];
  let watch = null;
  let restartTimer = null;
  let segStart = 0;
  let heardInSeg = false;
  let quick = 0;

  const cleanup = async () => {
    active = false;
    timers.clearInterval(watch);
    timers.clearTimeout(restartTimer);
    watch = restartTimer = null;
    for (const h of handles) {
      try { await (await h)?.remove?.(); } catch { /* gone */ }
    }
    handles = [];
  };

  const fail = async (k) => {
    await cleanup();
    try { await P.stop(); } catch { /* not listening */ }
    error(k);
  };

  const begin = async () => {
    segStart = Date.now();
    heardInSeg = false;
    try {
      await P.start({ language: LANG, maxResults: 1, partialResults: true, popup: false });
    } catch {
      if (active) await fail("failed");
    }
  };

  const restart = () => {
    if (!active || restartTimer) return;
    restartTimer = timers.setTimeout(async () => {
      restartTimer = null;
      if (!active) return;
      quick = !heardInSeg && Date.now() - segStart < QUICK_MS ? quick + 1 : 0;
      j.commit();
      if (quick >= QUICK_FAILS) return fail("failed");
      await begin();
    }, RESTART_MS);
  };

  return {
    async start() {
      if (scope.navigator && scope.navigator.onLine === false) return error("offline");
      try {
        if (!(await P.available())?.available) return error("unavailable");
        let perm = (await P.checkPermissions())?.speechRecognition;
        if (perm !== "granted") perm = (await P.requestPermissions())?.speechRecognition;
        if (perm !== "granted") return error("denied");
      } catch {
        return error("unavailable");
      }
      j = new Joiner();
      active = true;
      quick = 0;
      handles = [
        P.addListener("partialResults", (d) => {
          if (!active) { if (j && d?.matches?.[0]) j.set(d.matches[0]); return; }
          const m = d?.matches?.[0];
          if (!m) return;
          heardInSeg = true;
          quick = 0;
          j.set(m);
          partial(j.text());
        }),
        P.addListener("listeningState", (d) => { if (d?.status === "stopped") restart(); }),
      ];
      // After an error the plugin answers nothing to the page; its listening flag drops, so it is polled.
      watch = timers.setInterval(async () => {
        if (!active || restartTimer) return;
        try {
          if (!(await P.isListening())?.listening) restart();
        } catch { /* ask again next tick */ }
      }, WATCH_MS);
      await begin();
    },
    stop() {
      if (!j) return final("");
      active = false;
      timers.clearInterval(watch);
      timers.clearTimeout(restartTimer);
      Promise.resolve(P.stop()).catch(() => {});
      timers.setTimeout(async () => {
        j.commit();
        const text = j.text();
        await cleanup();
        final(text);
      }, FINAL_WAIT_MS);
    },
    cancel() {
      cleanup();
      Promise.resolve(P.stop()).catch(() => {});
    },
  };
}

// ---- Web preview ----

function webBackend(scope, timers, partial, final, error) {
  const R = scope.webkitSpeechRecognition || scope.SpeechRecognition;
  let rec = null;
  let j;
  let active = false;
  let stopping = false;
  let done = false;
  let segStart = 0;
  let heardInSeg = false;
  let quick = 0;

  const finish = () => {
    if (done) return;
    done = true;
    j.commit();
    final(j.text());
  };

  const make = () => {
    const r = new R();
    r.lang = LANG;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      let s = "";
      for (let i = 0; i < e.results.length; i++) s += `${e.results[i][0].transcript} `;
      if (!s.trim()) return;
      heardInSeg = true;
      quick = 0;
      j.set(s);
      partial(j.text());
    };
    r.onerror = (e) => {
      const k = { "not-allowed": "denied", "service-not-allowed": "denied", "audio-capture": "unavailable", network: "offline", "language-not-supported": "unavailable" }[e.error];
      if (!k) return; // no-speech, aborted: the pause goes on
      active = false;
      done = true;
      error(k);
    };
    r.onend = () => {
      if (stopping) return finish();
      if (!active) return;
      quick = !heardInSeg && Date.now() - segStart < QUICK_MS ? quick + 1 : 0;
      j.commit();
      if (quick >= QUICK_FAILS) {
        active = false;
        done = true;
        return error("failed");
      }
      timers.setTimeout(begin, 0);
    };
    return r;
  };

  const begin = () => {
    if (!active) return;
    segStart = Date.now();
    heardInSeg = false;
    rec = make();
    try {
      rec.start();
    } catch {
      active = false;
      done = true;
      error("failed");
    }
  };

  return {
    async start() {
      if (scope.navigator && scope.navigator.onLine === false) return error("offline");
      j = new Joiner();
      active = true;
      stopping = false;
      done = false;
      quick = 0;
      begin();
    },
    stop() {
      if (!j || done) return final(j ? j.text() : "");
      active = false;
      stopping = true;
      try { rec?.stop(); } catch { finish(); }
      timers.setTimeout(finish, 1500); // a recogniser that never ends still gives what it heard
    },
    cancel() {
      active = false;
      done = true;
      try { rec?.abort(); } catch { /* ended */ }
    },
  };
}
