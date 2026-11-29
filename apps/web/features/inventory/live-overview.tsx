'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Clock3, Database, Download, Grip, RefreshCw } from 'lucide-react';
import { AgentControls } from './agent-controls';
import { AppIcon, Badge, Heading } from '../../components/ui/dashboard';
import { executionStatus, inferTone, type StatusTone } from '../../lib/status';

type DashboardActivity = {
  id: string;
  kind: 'scan' | 'preview' | 'verify' | 'update';
  appName?: string | null;
  title: string;
  status: string;
  detail: string | null;
  at: string;
  href: string | null;
};
type DashboardAction = { id: string; title: string; description: string; tone: StatusTone; href: string | null };
type Dashboard = {
  state: 'ready' | 'empty';
  deviceId?: string | null;
  deviceName?: string;
  scannedAt?: string;
  importedAt?: string;
  stale?: boolean;
  agentStatus?: string;
  lastSeenAt?: string | null;
  agentVersion?: string | null;
  wingetStatus?: string;
  warningCount?: number;
  registryEntries?: number;
  wingetEntries?: number | null;
  updatesAvailable?: number | null;
  matched?: number | null;
  unmatched?: number | null;
  executionEnabled?: boolean;
  updatePreview?: { id: string; name: string; packageId: string; installedVersion: string | null }[];
  recentActivity?: DashboardActivity[];
  nextActions?: DashboardAction[];
};

function formatTime(value: string | null | undefined) {
  if (!value) return 'Never';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString();
}

function activityTone(item: DashboardActivity): StatusTone {
  return item.kind === 'update' ? executionStatus(item.status).tone : inferTone(item.status);
}

function activityLabel(item: DashboardActivity) {
  return item.kind === 'update' ? executionStatus(item.status).label : item.status.replace(/_/g, ' ');
}

function agentLabel(status: string | undefined) {
  if (status === 'online') return 'Agent online';
  if (status === 'offline') return 'Agent offline';
  if (status === 'unpaired') return 'Agent not paired';
  return 'Agent status unknown';
}

function NextActionsPanel({ actions }: { actions: DashboardAction[] }) {
  if (!actions.length) return null;
  return <section className="panel p-6">
    <div className="flex items-center gap-3">
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary"><ArrowRight size={20}/></span>
      <div><h2 className="text-lg font-semibold">Next actions</h2><p className="mt-1 text-xs text-muted">Ordered by what needs attention first. Nothing installs automatically.</p></div>
    </div>
    <ol className="mt-5 space-y-3">{actions.map((action, index) => <li key={action.id} className="flex gap-3 rounded-xl border border-slate-100 bg-white p-4">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-inset text-xs font-semibold text-muted">{index + 1}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{action.title}</h3><Badge tone={action.tone}>Recommended</Badge></div>
        <p className="mt-1 text-sm text-muted">{action.description}</p>
        {action.href && <Link href={action.href} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Open <ArrowRight size={14}/></Link>}
      </div>
    </li>)}</ol>
  </section>;
}

