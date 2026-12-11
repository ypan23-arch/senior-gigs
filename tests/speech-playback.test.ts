import { test } from "node:test";
import assert from "node:assert/strict";
import { claimSpeech, ownsSpeech, releaseSpeech } from "../src/services/speechPlayback.ts";

test("starting another job stops the previous owner; unrelated cards cannot cancel playback", () => {
  const first = Symbol("first"), second = Symbol("second"), unrelated = Symbol("unrelated");
  let stopped = 0;
  claimSpeech(first, () => { stopped++; releaseSpeech(first); });
  assert.equal(releaseSpeech(unrelated), false);
  assert.equal(ownsSpeech(first), true);
  claimSpeech(second, () => {});
  assert.equal(stopped, 1);
  assert.equal(ownsSpeech(first), false);
  assert.equal(ownsSpeech(second), true);
  assert.equal(releaseSpeech(first), false);
  assert.equal(ownsSpeech(second), true);
  assert.equal(releaseSpeech(second), true);
});
