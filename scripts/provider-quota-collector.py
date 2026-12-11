#!/usr/bin/env python3
"""Collect provider-reported quota observations without bypassing Dispatch auth.

The provider query is read-only. Each agent submission uses that agent's protected
Dispatch identity and remains scoped to its configured project. Unsupported or
unavailable provider fields are submitted as explicit unavailable observations;
this collector never estimates a remaining allowance or reset time.
"""
from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from integrations.hermes.dispatch_reporter import DispatchReporter, ReporterConfig

ENDPOINT = os.environ.get("DISPATCH_ENDPOINT", "https://dispatch-taupe.vercel.app")
OPENROUTER_ENV = os.environ.get("OPENROUTER_ENV", "/etc/hermes-caminos/openrouter.env")


def load_env(path: str) -> str:
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip().strip("'\"")
    raise RuntimeError("OPENROUTER_API_KEY is unavailable")


def provider_get(path: str, key: str) -> dict[str, Any]:
    request = urllib.request.Request(
        "https://openrouter.ai/api/v1/" + path,
        headers={"Authorization": "Bearer " + key, "Accept": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.loads(response.read().decode("utf-8"))


def reporter(agent: str, project: str, credential_dir: str) -> DispatchReporter:
    return DispatchReporter(ReporterConfig(
        endpoint=ENDPOINT,
        agent_name=agent,
        harness="Hermes",
        project=project,
        key_id_path=Path(credential_dir) / "dispatch-key-id",
        secret_path=Path(credential_dir) / "dispatch-secret",
    ))


def observation(agent: str, project: str, provider: str, window: str, scope: str,
                remaining: float | int | None, limit: float | int | None,
                status: str | None, error_code: str | None, error_message: str | None,
                source: str = "provider-reported") -> dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    return {
        "agentName": agent,
        "project": project,
        "provider": provider,
        "accountRef": "openrouter-shared-account",
        "model": "z-ai/glm-5.3",
        "quotaWindow": window,
        "quotaScope": scope,
        "remaining": remaining,
        "limit": limit,
        "resetAt": None,
        "observedAt": now,
        "providerObservedAt": now,
        "source": source,
        **({"status": status} if status else {}),
        **({"errorCode": error_code} if error_code else {}),
        **({"errorMessage": error_message} if error_message else {}),
        "idempotencyKey": f"provider-quota-openrouter-{agent.lower()}-{window}-{int(time.time() // 300)}",
        "metadata": {"source": "openrouter-provider-api", "resetExposed": False},
    }


def main() -> int:
    key = load_env(OPENROUTER_ENV)
    auth = provider_get("auth/key", key).get("data", {})
    credits = provider_get("credits", key).get("data", {})
    total = credits.get("total_credits")
    usage = credits.get("total_usage")
    remaining = total - usage if isinstance(total, (int, float)) and isinstance(usage, (int, float)) else None
    free = auth.get("free_model_daily_requests") or {}

    reporters = {
        "Mateo": reporter("Mateo", "Cobalt", "/root/.hermes/dispatch/mateo"),
        "Paco": reporter("Paco", "Caminos", "/var/lib/hermes-caminos/dispatch/paco"),
    }
    results: list[dict[str, Any]] = []
    for agent, client in reporters.items():
        for payload in (
            observation(agent, client.config.project, "openrouter", "account-credit-balance", "shared-account", remaining, total, None, None, None),
            observation(agent, client.config.project, "openrouter", "free-model-daily-requests", "shared-account", free.get("remaining"), free.get("limit"), None, None, None),
        ):
            status, body = client.quota(payload)
            results.append({"agent": agent, "window": payload["quotaWindow"], "http": status, "status": body.get("status"), "alert": body.get("alert")})

    # June's root OpenClaw plugin has no provider credential exposed to the
    # collector. Keep this explicit rather than copying or extracting secrets.
    results.append({"agent": "June", "provider": "openrouter", "status": "unavailable", "reason": "provider credential/API surface unavailable in native runtime"})
    print(json.dumps({"provider": "openrouter", "providerObservation": {"totalCredits": total, "totalUsage": usage, "remaining": remaining, "resetAt": None}, "results": results}, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