function RecentActivityPanel({ items }: { items: DashboardActivity[] }) {
  return <section className="panel overflow-hidden">
    <div className="flex items-center gap-3 p-6">
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary"><Activity size={20}/></span>
      <div><h2 className="text-lg font-semibold">Recent activity</h2><p className="mt-1 text-xs text-muted">Latest stored scan and update events from this device.</p></div>
    </div>
    {items.length ? <div className="overflow-x-auto"><table className="w-full"><thead><tr><th>Activity</th><th>Status</th><th>Time</th><th>Details</th></tr></thead><tbody>{items.map(item => <tr key={item.id}>
      <td><div className="flex items-center gap-3">{item.appName ? <AppIcon name={item.appName}/> : <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-inset text-primary"><Activity size={22}/></span>}<div className="min-w-0">{item.href ? <Link href={item.href} className="font-semibold hover:text-primary">{item.title}</Link> : <span className="font-semibold">{item.title}</span>}</div></div></td>
      <td><Badge tone={activityTone(item)}>{activityLabel(item)}</Badge></td>
      <td className="whitespace-nowrap text-xs text-muted"><span className="inline-flex items-center gap-1"><Clock3 size={14}/>{formatTime(item.at)}</span></td>
      <td className="max-w-xs truncate text-xs text-muted" title={item.detail ?? ''}>{item.detail ?? 'No additional details'}</td>
    </tr>)}</tbody></table></div> : <p className="px-6 pb-6 text-muted">No scan or update activity has been recorded yet. Use Scan Now above to create the first event.</p>}
  </section>;
}

export function LiveOverview() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState(''); const [loading, setLoading] = useState(true); const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(''); setData(null);
    fetch('/api/dashboard', { cache: 'no-store', signal: controller.signal }).then(async response => {
      const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Unable to load dashboard.');
      if (!['ready', 'empty'].includes(body.state)) throw new Error('Unexpected dashboard response.');
      setData(body);
    }).catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Unable to load dashboard.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [refresh]);
  return <><Heading title="Overview" description="Software inventory, agent state, recent activity, and clear next actions from the latest imported Windows scan."
    action={<button className="primary-button" disabled={loading} onClick={() => setRefresh(value => value + 1)}><RefreshCw size={17} className={loading ? 'animate-spin' : ''}/>Refresh scan data</button>}/>
    <AgentControls compact/>{loading && <div role="status" className="panel p-10 text-center text-muted">Loading the latest agent scan...</div>}
    {error && <div role="alert" className="panel border border-red-100 p-6"><h2 className="font-semibold">Dashboard unavailable</h2><p className="mt-2 text-muted">{error}</p><button className="mt-4 text-primary underline" onClick={() => setRefresh(value => value + 1)}>Try again</button></div>}
    {!loading && data?.state === 'empty' && <>
      <section className="panel p-10 text-center"><Database className="mx-auto text-primary"/><h2 className="mt-4 text-lg font-semibold">No imported scans yet</h2><p className="mt-2 text-muted">Enroll and pair a device, run Scan Now, then refresh this page. Agent state and next actions are shown below.</p></section>
      <NextActionsPanel actions={data.nextActions ?? []}/>
      <RecentActivityPanel items={data.recentActivity ?? []}/>
    </>}
    {!loading && data?.state === 'ready' && <>
      <section className="panel p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">{data.deviceName}</h2><div className="flex flex-wrap gap-2"><Badge tone={data.agentStatus === 'online' ? 'success' : data.agentStatus === 'offline' ? 'warning' : 'neutral'}>{agentLabel(data.agentStatus)}</Badge><Badge tone={data.executionEnabled ? 'success' : 'warning'}>{data.executionEnabled ? 'Installations enabled' : 'Installations disabled'}</Badge></div></div><p className="mt-2 text-sm text-muted">Last imported scan: {formatTime(data.scannedAt)}</p><p className="mt-1 text-xs text-muted">Imported {formatTime(data.importedAt)}{data.lastSeenAt ? ` | Agent last seen ${formatTime(data.lastSeenAt)}` : ''} · Agent connection status is shown above</p><p className="mt-1 text-xs text-muted">Agent version: {data.agentVersion ?? 'not reported by this agent protocol'}</p>
        {(data.stale || data.warningCount || data.wingetStatus !== 'completed') && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{data.stale ? 'Scan is over 24 hours old. ' : ''}{data.warningCount ? `${data.warningCount} scan warning(s). ` : ''}{data.wingetStatus !== 'completed' ? 'WinGet scan was not completed; update counts are unknown.' : ''}</p>}
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[['Desktop registry entries', data.registryEntries, Grip], ['Updates available', data.updatesAvailable, Download], ['WinGet inventory entries', data.wingetEntries, Database]].map(([label,count,Icon]) => {const I=Icon as typeof Grip;return <section className="panel p-6" key={String(label)}><div className="flex justify-between gap-2"><h2 className="metric-label">{String(label)}</h2><I size={23} className="text-primary"/></div><p className="metric-number">{count === null || count === undefined ? 'Unknown' : String(count)}</p></section>;})}</div>
      <p className="text-xs text-muted">Registry and WinGet entries cover different sets and are not added together. Catalog matched: {data.matched ?? 'unknown'} · Unmatched: {data.unmatched ?? 'unknown'}. Unmatched entries are not classified as up to date.</p>
      <NextActionsPanel actions={data.nextActions ?? []}/>
      <section className="panel overflow-hidden"><div className="p-6"><h2 className="text-xl font-semibold">Available Updates</h2><p className="mt-2 text-xs text-muted">First five matched update candidates from the stored scan. Installation targets still require a separate verified preview.</p></div>
        {data.updatePreview?.length ? <div className="overflow-x-auto"><table className="w-full"><thead><tr><th>Application</th><th>Package ID</th><th>Installed version</th><th>Status</th></tr></thead><tbody>{data.updatePreview.map(app => <tr key={app.id}><td><div className="flex items-center gap-3"><AppIcon name={app.name}/><Link href={`/updates/${app.id}`} className="font-semibold hover:text-primary">{app.name}</Link></div></td><td className="font-mono text-xs text-muted">{app.packageId}</td><td><span className="version">{app.installedVersion || 'Unknown'}</span></td><td><Badge tone="warning">Update available</Badge></td></tr>)}</tbody></table></div> : <p className="px-6 pb-6 text-muted">{data.wingetStatus === 'completed' ? 'No matched update candidates in this scan.' : 'Update information is unavailable for this scan.'}</p>}
      </section>
      <RecentActivityPanel items={data.recentActivity ?? []}/>
      <p className="text-xs text-muted">Refresh reloads stored results; it does not start an agent scan. Use Scan Now to collect a fresh inventory. Updates still require a separate preview and verification before installation.</p>
    </>}
  </>;
}
