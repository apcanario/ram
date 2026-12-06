// ram · the parse call of docs/SPEC.md 8.3: one POST to the Messages API with Claude Haiku, 15 s timeout.
// The request and the reading of the reply are pure functions in rules.js; this file only sends and waits.
// Nothing here logs: not the request, not its headers, not the reply (8.5).

import { API_URL, TIMEOUT_MS, parseRequest, parseHeaders, readOutcome, liveIds } from "./rules.js";

/**
 * Parses one transcript. Resolves (never rejects) with rules.readOutcome's answer: {outcome: placed | unplaced |
 * retry | rejected, fields?, error?}. `slotTypes`: the categories; the prompt, the schema and the validation follow the
 * live ones (S7). `fetchFn` is the page's fetch; tests pass a fake that answers from recorded fixtures.
 */
export async function parseNote({ key, transcript, today, slotTypes, fetchFn = globalThis.fetch, timeoutMs = TIMEOUT_MS }) {
  const ctl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctl.abort();
  }, timeoutMs);
  try {
    const res = await fetchFn(API_URL, {
      method: "POST",
      headers: parseHeaders(key),
      body: JSON.stringify(parseRequest(transcript, today, slotTypes)),
      signal: ctl.signal,
    });
    let body = null;
    try {
      body = await res.json();
    } catch {
      body = null; // a reply that is not JSON: readOutcome decides by the status
    }
    return readOutcome(res.status, body, transcript, liveIds(slotTypes), key);
  } catch {
    return readOutcome(timedOut ? "timeout" : "network", null, transcript, liveIds(slotTypes), key);
  } finally {
    clearTimeout(timer);
  }
}
