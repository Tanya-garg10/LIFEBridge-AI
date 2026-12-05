import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  MapPin,
  PhoneCall,
  Play,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EMERGENCY_HELPLINES } from '../data/demoData';
import type { IncidentRecord, RegionCode } from '../types/emergency';
import type { WorkspaceSection } from './LandingPage';
import {
  CATEGORY_LABELS,
  STATUS_META,
  URGENCY_META,
  formatShortTimestamp,
} from './UrgencyUtils';

interface CommandDashboardProps {
  incidents: IncidentRecord[];
  region: RegionCode;
  onRegionChange: (r: RegionCode) => void;
  onNavigate: (section: WorkspaceSection) => void;
  onSelectIncident: (incident: IncidentRecord, targetSection?: WorkspaceSection) => void;
  onRunMeerutDemo: () => void;
}

export const CommandDashboard: React.FC<CommandDashboardProps> = ({
  incidents,
  region,
  onRegionChange,
  onNavigate,
  onSelectIncident,
  onRunMeerutDemo,
}) => {
  const demoCount = incidents.filter((i) => i.source === 'demo_simulation').length;
  const liveCount = incidents.filter((i) => i.source === 'live_ai').length;

  const stats = useMemo(() => {
    const total = incidents.length;
    const critical = incidents.filter((i) => i.analysis.urgency === 'critical').length;
    const active = incidents.filter((i) => i.status === 'active').length;
    const resolved = incidents.filter((i) => i.status === 'resolved').length;
    return { total, critical, active, resolved };
  }, [incidents]);

  const categoryChartData = useMemo(() => {
    const counts: Record<string, number> = {
      medical: 0,
      fire: 0,
      road_accident: 0,
      natural_disaster: 0,
      other: 0,
    };
    for (const item of incidents) {
      counts[item.analysis.category] = (counts[item.analysis.category] || 0) + 1;
    }
    return [
      { name: 'Medical', count: counts.medical, fill: '#EF4444' },
      { name: 'Fire', count: counts.fire, fill: '#FF8A3D' },
      { name: 'Road', count: counts.road_accident, fill: '#22D3EE' },
      { name: 'Disaster', count: counts.natural_disaster, fill: '#3B82F6' },
      { name: 'Other', count: counts.other, fill: '#94A3B8' },
    ];
  }, [incidents]);

  const priorityDistribution = useMemo(() => {
    const total = Math.max(incidents.length, 1);
    const levels: Array<'critical' | 'high' | 'medium' | 'low' | 'unknown'> = [
      'critical',
      'high',
      'medium',
      'low',
      'unknown',
    ];
    return levels.map((lvl) => {
      const count = incidents.filter((i) => i.analysis.urgency === lvl).length;
      return {
        level: lvl,
        meta: URGENCY_META[lvl],
        count,
        percent: Math.round((count / total) * 100),
      };
    });
  }, [incidents]);

  const helpline = EMERGENCY_HELPLINES[region];

  return (
    <div className="space-y-6">
      {/* Main Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            Emergency Intelligence Center
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Turning real-world signals into coordinated action.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRunMeerutDemo}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#101B2D] hover:bg-[#142238] border border-[#22D3EE]/35 text-xs font-semibold text-[#22D3EE] transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Meerut Medical Demo
          </button>
          <button
            type="button"
            onClick={() => onNavigate('intake')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF8A3D] hover:bg-[#ff9b57] text-[#070B14] font-semibold text-xs transition-colors cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            New Emergency Intake
          </button>
        </div>
      </div>

      {/* Explicit Demo Data Disclosure */}
      {demoCount > 0 && (
        <div className="bg-[#101B2D] border border-[#FF8A3D]/30 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5 text-[#F8FAFC]">
            <AlertTriangle className="w-4 h-4 text-[#FF8A3D] shrink-0" />
            <span>
              <strong className="text-[#FF8A3D]">Demo Data Included:</strong> Displaying{' '}
              <span className="tabular-nums">{demoCount}</span> simulated incident
              {demoCount === 1 ? '' : 's'} (labeled <em>Demo Data</em>) alongside{' '}
              <span className="tabular-nums">{liveCount}</span> live AI report
              {liveCount === 1 ? '' : 's'}. Simulated items are not real emergencies.
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#94A3B8] shrink-0">
            ERSS: {helpline.primaryNumber}
          </span>
        </div>
      )}

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#101B2D] to-[#0B1220] border border-slate-800/90 hover:border-[#22D3EE]/35 rounded-xl p-5 transition-all">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Total Incidents</span>
            <Activity className="w-4 h-4 text-[#22D3EE]" />
          </div>
          <div className="text-3xl font-bold text-[#F8FAFC] mt-3 tabular-nums">
            {stats.total}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px]">
            <span className="text-[#22D3EE] tabular-nums">
              {liveCount} Live AI · {demoCount} Demo Data
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden bg-gradient-to-br from-[#101B2D] to-[#1a1118] border border-slate-800/90 hover:border-[#EF4444]/40 rounded-xl p-5 transition-all">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Critical Priority</span>
            <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
          </div>
          <div className="text-3xl font-bold text-[#EF4444] mt-3 tabular-nums">
            {stats.critical}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span>Immediate dispatch alerts</span>
            {demoCount > 0 && <span className="text-[#FF8A3D]">Includes Demo Data</span>}
          </div>
        </div>

        <div className="relative overflow-hidden bg-gradient-to-br from-[#101B2D] to-[#171612] border border-slate-800/90 hover:border-[#FF8A3D]/40 rounded-xl p-5 transition-all">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Active Reports</span>
            <Clock className="w-4 h-4 text-[#FF8A3D]" />
          </div>
          <div className="text-3xl font-bold text-[#FF8A3D] mt-3 tabular-nums">
            {stats.active}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span>Awaiting resolution</span>
            <span className="font-mono text-[#F8FAFC] tabular-nums">
              {stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden bg-gradient-to-br from-[#101B2D] to-[#0d1c1d] border border-slate-800/90 hover:border-[#10B981]/40 rounded-xl p-5 transition-all">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Resolved Cases</span>
            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          </div>
          <div className="text-3xl font-bold text-[#10B981] mt-3 tabular-nums">
            {stats.resolved}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span>Completed records</span>
            <span className="font-mono text-[#10B981] tabular-nums">
              {stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>

      {/* Middle Row: Live Incident Intelligence (Left) + Priority Distribution (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Live Incident Intelligence Panel */}
        <div className="lg:col-span-7 bg-[#101B2D] border border-slate-800/90 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-[#F8FAFC]">
                Live Incident Intelligence
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Click any briefing to inspect Gemini risk reasoning or export
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('monitoring')}
              className="text-xs font-medium text-[#22D3EE] hover:underline cursor-pointer whitespace-nowrap"
            >
              Open Table →
            </button>
          </div>

          {incidents.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-[#94A3B8]">No incidents available.</p>
              <button
                type="button"
                onClick={() => onNavigate('intake')}
                className="px-4 py-2 rounded-lg bg-[#22D3EE] text-[#070B14] text-xs font-semibold cursor-pointer"
              >
                Analyze Emergency
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {incidents.slice(0, 4).map((item) => {
                const uMeta = URGENCY_META[item.analysis.urgency];
                const sMeta = STATUS_META[item.status];
                return (
                  <div
                    key={item.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#142238]/40 -mx-3 px-3 rounded-lg transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#22D3EE]">
                          {item.incident_id}
                        </span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className="text-[#94A3B8]">
                          {CATEGORY_LABELS[item.analysis.category]}
                        </span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className={`font-semibold ${uMeta.textClass}`}>
                          {uMeta.shortLabel}
                        </span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className={sMeta.textClass}>{sMeta.label}</span>
                        {item.source === 'demo_simulation' && (
                          <>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="text-[#FF8A3D]">Demo Data</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#F8FAFC] line-clamp-1">
                        {item.analysis.summary}
                      </p>
                      <div className="text-xs text-[#94A3B8] truncate">
                        {item.analysis.location.address || 'Location not provided'} ·{' '}
                        <span className="tabular-nums">
                          {formatShortTimestamp(item.createdAtIso)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectIncident(item, 'intelligence')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#142238] hover:bg-[#1a2c48] border border-slate-700 text-xs font-medium text-[#F8FAFC] transition-colors shrink-0 cursor-pointer"
                    >
                      Inspect
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#22D3EE]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: Priority Distribution Visualization */}
        <div className="lg:col-span-5 bg-[#101B2D] border border-slate-800/90 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">
              Priority Distribution
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Zero-downgrade urgency segmentation across records
            </p>
          </div>

          <div className="space-y-4">
            {priorityDistribution.map((row) => (
              <div key={row.level} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${row.meta.textClass}`}>
                    {row.meta.label}
                  </span>
                  <span className="font-mono text-[#F8FAFC] tabular-nums">
                    {row.count} ({row.percent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#070B14] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(row.percent, row.count > 0 ? 6 : 0)}%`,
                      backgroundColor: row.meta.hex,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
              <PhoneCall className="w-4 h-4 text-[#FF8A3D]" />
              <span>Primary Helpline ({region})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-[#FF8A3D] tabular-nums">
                {helpline.primaryNumber}
              </span>
              <select
                aria-label="Emergency region"
                value={region}
                onChange={(e) => onRegionChange(e.target.value as RegionCode)}
                className="bg-[#070B14] border border-slate-700 rounded-md px-2 py-1 text-xs text-[#F8FAFC]"
              >
                <option value="IN">IN</option>
                <option value="US">US</option>
                <option value="EU">EU</option>
                <option value="GLOBAL">GLOBAL</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Incident Timeline + Emergency Category Analytics + Quick Action Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Incident Timeline */}
        <div className="lg:col-span-4 bg-[#101B2D] border border-slate-800/90 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-[#F8FAFC]">
            Recent Incident Timeline
          </h3>
          <div className="space-y-4">
            {incidents.slice(0, 4).map((item, idx) => {
              const uMeta = URGENCY_META[item.analysis.urgency];
              return (
                <div key={item.id} className="relative pl-5 pb-1">
                  {idx < Math.min(incidents.length, 4) - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[5px] top-3 bottom-[-14px] w-px bg-slate-800"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: uMeta.hex }}
                  />
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                    <span className="font-mono text-[#F8FAFC]">{item.incident_id}</span>
                    <span className="tabular-nums">
                      {formatShortTimestamp(item.createdAtIso)}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">
                    {item.analysis.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Emergency Category Analytics */}
        <div className="lg:col-span-5 bg-[#101B2D] border border-slate-800/90 rounded-xl p-6 flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#F8FAFC]">
              Emergency Category Analytics
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Incident volume by classification
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={{ stroke: '#1E293B' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(34, 211, 238, 0.06)' }}
                  contentStyle={{
                    backgroundColor: '#070B14',
                    border: '1px solid #1E293B',
                    borderRadius: '10px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={42}>
                  {categoryChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Action Panel */}
        <div className="lg:col-span-3 bg-[#101B2D] border border-slate-800/90 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">Quick Actions</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">Jump directly into key workflows</p>
          </div>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate('intake')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#ff9b57] text-[#070B14] font-semibold text-xs transition-colors cursor-pointer"
            >
              <span>Report Emergency</span>
              <FilePlus2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRunMeerutDemo}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#142238] hover:bg-[#1a2c48] border border-[#22D3EE]/30 text-[#22D3EE] font-semibold text-xs transition-colors cursor-pointer"
            >
              <span>Meerut Demo Case</span>
              <Play className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('locator')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B1220] hover:bg-[#142238] border border-slate-800 text-[#F8FAFC] font-medium text-xs transition-colors cursor-pointer"
            >
              <span>Resource Locator</span>
              <MapPin className="w-4 h-4 text-[#22D3EE]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B1220] hover:bg-[#142238] border border-slate-800 text-[#F8FAFC] font-medium text-xs transition-colors cursor-pointer"
            >
              <span>Export Reports</span>
              <ArrowUpRight className="w-4 h-4 text-[#94A3B8]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
