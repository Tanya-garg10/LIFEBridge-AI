import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  Eye,
  FileText,
  List,
  Search,
  Clock,
  Trash2,
  X,
} from 'lucide-react';
import type {
  IncidentCategory,
  IncidentRecord,
  IncidentStatus,
  UrgencyLevel,
} from '../types/emergency';
import type { WorkspaceSection } from './LandingPage';
import { useToast } from './ToastProvider';
import {
  CATEGORY_LABELS,
  STATUS_META,
  URGENCY_META,
  formatShortTimestamp,
} from './UrgencyUtils';

interface IncidentHistoryProps {
  incidents: IncidentRecord[];
  initialSearch?: string;
  onSelectIncident: (incident: IncidentRecord, targetSection: WorkspaceSection) => void;
  onStatusChange: (incidentId: string, nextStatus: IncidentStatus) => Promise<void> | void;
  onDeleteIncident?: (incident: IncidentRecord) => Promise<void> | void;
  onNavigate: (section: WorkspaceSection) => void;
}

export const IncidentHistory: React.FC<IncidentHistoryProps> = ({
  incidents,
  initialSearch = '',
  onSelectIncident,
  onStatusChange,
  onDeleteIncident,
  onNavigate,
}) => {
  const { pushToast } = useToast();
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [categoryFilter, setCategoryFilter] = useState<'all' | IncidentCategory>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | UrgencyLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | IncidentStatus>('all');
  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');
  const [drawerIncidentId, setDrawerIncidentId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialSearch) setSearchQuery(initialSearch);
  }, [initialSearch]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return incidents.filter((item) => {
      if (categoryFilter !== 'all' && item.analysis.category !== categoryFilter) return false;
      if (priorityFilter !== 'all' && item.analysis.urgency !== priorityFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.incident_id.toLowerCase().includes(q) ||
        item.analysis.summary.toLowerCase().includes(q) ||
        (item.analysis.location.address || '').toLowerCase().includes(q) ||
        item.analysis.responder_briefing.toLowerCase().includes(q)
      );
    });
  }, [incidents, searchQuery, categoryFilter, priorityFilter, statusFilter]);

  const drawerIncident = useMemo(
    () => incidents.find((i) => i.id === drawerIncidentId) || null,
    [incidents, drawerIncidentId]
  );

  const handleCopyBriefing = async (item: IncidentRecord) => {
    try {
      await navigator.clipboard.writeText(item.analysis.responder_briefing);
      setCopiedId(item.id);
      pushToast({
        tone: 'success',
        title: 'Briefing Copied',
        description: `Responder briefing for ${item.incident_id} copied.`,
      });
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      pushToast({ tone: 'error', title: 'Clipboard Access Blocked' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Toolbar */}
      <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#F8FAFC]">Incident Monitoring</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Filter, inspect, and manage structured emergency records across live AI analyses and
              demo simulations.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
              {filtered.length} / {incidents.length}
            </span>
            <div className="inline-flex items-center p-1 rounded-lg bg-[#070B14] border border-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  viewMode === 'table'
                    ? 'bg-[#142238] text-[#22D3EE]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  viewMode === 'timeline'
                    ? 'bg-[#142238] text-[#22D3EE]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Timeline
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search incident monitoring"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, summary, or location..."
              className="w-full rounded-lg bg-[#070B14] border border-slate-800 focus:border-[#22D3EE] focus:outline-none pl-9 pr-3 py-2 text-xs sm:text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/60"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | IncidentCategory)}
              className="w-full rounded-lg bg-[#070B14] border border-slate-800 px-3 py-2 text-xs sm:text-sm text-[#F8FAFC]"
            >
              <option value="all">All Categories</option>
              <option value="medical">Medical</option>
              <option value="fire">Fire</option>
              <option value="road_accident">Road Accident</option>
              <option value="natural_disaster">Natural Disaster</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | UrgencyLevel)}
              className="w-full rounded-lg bg-[#070B14] border border-slate-800 px-3 py-2 text-xs sm:text-sm text-[#F8FAFC]"
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
              <option value="unknown">Unknown</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | IncidentStatus)}
              className="w-full rounded-lg bg-[#070B14] border border-slate-800 px-3 py-2 text-xs sm:text-sm text-[#F8FAFC]"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="reviewing">Reviewing</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-12 text-center space-y-4">
          <FileText className="w-9 h-9 text-[#94A3B8] mx-auto" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-[#F8FAFC]">No Matching Incidents</div>
            <p className="text-xs text-[#94A3B8]">
              Clear your filters or report a new emergency in Emergency Intake.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('intake')}
            className="px-4 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#38dcf5] text-[#070B14] font-semibold text-xs cursor-pointer"
          >
            New Emergency Intake
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* Data-Table View */
        <div className="bg-[#101B2D] border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0B1220] text-[11px] font-semibold text-[#94A3B8]">
                  <th className="py-3.5 px-4 whitespace-nowrap">Incident ID</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Priority</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3.5 px-4 min-w-[260px]">Summary & Location</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Timestamp</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-xs">
                {filtered.map((item) => {
                  const uMeta = URGENCY_META[item.analysis.urgency];
                  const sMeta = STATUS_META[item.status];
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setDrawerIncidentId(item.id)}
                      className="hover:bg-[#142238]/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-[#22D3EE]">
                          {item.incident_id}
                        </div>
                        {item.source === 'demo_simulation' && (
                          <div className="text-[10px] text-[#FF8A3D] mt-0.5">Demo Data</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border font-mono text-[11px] font-semibold ${uMeta.surfaceClass} ${uMeta.borderClass} ${uMeta.textClass}`}
                        >
                          {uMeta.shortLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#F8FAFC]">
                        {CATEGORY_LABELS[item.analysis.category]}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-[#F8FAFC] font-medium line-clamp-1">
                          {item.analysis.summary}
                        </div>
                        <div className="text-[#94A3B8] truncate max-w-md mt-0.5">
                          {item.analysis.location.address || 'Location not provided'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`font-medium ${sMeta.textClass}`}>{sMeta.label}</span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#94A3B8] tabular-nums">
                        {formatShortTimestamp(item.createdAtIso)}
                      </td>
                      <td
                        className="py-3.5 px-4 whitespace-nowrap text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDrawerIncidentId(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#142238] hover:bg-[#1a2c48] border border-slate-700 text-[#F8FAFC] text-xs cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#22D3EE]" />
                            Details
                          </button>
                          {onDeleteIncident && item.source === 'live_ai' && (
                            <button
                              type="button"
                              aria-label={`Delete ${item.incident_id}`}
                              onClick={() => onDeleteIncident(item)}
                              className="p-1.5 rounded-lg border border-slate-700 hover:border-[#EF4444]/50 text-[#94A3B8] hover:text-[#EF4444] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Timeline View */
        <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-5">
          {filtered.map((item, idx) => {
            const uMeta = URGENCY_META[item.analysis.urgency];
            const sMeta = STATUS_META[item.status];
            return (
              <div key={item.id} className="relative pl-7 pb-2">
                {idx < filtered.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[7px] top-4 bottom-[-16px] w-px bg-slate-800"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-[#070B14]"
                  style={{ backgroundColor: uMeta.hex }}
                />
                <div className="bg-[#0B1220] border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#22D3EE]">
                        {item.incident_id}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-semibold ${uMeta.surfaceClass} ${uMeta.borderClass} ${uMeta.textClass}`}
                      >
                        {uMeta.shortLabel}
                      </span>
                      <span className={sMeta.textClass}>{sMeta.label}</span>
                      <span className="text-[#94A3B8] tabular-nums">
                        {formatShortTimestamp(item.createdAtIso)}
                      </span>
                      {item.source === 'demo_simulation' && (
                        <span className="text-[#FF8A3D]">Demo Data</span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#F8FAFC]">{item.analysis.summary}</p>
                    <div className="text-xs text-[#94A3B8]">
                      Location: {item.analysis.location.address || 'Not provided'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerIncidentId(item.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#142238] border border-slate-700 text-xs font-medium text-[#F8FAFC] hover:border-[#22D3EE]/50 cursor-pointer shrink-0"
                  >
                    Open Drawer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Slide-Over Incident Detail Drawer */}
      <AnimatePresence>
        {drawerIncident && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerIncidentId(null)}
              className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative z-10 w-full max-w-lg bg-[#0B1220] border-l border-slate-800 h-full overflow-y-auto p-6 space-y-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#22D3EE]">
                      {drawerIncident.incident_id}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border font-mono text-[10px] font-semibold ${
                        URGENCY_META[drawerIncident.analysis.urgency].surfaceClass
                      } ${URGENCY_META[drawerIncident.analysis.urgency].borderClass} ${
                        URGENCY_META[drawerIncident.analysis.urgency].textClass
                      }`}
                    >
                      {URGENCY_META[drawerIncident.analysis.urgency].shortLabel}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#F8FAFC] mt-1.5">
                    Incident Detail Drawer
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close detail drawer"
                  onClick={() => setDrawerIncidentId(null)}
                  className="p-2 rounded-lg bg-[#101B2D] border border-slate-800 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-xs font-semibold text-[#94A3B8] mb-1">Summary</div>
                  <p className="text-[#F8FAFC] leading-relaxed">
                    {drawerIncident.analysis.summary}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-3">
                    <div className="text-[#94A3B8]">Category</div>
                    <div className="text-[#F8FAFC] font-semibold mt-1">
                      {CATEGORY_LABELS[drawerIncident.analysis.category]}
                    </div>
                  </div>
                  <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-3">
                    <div className="text-[#94A3B8]">Status</div>
                    <select
                      aria-label="Update drawer incident status"
                      disabled={drawerIncident.status === 'resolved'}
                      value={drawerIncident.status}
                      onChange={(e) =>
                        onStatusChange(drawerIncident.id, e.target.value as IncidentStatus)
                      }
                      className="mt-1 w-full bg-[#070B14] border border-slate-700 rounded px-2 py-1 text-xs text-[#F8FAFC] disabled:opacity-60"
                    >
                      <option value="active">Active</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                </div>

                <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="text-xs font-semibold text-[#94A3B8]">Location</div>
                  <div className="text-xs text-[#F8FAFC]">
                    {drawerIncident.analysis.location.address || 'Not provided'}
                  </div>
                </div>

                <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#22D3EE]">
                      Responder Briefing
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyBriefing(drawerIncident)}
                      className="inline-flex items-center gap-1 text-xs text-[#22D3EE] hover:underline cursor-pointer"
                    >
                      {copiedId === drawerIncident.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#10B981]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-[#F8FAFC] leading-relaxed">
                    {drawerIncident.analysis.responder_briefing}
                  </p>
                </div>

                <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="text-xs font-semibold text-[#10B981]">Extracted Facts</div>
                  <ul className="space-y-1 text-xs text-[#F8FAFC]">
                    {drawerIncident.analysis.extracted_facts.map((f, i) => (
                      <li key={i}>• {f}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="text-xs font-semibold text-[#FF8A3D]">
                    Missing Information
                  </div>
                  <ul className="space-y-1 text-xs text-[#94A3B8]">
                    {drawerIncident.analysis.missing_information.map((m, i) => (
                      <li key={i}>• {m}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const target = drawerIncident;
                    setDrawerIncidentId(null);
                    onSelectIncident(target, 'intelligence');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#142238] hover:bg-[#1a2c48] border border-slate-700 text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                >
                  Open in Intelligence Engine
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = drawerIncident;
                    setDrawerIncidentId(null);
                    onSelectIncident(target, 'reports');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#22D3EE] hover:bg-[#38dcf5] text-[#070B14] text-xs font-semibold cursor-pointer"
                >
                  Open Full Report
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
