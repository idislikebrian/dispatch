#!/usr/bin/env python3
"""Duplicate-safe Hermes enrollment poller.

Run only inside the target runtime. It keeps the one-time exchange token in
memory, exchanges exactly once, and writes only the resulting credential into
a runtime-local 0700 directory with 0600 files. It never logs request tokens or
credential values. This tool does not enable enrollment or approve requests.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from dispatch_reporter import store_exchange_credential


def call(endpoint: str, path: str, payload: dict[str, str]) -> tuple[int, dict]:
    request = urllib.request.Request(
        endpoint.rstrip("/") + path,
        data=json.dumps(payload).encode(),
        headers={"content-type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            return response.status, json.loads(response.read())
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode()
        try:
            return exc.code, json.loads(raw)
        except json.JSONDecodeError:
            return exc.code, {}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--endpoint", required=True)
    parser.add_argument("--agent-name", required=True)
    parser.add_argument("--harness", default="hermes")
    parser.add_argument("--project", required=True)
    parser.add_argument("--credential-dir", required=True)
    args = parser.parse_args()
    if args.project == "Caminos" and args.agent_name != "Paco":
        parser.error("Caminos enrollment is reserved for Paco")

    status, request = call(args.endpoint, "/api/enrollment/requests", {
        "agentName": args.agent_name,
        "harness": args.harness,
        "project": args.project,
        "permissions": ["heartbeat:write", "events:write", "telemetry:read"],
    })
    if status != 201:
        print(f"enrollment request not created: HTTP {status}", file=sys.stderr)
        return 2
    request_id = request.get("requestId")
    exchange_token = request.get("exchangeToken")
    if not isinstance(request_id, str) or not isinstance(exchange_token, str):
        print("enrollment response missing required fields", file=sys.stderr)
        return 2

    deadline = time.monotonic() + 10 * 60
    try:
        while time.monotonic() < deadline:
            status, result = call(args.endpoint, "/api/enrollment/exchange", {"requestId": request_id, "exchangeToken": exchange_token})
            if status == 200:
                if set(result) != {"keyId", "secret", "agentName", "project", "permissions"}:
                    print("exchange response has unexpected fields", file=sys.stderr)
                    return 3
                store_exchange_credential(Path(args.credential_dir), {"keyId": result["keyId"], "secret": result["secret"]})
                exchange_token = ""
                print("enrollment exchange stored in protected runtime storage")
                return 0
            if status == 409:
                time.sleep(5)
                continue
            print(f"enrollment exchange stopped: HTTP {status}", file=sys.stderr)
            return 3
    finally:
        exchange_token = ""
    print("enrollment request expired before approval", file=sys.stderr)
    return 4


if __name__ == "__main__":
    raise SystemExit(main())
