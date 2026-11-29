import assert from "node:assert/strict";
import { test } from "node:test";
import { buildNextActions, summarizePackages, summarizeRecentActivity, type PackageSummary } from "../src/modules/dashboard/dashboard.js";
const base: PackageSummary = { id: "1", name: "Example", packageId: "Example.App", installedVersion: "1", source: "winget", isUpdateAvailable: true, matchStatus: "matched" };
test("counts only source-matched updates and does not count unmatched entries as current", () => {
  const result = summarizePackages("completed", [base, { ...base, id: "2", isUpdateAvailable: false }, { ...base, id: "3", source: "", matchStatus: "unmatched", isUpdateAvailable: false }]);
  assert.equal(result.updatesAvailable, 1); assert.equal(result.matchedWithoutKnownUpdates, 1);
  assert.equal(result.unmatched, 1); assert.equal(result.wingetEntries, 3);
});
test("failed/unrequested catalogs return unknown counts, not zero", () => {
  for (const state of ["failed", "not-requested"]) {
    const result = summarizePackages(state, [base]);
    assert.equal(result.updatesAvailable, null); assert.equal(result.wingetEntries, null);
    assert.deepEqual(result.updatePreview, []);
  }
});
test("completed empty catalogs have known zero counts", () => assert.equal(summarizePackages("completed", []).updatesAvailable, 0));
test("preview is capped, sorted, and never suggests an unverified target version", () => {
  const result = summarizePackages("completed", Array.from({ length: 8 }, (_, i) => ({ ...base, id: String(i), name: `App ${8-i}` })));
  assert.equal(result.updatePreview.length, 5); assert.equal(result.updatesAvailable, 8);
  assert.equal(result.updatePreview[0].name, "App 1"); assert.equal("latest" in result.updatePreview[0], false);
});
test("recent activity merges scans and executions by most recent time", () => {
  const result = summarizeRecentActivity({
    jobs: [{ id: "job-1", operation: "scan", state: "completed", error: null, createdAt: new Date("2026-01-01T00:00:00Z"), finishedAt: new Date("2026-01-01T00:01:00Z"), updateExecutionId: null }],
    executions: [{ id: "exec-1", name: "Example", status: "succeeded", message: "Done", error: null, createdAt: new Date("2026-01-02T00:00:00Z"), finishedAt: new Date("2026-01-02T00:05:00Z") }],
  });
  assert.equal(result.length, 2);
  assert.equal(result[0].kind, "update");
  assert.equal(result[0].appName, "Example");
  assert.equal(result[0].href, "/updates/executions/exec-1");
  assert.equal(result[1].appName, null);
  assert.equal(result[1].title, "Inventory scan job");
  assert.equal(result[1].href, "/history");
});
test("next actions prioritize unsafe prerequisites and cap the list", () => {
  const actions = buildNextActions({
    hasDevice: true,
    state: "ready",
    stale: false,
    agentStatus: "offline",
    wingetStatus: "completed",
    warningCount: 1,
    updatesAvailable: 3,
    activeJob: { id: "job-1", operation: "preview", state: "running", updateExecutionId: null },
    executionEnabled: false,
  });
  assert.deepEqual(actions.map(action => action.id), ["connect", "active-job", "warnings", "updates"]);
  assert.equal(actions[1].href, "/updates");
  assert.equal(actions[0].tone, "warning");
});
test("an unenrolled device only asks for enrollment", () => {
  const actions = buildNextActions({
    hasDevice: false,
    state: "empty",
    stale: false,
    agentStatus: "unpaired",
    wingetStatus: "not-requested",
    warningCount: 0,
    updatesAvailable: null,
    activeJob: null,
    executionEnabled: true,
  });
  assert.equal(actions.length, 1);
  assert.equal(actions[0].id, "enroll");
});
