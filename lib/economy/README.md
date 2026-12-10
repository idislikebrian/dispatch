# Agent Economy contract

This module defines a bounded, observation-only shape for JUNE token economy
metrics. It does not fetch chain data, calculate payments, move tokens, or add
Dispatch persistence. Each metric is nullable and carries exactly one explicit
provenance: `measured`, `provider-reported`, `estimated`, or `unavailable`.

Missing data is represented as `{ value: null, provenance: "unavailable" }`;
zero is reserved for an observed zero. `createJuneTokenSnapshot` normalizes the
existing JUNE token collector concept into a stable snapshot without inferring
missing values.
