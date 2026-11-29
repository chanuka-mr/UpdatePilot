export type PackageSummary = { id: string; name: string; packageId: string; installedVersion: string | null; source: string | null; isUpdateAvailable: boolean; matchStatus: string };

export function summarizePackages(status: string, packages: PackageSummary[]) {
  if (status !== "completed") return { wingetEntries: null, matched: null, unmatched: null, updatesAvailable: null, matchedWithoutKnownUpdates: null, updatePreview: [] };
  const matched = packages.filter(pkg => pkg.matchStatus === "matched" && pkg.source?.toLowerCase() === "winget");
  const updates = matched.filter(pkg => pkg.isUpdateAvailable);
  return { wingetEntries: packages.length, matched: matched.length,
    unmatched: packages.length - matched.length, updatesAvailable: updates.length,
    matchedWithoutKnownUpdates: matched.length - updates.length,
    updatePreview: updates.sort((a,b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).slice(0,5)
      .map(({ id, name, packageId, installedVersion }) => ({ id, name, packageId, installedVersion })) };
}

export type DashboardActivity = {
  id: string;
  kind: "scan" | "preview" | "verify" | "update";
  appName: string | null;
  title: string;
  status: string;
  detail: string | null;
  at: string;
  href: string | null;
};

type ActivityInput = {
  jobs: { id: string; operation: string; state: string; error: string | null; createdAt: Date; finishedAt: Date | null; updateExecutionId: string | null }[];
  executions: { id: string; name: string; status: string; message: string | null; error: string | null; createdAt: Date; finishedAt: Date | null }[];
};

function operationKind(operation: string): DashboardActivity["kind"] {
  return (["preview", "verify", "update"].includes(operation) ? operation : "scan") as DashboardActivity["kind"];
}

function operationLabel(operation: string) {
  const kind = operationKind(operation);
  return kind === "scan" ? "Inventory scan" : `${kind.charAt(0).toUpperCase()}${kind.slice(1)}`;
}

export function summarizeRecentActivity(input: ActivityInput): DashboardActivity[] {
  const jobs = input.jobs.map(job => ({
    id: `job:${job.id}`,
    kind: operationKind(job.operation),
    appName: null,
    title: `${operationLabel(job.operation)} job`,
    status: job.state,
    detail: job.error,
    at: (job.finishedAt ?? job.createdAt).toISOString(),
    href: job.updateExecutionId ? `/updates/executions/${job.updateExecutionId}` : job.operation === "scan" ? "/history" : "/updates",
  }));
  const executions = input.executions.map(execution => ({
    id: `execution:${execution.id}`,
    kind: "update" as const,
    appName: execution.name,
    title: `Update: ${execution.name}`,
    status: execution.status,
    detail: execution.error ?? execution.message,
    at: (execution.finishedAt ?? execution.createdAt).toISOString(),
    href: `/updates/executions/${execution.id}`,
  }));
  return [...jobs, ...executions]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);
}

export type DashboardActionTone = "neutral" | "info" | "success" | "warning" | "danger";
export type DashboardAction = { id: string; title: string; description: string; tone: DashboardActionTone; href: string | null };

type NextActionInput = {
  hasDevice: boolean;
  state: "ready" | "empty";
  stale: boolean;
  agentStatus: string;
  wingetStatus: string;
  warningCount: number;
  updatesAvailable: number | null;
  activeJob: { id: string; operation: string; state: string; updateExecutionId: string | null } | null;
  executionEnabled: boolean;
};

export function buildNextActions(input: NextActionInput): DashboardAction[] {
  const actions: DashboardAction[] = [];
  if (!input.hasDevice) {
    actions.push({ id: "enroll", title: "Enroll a Windows device", description: "Create a device in Settings, then generate a single-use pairing code.", tone: "warning", href: "/settings" });
    return actions;
  }
  if (input.agentStatus === "unpaired") {
    actions.push({ id: "pair", title: "Pair the Windows agent", description: "Generate a pairing code in Settings and complete agent setup on the PC.", tone: "warning", href: "/settings" });
  } else if (input.agentStatus === "offline") {
    actions.push({ id: "connect", title: "Reconnect the agent", description: "Start the paired agent listener and leave it running. Check Settings if it stays offline.", tone: "warning", href: "/settings" });
  }
  if (input.activeJob) {
    const target = input.activeJob.updateExecutionId
      ? `/updates/executions/${input.activeJob.updateExecutionId}`
      : input.activeJob.operation === "scan" ? "/history" : "/updates";
    actions.push({ id: "active-job", title: "Monitor the active job", description: `The ${input.activeJob.operation} job is ${input.activeJob.state}. Wait for it to finish before starting another request.`, tone: "info", href: target });
  }
  if (input.state !== "ready") {
    actions.push({ id: "first-scan", title: "Run the first scan", description: "Use Scan Now above to collect installed applications and update candidates.", tone: "info", href: null });
  } else if (input.wingetStatus !== "completed") {
    actions.push({ id: "scan-status", title: "Resolve scan status", description: "WinGet results are unavailable or incomplete. Review scan warnings, then run a fresh scan.", tone: "warning", href: "/history" });
  } else if (input.stale) {
    actions.push({ id: "refresh-scan", title: "Run a fresh scan", description: "The latest inventory is over 24 hours old.", tone: "warning", href: null });
  }
  if (input.warningCount > 0) {
    actions.push({ id: "warnings", title: "Review scan warnings", description: `${input.warningCount} warning(s) were recorded in the latest scan.`, tone: "warning", href: "/history" });
  }
  if (input.updatesAvailable !== null && input.updatesAvailable > 0) {
    actions.push({ id: "updates", title: "Review available updates", description: `${input.updatesAvailable} matched update candidate(s) are ready for review. Preview and verify before any install.`, tone: "info", href: "/updates" });
  }
  if (!input.executionEnabled) {
    actions.push({ id: "execution-off", title: "Installations are disabled", description: "Ask the administrator to enable update execution only after test-device verification.", tone: "warning", href: "/settings" });
  }
  if (!actions.length) {
    actions.push({ id: "browse", title: "Review the application inventory", description: "Search the latest inventory or open History to inspect previous scans.", tone: "success", href: "/applications" });
  }
  return actions.slice(0, 4);
}
