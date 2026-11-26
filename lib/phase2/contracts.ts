export const OBSERVATION_PROVENANCE = ["measured", "provider-reported", "estimated", "unavailable"] as const;
export type ObservationProvenance = (typeof OBSERVATION_PROVENANCE)[number];

export const EXECUTION_STATES = [
  "requested",
  "delivered",
  "acknowledged",
  "started",
  "executed",
  "verified",
  "failed",
  "expired",
  "rejected",
  "unavailable",
] as const;
export type ExecutionState = (typeof EXECUTION_STATES)[number];

export const COORDINATION_STATES = [
  "requested",
  "delivered",
  "acknowledged",
  "handed_off",
  "accepted",
  "failed",
  "expired",
] as const;
export type CoordinationState = (typeof COORDINATION_STATES)[number];

export type Unavailable<T = null> = {
  value: T;
  available: false;
  provenance: "unavailable";
  reason: string;
};

export type Available<T> = {
  value: T;
  available: true;
  provenance: Exclude<ObservationProvenance, "unavailable">;
};

export type Observed<T> = Available<T> | Unavailable<T | null>;

export function observed<T>(value: T | null | undefined, provenance: ObservationProvenance, reason = "not observed"): Observed<T> {
  if (value === null || value === undefined || provenance === "unavailable") {
    return { value: null, available: false, provenance: "unavailable", reason };
  }
  return { value, available: true, provenance } as Available<T>;
}

export function clampProgress(progress: number | null | undefined): number | null {
  if (progress === null || progress === undefined || !Number.isFinite(progress)) return null;
  return Math.max(0, Math.min(100, Math.round(progress)));
}

export function executionReceiptState(input: {
  state?: string | null;
  verificationState?: string | null;
  source?: string | null;
  provenance?: string | null;
}) {
  return {
    state: EXECUTION_STATES.includes(input.state as ExecutionState) ? input.state : "unavailable",
    verificationState: input.verificationState ?? "unverified",
    source: input.source ?? "unknown",
    provenance: OBSERVATION_PROVENANCE.includes(input.provenance as ObservationProvenance)
      ? input.provenance
      : "unavailable",
  };
}

