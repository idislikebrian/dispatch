import assert from "node:assert/strict";
import test from "node:test";
import { clampProgress, executionReceiptState, observed } from "../lib/phase2/contracts";

test("missing observations remain explicitly unavailable", () => {
  assert.deepEqual(observed(null, "measured", "no provider reading"), {
    value: null,
    available: false,
    provenance: "unavailable",
    reason: "no provider reading",
  });
  assert.deepEqual(observed(0, "measured"), { value: 0, available: true, provenance: "measured" });
});

test("objective progress is bounded without inventing missing progress", () => {
  assert.equal(clampProgress(undefined), null);
  assert.equal(clampProgress(-5), 0);
  assert.equal(clampProgress(140), 100);
  assert.equal(clampProgress(42.4), 42);
});

test("receipt state separates execution from verification", () => {
  assert.deepEqual(executionReceiptState({ state: "executed", verificationState: "unverified", source: "agent", provenance: "measured" }), {
    state: "executed",
    verificationState: "unverified",
    source: "agent",
    provenance: "measured",
  });
  assert.equal(executionReceiptState({ state: "sent", provenance: "made-up" }).state, "unavailable");
});

test("coordination and execution contracts expose no scheduler authority", () => {
  assert.deepEqual(observed("09:00 America/New_York", "provider-reported"), {
    value: "09:00 America/New_York",
    available: true,
    provenance: "provider-reported",
  });
});

