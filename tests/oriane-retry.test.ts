import assert from "node:assert/strict";
import test from "node:test";
import { OrianeHttpError, retryOriane } from "../lib/oriane/retry.ts";

test("retries one transient failure with a fresh deadline and stops after a second failure", async () => {
  const signals: AbortSignal[] = [];
  assert.equal(await retryOriane(async (signal) => {
    signals.push(signal);
    if (signals.length === 1) throw new OrianeHttpError(503);
    return "success";
  }), "success");
  assert.equal(signals.length, 2);
  assert.notEqual(signals[0], signals[1]);
  let attempts = 0;
  await assert.rejects(retryOriane(async () => { attempts++; throw new Error("timeout"); }), /timeout/);
  assert.equal(attempts, 2);
});

test("does not retry permanent upstream errors", async () => {
  let attempts = 0;
  await assert.rejects(retryOriane(async () => { attempts++; throw new OrianeHttpError(401); }), /401/);
  assert.equal(attempts, 1);
});
