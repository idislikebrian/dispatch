import assert from "node:assert/strict";
import test from "node:test";
import { parseAgentView } from "../lib/agents/view";

test("agent lifecycle view defaults safely to active", () => {
  assert.equal(parseAgentView(undefined), "active");
  assert.equal(parseAgentView(null), "active");
  assert.equal(parseAgentView(""), "active");
  assert.equal(parseAgentView("unexpected"), "active");
});

test("agent lifecycle view permits historical records explicitly", () => {
  assert.equal(parseAgentView("history"), "history");
});
