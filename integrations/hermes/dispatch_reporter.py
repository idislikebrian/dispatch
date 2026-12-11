"""Hermes-native Dispatch observer reporter.

The runtime supplies a per-agent credential file through protected storage. This
module never accepts credentials from ordinary environment variables, stdout, or
configuration shared by another agent. It is intentionally observer-only:
heartbeat, event, and agent-scoped telemetry readback are the only operations.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import stat
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

ALLOWED_OPERATIONS = frozenset({"heartbeat", "event", "telemetry_read", "quota"})


class ReporterConfigError(RuntimeError):
    pass


@dataclass(frozen=True)
class ReporterConfig:
    endpoint: str
    agent_name: str
    harness: str
    project: str
    key_id_path: Path
    secret_path: Path
    interval_seconds: int = 30

    def validate(self) -> None:
        if self.project == "Caminos" and self.agent_name != "Paco":
            raise ReporterConfigError("Caminos scope is reserved for Paco")
        if not self.agent_name or not self.harness or not self.project:
            raise ReporterConfigError("agent identity and project are required")
        if self.interval_seconds < 10:
            raise ReporterConfigError("heartbeat interval is too short")
        for path in (self.key_id_path, self.secret_path):
            _assert_protected_file(path)


def _assert_protected_file(path: Path) -> None:
    try:
        mode = stat.S_IMODE(path.stat().st_mode)
    except FileNotFoundError as exc:
        raise ReporterConfigError(f"protected credential is unavailable: {path}") from exc
    if mode & 0o077:
        raise ReporterConfigError(f"credential file is not private: {path}")
    if not stat.S_ISREG(path.stat().st_mode):
        raise ReporterConfigError(f"credential path is not a regular file: {path}")


def _read_protected(path: Path) -> str:
    _assert_protected_file(path)
    value = path.read_text(encoding="utf-8").strip()
    if not value:
        raise ReporterConfigError(f"protected credential is empty: {path}")
    return value


def _canonical(method: str, path: str, timestamp: str, nonce: str, body: str) -> bytes:
    digest = hashlib.sha256(body.encode("utf-8")).hexdigest()
    return "\n".join((method, path, timestamp, nonce, digest)).encode("utf-8")


def sign(secret: str, method: str, path: str, timestamp: str, nonce: str, body: str) -> str:
    return "v1=" + hmac.new(secret.encode("utf-8"), _canonical(method, path, timestamp, nonce, body), hashlib.sha256).hexdigest()


class DispatchReporter:
    def __init__(self, config: ReporterConfig, opener: urllib.request.OpenerDirector | None = None) -> None:
        config.validate()
        self.config = config
        self._opener = opener or urllib.request.build_opener()

    def _request(self, operation: str, path: str, payload: dict[str, Any] | None = None) -> tuple[int, dict[str, Any]]:
        if operation not in ALLOWED_OPERATIONS:
            raise ReporterConfigError("operation is outside observer-only contract")
        key_id = _read_protected(self.config.key_id_path)
        secret = _read_protected(self.config.secret_path)
        body = "" if payload is None else json.dumps(payload, separators=(",", ":"), sort_keys=True)
        timestamp = str(int(time.time() * 1000))
        nonce = secrets.token_urlsafe(18)
        signature = sign(secret, "GET" if payload is None else "POST", urllib.parse.urlsplit(path).path, timestamp, nonce, body)
        headers = {
            "content-type": "application/json",
            "x-dispatch-key-id": key_id,
            "x-dispatch-timestamp": timestamp,
            "x-dispatch-nonce": nonce,
            "x-dispatch-signature": signature,
            "idempotency-key": f"hermes-{self.config.agent_name.lower()}-{nonce}",
        }
        request = urllib.request.Request(
            urllib.parse.urljoin(self.config.endpoint.rstrip("/") + "/", path.lstrip("/")),
            data=body.encode("utf-8") if payload is not None else None,
            headers=headers,
            method="POST" if payload is not None else "GET",
        )
        try:
            with self._opener.open(request, timeout=15) as response:
                raw = response.read().decode("utf-8")
                return response.status, json.loads(raw) if raw else {}
        except urllib.error.HTTPError as exc:
            return exc.code, {}

    def heartbeat(self) -> tuple[int, dict[str, Any]]:
        return self._request("heartbeat", "/api/ingest/heartbeat", {
            "agentName": self.config.agent_name,
            "agentType": self.config.harness,
            "status": "online",
            "metadata": {"source": "hermes-native-reporter"},
        })

    def event(self, event_type: str = "info", message: str = "Hermes Dispatch reporter running") -> tuple[int, dict[str, Any]]:
        return self._request("event", "/api/ingest/event", {
            "agentName": self.config.agent_name,
            "agentType": self.config.harness,
            "type": event_type,
            "message": message,
            "project": self.config.project,
            "metadata": {"source": "hermes-native-reporter"},
        })

    def quota(self, observation: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        payload = dict(observation)
        payload.setdefault("agentName", self.config.agent_name)
        payload.setdefault("project", self.config.project)
        payload.setdefault("metadata", {"source": "hermes-native-provider-quota"})
        return self._request("quota", "/api/ingest/quota", payload)

    def telemetry_readback(self, agent_id: str | None = None) -> tuple[int, dict[str, Any]]:
        path = "/api/telemetry/readback"
        if agent_id:
            path += "?agentId=" + urllib.parse.quote(agent_id, safe="")
        return self._request("telemetry_read", path)


def store_exchange_credential(directory: Path, credential: dict[str, str]) -> tuple[Path, Path]:
    """Atomically store an exchange result in a private runtime-local directory."""
    if set(credential) != {"keyId", "secret"}:
        raise ReporterConfigError("exchange response has unexpected fields")
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(directory, 0o700)
    key_path, secret_path = directory / "dispatch-key-id", directory / "dispatch-secret"
    for path, value in ((key_path, credential["keyId"]), (secret_path, credential["secret"])):
        temp = directory / f".{path.name}.{secrets.token_hex(8)}"
        fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                handle.write(value)
                handle.write("\n")
                handle.flush()
                os.fsync(handle.fileno())
            os.replace(temp, path)
        finally:
            if temp.exists():
                temp.unlink()
        os.chmod(path, 0o600)
    return key_path, secret_path
