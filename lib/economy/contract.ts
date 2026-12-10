/**
 * Bounded, observation-only Agent Economy contract.
 *
 * This is a data contract, not a collector or accounting system. Callers pass
 * facts obtained elsewhere; this module performs no network, token transfer,
 * pricing, wallet, or payment operations.
 */

export const ECONOMY_PROVENANCE = [
  "measured",
  "provider-reported",
  "estimated",
  "unavailable",
] as const;

export type EconomyProvenance = (typeof ECONOMY_PROVENANCE)[number];

export const JUNE_TOKEN = {
  symbol: "JUNE",
  name: "june.exe",
  chain: "Base",
  contract: "0x0a406b3dabe6e9dd4aecd94023ddc8de4edd6ba3",
  totalSupply: 100_000_000_000,
} as const;

export interface EconomyMetric<T extends number | string | boolean> {
  /** Null means that the observation is unavailable, never zero by convention. */
  value: T | null;
  provenance: EconomyProvenance;
}

export interface JuneTokenObservation {
  observedAt: string;
  metadataSource?: EconomyProvenance;
  totalSupply?: EconomyMetric<number>;
  holders?: EconomyMetric<number>;
  transfers24h?: EconomyMetric<number>;
  priceUsd?: EconomyMetric<number>;
  marketCapUsd?: EconomyMetric<number>;
  fdvUsd?: EconomyMetric<number>;
  liquidityUsd?: EconomyMetric<number>;
  volume24hUsd?: EconomyMetric<number>;
  priceChange24hPct?: EconomyMetric<number>;
  hasLiquidity?: EconomyMetric<boolean>;
  dexPairCount?: EconomyMetric<number>;
}

export interface JuneTokenSnapshot {
  asset: typeof JUNE_TOKEN;
  observedAt: string;
  metrics: {
    totalSupply: EconomyMetric<number>;
    holders: EconomyMetric<number>;
    transfers24h: EconomyMetric<number>;
    priceUsd: EconomyMetric<number>;
    marketCapUsd: EconomyMetric<number>;
    fdvUsd: EconomyMetric<number>;
    liquidityUsd: EconomyMetric<number>;
    volume24hUsd: EconomyMetric<number>;
    priceChange24hPct: EconomyMetric<number>;
    hasLiquidity: EconomyMetric<boolean>;
    dexPairCount: EconomyMetric<number>;
  };
  metadata: {
    provenance: EconomyProvenance;
  };
}

const unavailable = <T extends number | string | boolean>(): EconomyMetric<T> => ({
  value: null,
  provenance: "unavailable",
});

const METRIC_NAMES = [
  "totalSupply",
  "holders",
  "transfers24h",
  "priceUsd",
  "marketCapUsd",
  "fdvUsd",
  "liquidityUsd",
  "volume24hUsd",
  "priceChange24hPct",
  "hasLiquidity",
  "dexPairCount",
] as const;

function assertObservation(observation: JuneTokenObservation): void {
  if (!/^20\d\d-\d\d-\d\dT/.test(observation.observedAt) || Number.isNaN(Date.parse(observation.observedAt))) {
    throw new Error("observedAt must be an ISO-8601 timestamp");
  }

  for (const name of METRIC_NAMES) {
    const metric = observation[name];
    if (!metric) continue;
    if (!ECONOMY_PROVENANCE.includes(metric.provenance)) {
      throw new Error(`${name} has invalid provenance`);
    }
    if (metric.provenance === "unavailable" && metric.value !== null) {
      throw new Error(`${name} must be null when provenance is unavailable`);
    }
    if (metric.provenance !== "unavailable" && metric.value === null) {
      throw new Error(`${name} must have a value when provenance is ${metric.provenance}`);
    }
    if (typeof metric.value === "number" && (!Number.isFinite(metric.value) || (name !== "priceChange24hPct" && metric.value < 0))) {
      throw new Error(`${name} must be a finite, non-negative number`);
    }
  }
}

/** Normalize one JUNE collector result into the stable economy contract. */
export function createJuneTokenSnapshot(observation: JuneTokenObservation): JuneTokenSnapshot {
  assertObservation(observation);

  return {
    asset: JUNE_TOKEN,
    observedAt: observation.observedAt,
    metrics: {
      totalSupply: observation.totalSupply ?? unavailable(),
      holders: observation.holders ?? unavailable(),
      transfers24h: observation.transfers24h ?? unavailable(),
      priceUsd: observation.priceUsd ?? unavailable(),
      marketCapUsd: observation.marketCapUsd ?? unavailable(),
      fdvUsd: observation.fdvUsd ?? unavailable(),
      liquidityUsd: observation.liquidityUsd ?? unavailable(),
      volume24hUsd: observation.volume24hUsd ?? unavailable(),
      priceChange24hPct: observation.priceChange24hPct ?? unavailable(),
      hasLiquidity: observation.hasLiquidity ?? unavailable(),
      dexPairCount: observation.dexPairCount ?? unavailable(),
    },
    metadata: { provenance: observation.metadataSource ?? "provider-reported" },
  };
}

/** A complete null-valued snapshot for a collector that could not observe data. */
export function unavailableJuneTokenSnapshot(observedAt: string): JuneTokenSnapshot {
  return createJuneTokenSnapshot({ observedAt });
}
