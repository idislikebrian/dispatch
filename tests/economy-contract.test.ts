import assert from "node:assert/strict";
import test from "node:test";
import {
  JUNE_TOKEN,
  createJuneTokenSnapshot,
  unavailableJuneTokenSnapshot,
} from "../lib/economy";

const observedAt = "2026-11-26T14:00:10.607Z";

test("normalizes the JUNE collector concept and preserves provenance", () => {
  const snapshot = createJuneTokenSnapshot({
    observedAt,
    metadataSource: "measured",
    holders: { value: 2, provenance: "provider-reported" },
    transfers24h: { value: 0, provenance: "measured" },
    priceUsd: { value: null, provenance: "unavailable" },
    liquidityUsd: { value: 0, provenance: "measured" },
    hasLiquidity: { value: false, provenance: "measured" },
  });

  assert.deepEqual(snapshot.asset, JUNE_TOKEN);
  assert.deepEqual(snapshot.metrics.totalSupply, { value: null, provenance: "unavailable" });
  assert.deepEqual(snapshot.metrics.holders, { value: 2, provenance: "provider-reported" });
  assert.deepEqual(snapshot.metrics.priceUsd, { value: null, provenance: "unavailable" });
  assert.deepEqual(snapshot.metrics.liquidityUsd, { value: 0, provenance: "measured" });
  assert.deepEqual(snapshot.metrics.volume24hUsd, { value: null, provenance: "unavailable" });
});

test("keeps all absent metrics nullable and unavailable", () => {
  const snapshot = unavailableJuneTokenSnapshot(observedAt);

  for (const metric of Object.values(snapshot.metrics)) {
    assert.equal(metric.value, null);
    assert.equal(metric.provenance, "unavailable");
  }
});

test("does not allow unavailable metrics to masquerade as zero", () => {
  assert.throws(
    () => createJuneTokenSnapshot({ observedAt, holders: { value: 0, provenance: "unavailable" } }),
    /holders must be null/,
  );
});

test("rejects negative metrics and null values with a claimed provenance", () => {
  assert.throws(
    () => createJuneTokenSnapshot({ observedAt, priceUsd: { value: -1, provenance: "measured" } }),
    /priceUsd must be a finite, non-negative number/,
  );
  assert.throws(
    () => createJuneTokenSnapshot({ observedAt, holders: { value: null, provenance: "estimated" } }),
    /holders must have a value/,
  );
});

test("preserves estimates and signed price changes without upgrading provenance", () => {
  const snapshot = createJuneTokenSnapshot({
    observedAt,
    priceUsd: { value: 0.01, provenance: "estimated" },
    priceChange24hPct: { value: -12.5, provenance: "provider-reported" },
  });

  assert.deepEqual(snapshot.metrics.priceUsd, { value: 0.01, provenance: "estimated" });
  assert.deepEqual(snapshot.metrics.priceChange24hPct, { value: -12.5, provenance: "provider-reported" });
});
