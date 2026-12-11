# Hermes Dispatch observer integration

This integration is deliberately separate per runtime. It supports only:

- `heartbeat:write`
- `events:write`
- `telemetry:read` bound to the credential's own agent

It does not support cost reporting, interrupts, commands, execution, control, or
remote live control.

## Runtime contract

Run the poller only inside the corresponding runtime and use a runtime-local
credential directory with mode `0700`; the poller writes key and secret files
with mode `0600` and never prints the exchange token or credential. The reporter
refuses missing, group-readable, world-readable, non-regular, or empty files.

Mateo's verified runtime is `hermes-gateway.service` under `/usr/local/lib/hermes-agent`.
Paco's verified process runs from `/opt/hermes-caminos` with `/srv/caminos/workspace`,
but no corresponding systemd unit was found. Paco must therefore receive a
separately managed Caminos-local service definition before activation; do not
attach the reporter to Mateo's unit or a shared gateway configuration.

The poller does not enable enrollment, approve requests, or create identities.
The operator must open the bounded production window and approve the exact
pending request through the supported Dispatch path. After exchange, the
runtime starts the reporter using its own protected files. Enrollment must then
be closed and verified with HTTP 403 before sustained acceptance is claimed.

## Local verification

```bash
python3 -m unittest integrations.hermes.test_dispatch_reporter
```

The actual runtimes are not changed by this repository integration. Installation
and service activation remain a separate runtime deployment step after review.
