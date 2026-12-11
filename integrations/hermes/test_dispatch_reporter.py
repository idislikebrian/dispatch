"""Tests for the Hermes Dispatch adapter's security contract."""
from __future__ import annotations

import os
import stat
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock

from integrations.hermes.dispatch_reporter import (
    DispatchReporter,
    ReporterConfig,
    ReporterConfigError,
    sign,
    store_exchange_credential,
)


class ReporterTests(unittest.TestCase):
    def protected_files(self, root: Path) -> tuple[Path, Path]:
        key, secret = root / "key", root / "secret"
        key.write_text("dsp_test\n")
        secret.write_text("test-secret\n")
        key.chmod(0o600)
        secret.chmod(0o600)
        return key, secret

    def test_paco_is_caminos_only_and_observer_only(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            key, secret = self.protected_files(Path(tmp))
            config = ReporterConfig("https://dispatch.invalid", "Paco", "hermes", "Caminos", key, secret)
            reporter = DispatchReporter(config, Mock())
            self.assertEqual(reporter.config.project, "Caminos")
            with self.assertRaises(ReporterConfigError):
                reporter._request("control", "/api/interrupt")

    def test_non_paco_caminos_binding_fails_closed(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            key, secret = self.protected_files(Path(tmp))
            with self.assertRaisesRegex(ReporterConfigError, "reserved"):
                ReporterConfig("https://dispatch.invalid", "Mateo", "hermes", "Caminos", key, secret).validate()

    def test_insecure_credential_file_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            key, secret = self.protected_files(root)
            secret.chmod(0o644)
            with self.assertRaisesRegex(ReporterConfigError, "not private"):
                ReporterConfig("https://dispatch.invalid", "Mateo", "hermes", "Cobalt", key, secret).validate()

    def test_exchange_storage_is_private_and_atomic(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            key, secret = store_exchange_credential(Path(tmp) / "credentials", {"keyId": "dsp_test", "secret": "one-time-secret"})
            self.assertEqual(stat.S_IMODE(key.stat().st_mode), 0o600)
            self.assertEqual(stat.S_IMODE(secret.stat().st_mode), 0o600)
            self.assertEqual(key.read_text().strip(), "dsp_test")
            self.assertEqual(secret.read_text().strip(), "one-time-secret")
            self.assertFalse(list(key.parent.glob(".*")))

    def test_signature_matches_dispatch_canonical_envelope(self) -> None:
        self.assertEqual(
            sign("secret", "POST", "/api/ingest/heartbeat", "1000", "nonce", '{"a":1}'),
            "v1=bab4b13b50a21739bbac18951d2fdade1bab88d7e6ab1dcd0d977ca5a6271187",
        )


if __name__ == "__main__":
    unittest.main()
