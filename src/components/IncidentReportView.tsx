import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Printer,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import { downloadIncidentPdf, formatIncidentPlainText } from '../lib/reportExport';
import type { IncidentRecord, IncidentStatus } from '../types/emergency';
import type { WorkspaceSection } from './LandingPage';
import { useToast } from './ToastProvider';
import {
  CATEGORY_LABELS,
  STATUS_META,
  URGENCY_META,
  formatShortTimestamp,
} from './UrgencyUtils';

interface IncidentReportViewProps {
  incident: IncidentRecord | null;
  onStatusChange: (incidentId: string, nextStatus: IncidentStatus) => Promise<void> | void;
  onNavigate: (section: WorkspaceSection) => void;
}

export const IncidentReportView: React.FC<IncidentReportViewProps> = ({
  incident,
  onStatusChange,
  onNavigate,
}) => {
  const { pushToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  if (!incident) {
    return (
      <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-12 text-center space-y-4">
        <FileText className="w-10 h-10 text-[#22D3EE] mx-auto" />
        <h2 className="text-xl font-semibold text-[#F8FAFC]">No Incident Report Selected</h2>
        <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
          Analyze an emergency in Emergency Intake or pick a record from Incident Monitoring to
          export a structured briefing.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('intake')}
          className="px-5 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#ff9b57] text-[#070B14] font-semibold text-sm cursor-pointer"
        >
          Open Emergency Intake
        </button>
      </div>
    );
  }

  const a = incident.analysis;
  const uMeta = URGENCY_META[a.urgency];
  const sMeta = STATUS_META[incident.status];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatIncidentPlainText(incident));
      setCopied(true);
      pushToast({
        tone: 'success',
        title: 'Report Copied',
        description: `Full structured report for ${incident.incident_id} copied.`,
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast({
        tone: 'error',
        title: 'Clipboard Blocked',
        description: 'Use Download PDF or Print instead.',
      });
    }
  };

  const handleDownloadPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    try {
      await downloadIncidentPdf(incident);
      pushToast({
        tone: 'success',
        title: 'PDF Report Downloaded',
        description: `LIFEBridge-Report-${incident.incident_id}.pdf`,
      });
    } catch {
      pushToast({
        tone: 'error',
        title: 'PDF Export Failed',
        description: 'Could not generate the PDF. Try Copy Report or Print instead.',
      });
    } finally {
      setPdfBusy(false);
    }
  };

  const handleShare = async () => {
    const text = formatIncidentPlainText(incident);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `LIFEBridge AI Incident ${incident.incident_id}`,
          text,
        });
        pushToast({ tone: 'success', title: 'Report Shared' });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  };

  return (
    <div className="space-y-6">
      {/* Export Action Bar */}
      <div className="no-print bg-[#101B2D] border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
          <span className="font-mono font-bold text-[#22D3EE]">{incident.incident_id}</span>
          <span>·</span>
          <span>
            {incident.source === 'demo_simulation'
              ? 'Demo Simulation (Not a real emergency)'
              : 'AI-Generated Structured Briefing'}
          </span>
          {incident.persistedInFirestore && (
            <>
              <span>·</span>
              <span className="text-[#10B981]">Synced in Firestore</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1220] hover:bg-[#142238] border border-slate-700 text-xs font-medium text-[#F8FAFC] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#10B981]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copied ? 'Copied' : 'Copy Report'}
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={pdfBusy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#38dcf5] disabled:opacity-60 text-[#070B14] font-semibold text-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {pdfBusy ? 'Generating…' : 'Download PDF'}
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1220] hover:bg-[#142238] border border-slate-700 text-xs font-medium text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share Report
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1220] hover:bg-[#142238] border border-slate-700 text-xs font-medium text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Report Document */}
      <article className="bg-[#101B2D] border border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-800">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
              <span className="font-mono font-bold text-[#22D3EE]">{incident.incident_id}</span>
              <span>·</span>
              <span>{CATEGORY_LABELS[a.category]}</span>
              <span>·</span>
              <span className={`font-semibold ${uMeta.textClass}`}>{uMeta.label}</span>
              <span>·</span>
              <span className="tabular-nums">{formatShortTimestamp(incident.createdAtIso)}</span>
            </div>
            <h2 className="text-2xl font-bold text-[#F8FAFC]">Structured Incident Report</h2>
          </div>

          <div className="no-print flex items-center gap-2 shrink-0">
            <span className="text-xs text-[#94A3B8]">Status:</span>
            <select
              aria-label="Report status"
              disabled={incident.status === 'resolved'}
              value={incident.status}
              onChange={(e) => onStatusChange(incident.id, e.target.value as IncidentStatus)}
              className="bg-[#070B14] border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium text-[#F8FAFC] disabled:opacity-60"
            >
              <option value="active">Active</option>
              <option value="reviewing">Reviewing</option>
              <option value="resolved">Resolved (Final)</option>
            </select>
          </div>
        </div>

        <div className="bg-[#070B14] border border-slate-800 rounded-xl p-4 flex items-start gap-3 text-xs text-[#94A3B8]">
          <ShieldAlert className="w-4 h-4 text-[#FF8A3D] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div>
              <strong className="text-[#F8FAFC]">AI-Generated Information Notice:</strong>{' '}
              {incident.aiDisclaimer}
            </div>
            <div>
              Workflow state: <span className={sMeta.textClass}>{sMeta.label}</span> · Modalities:{' '}
              {incident.inputModalities.join(', ')}
            </div>
          </div>
        </div>

        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-[#22D3EE]">Responder Briefing</h3>
          <div className="bg-[#070B14] border border-slate-800 rounded-xl p-4 text-sm sm:text-base text-[#F8FAFC] leading-relaxed">
            {a.responder_briefing}
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <section className="md:col-span-7 space-y-2">
            <h3 className="text-xs font-semibold text-[#94A3B8]">Incident Summary</h3>
            <p className="text-sm text-[#F8FAFC] leading-relaxed">{a.summary}</p>
          </section>

          <section className="md:col-span-5 bg-[#070B14] border border-slate-800 rounded-xl p-4 space-y-2 text-xs">
            <div className="font-semibold text-[#94A3B8]">Location &amp; Scope</div>
            <div className="text-[#F8FAFC]">{a.location.address || 'No location provided'}</div>
            <div className="text-[#94A3B8]">{a.location.location_confidence}</div>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
              <span className="text-[#94A3B8]">People Affected</span>
              <span className="font-mono text-[#F8FAFC] font-semibold tabular-nums">
                {a.people_affected !== null ? a.people_affected : 'Unknown'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#94A3B8]">Coordinates</span>
              <span className="font-mono text-[#F8FAFC] tabular-nums">
                {a.location.latitude !== null && a.location.longitude !== null
                  ? `${a.location.latitude}, ${a.location.longitude}`
                  : 'Not provided'}
              </span>
            </div>
          </section>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-800/80">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-[#10B981]">
              Extracted Confirmed Information
            </h3>
            <ul className="space-y-1.5 text-sm text-[#F8FAFC]">
              {a.extracted_facts.length > 0 ? (
                a.extracted_facts.map((fact, i) => <li key={i}>• {fact}</li>)
              ) : (
                <li className="text-xs text-[#94A3B8]">No confirmed facts extracted.</li>
              )}
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-[#FF8A3D]">
              Uncertain &amp; Missing Information
            </h3>
            <ul className="space-y-1.5 text-sm text-[#94A3B8]">
              {a.uncertain_information.map((u, i) => (
                <li key={`u-${i}`}>• [Uncertain] {u}</li>
              ))}
              {a.missing_information.map((m, i) => (
                <li key={`m-${i}`}>• [Missing] {m}</li>
              ))}
              {a.uncertain_information.length === 0 && a.missing_information.length === 0 && (
                <li className="text-xs text-[#94A3B8]">None flagged.</li>
              )}
            </ul>
          </section>
        </div>

        <section className="space-y-2 pt-2 border-t border-slate-800/80">
          <h3 className="text-xs font-semibold text-[#FF8A3D]">Recommended Next Actions</h3>
          <ol className="space-y-1.5 text-sm text-[#F8FAFC]">
            {a.recommended_actions.map((act, i) => (
              <li key={i}>
                <span className="font-mono text-[#22D3EE] mr-2 tabular-nums">{i + 1}.</span>
                {act}
              </li>
            ))}
          </ol>
        </section>
      </article>
    </div>
  );
};
