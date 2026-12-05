import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  HelpCircle,
  MapPin,
  Mic,
  PhoneCall,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type { IncidentRecord } from '../types/emergency';
import type { WorkspaceSection } from './LandingPage';
import { useToast } from './ToastProvider';
import { CATEGORY_LABELS, URGENCY_META, formatShortTimestamp } from './UrgencyUtils';

interface RiskAndActionViewProps {
  incident: IncidentRecord | null;
  onNavigate: (section: WorkspaceSection) => void;
}

export const RiskAndActionView: React.FC<RiskAndActionViewProps> = ({
  incident,
  onNavigate,
}) => {
  const { pushToast } = useToast();
  const [checkedActions, setCheckedActions] = useState<Record<number, boolean>>({});
  const [copiedBriefing, setCopiedBriefing] = useState(false);

  if (!incident) {
    return (
      <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-12 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-[#22D3EE] mx-auto" />
        <h2 className="text-xl font-semibold text-[#F8FAFC]">No Incident Selected</h2>
        <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
          Submit a report in Emergency Intake or select an incident from Monitoring to view
          structured intelligence results.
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
  const isCritical = a.urgency === 'critical' || a.is_life_threatening_suspected;

  const toggleAction = (idx: number) => {
    setCheckedActions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopyBriefing = async () => {
    try {
      await navigator.clipboard.writeText(a.responder_briefing);
      setCopiedBriefing(true);
      pushToast({
        tone: 'success',
        title: 'Responder Briefing Copied',
        description: `Briefing for ${incident.incident_id} copied to clipboard.`,
      });
      window.setTimeout(() => setCopiedBriefing(false), 2000);
    } catch {
      pushToast({
        tone: 'error',
        title: 'Clipboard Unavailable',
        description: 'Copy failed—use Reports to download PDF instead.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Incident ID & Timestamp */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#101B2D] border border-slate-800 rounded-xl px-5 py-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-mono text-sm font-bold text-[#22D3EE]">
            {incident.incident_id}
          </span>
          <span className="text-[#94A3B8]">·</span>
          <span className="text-[#94A3B8] tabular-nums">
            {formatShortTimestamp(incident.createdAtIso)}
          </span>
          <span className="text-[#94A3B8]">·</span>
          <span
            className={
              incident.source === 'demo_simulation'
                ? 'text-[#FF8A3D] font-semibold'
                : 'text-[#10B981] font-medium'
            }
          >
            {incident.source === 'demo_simulation'
              ? 'Demo Simulation (Not a real emergency)'
              : 'Gemini Intelligence Analysis'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('locator')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1220] hover:bg-[#142238] border border-slate-700 text-xs font-medium text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#22D3EE]" />
            Resource Locator
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#38dcf5] text-[#070B14] font-semibold text-xs transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Export Report
          </button>
        </div>
      </div>

      {/* Prominent Priority Card */}
      <div
        className={`rounded-xl p-6 border ${
          isCritical
            ? 'bg-gradient-to-br from-[#EF4444]/15 via-[#101B2D] to-[#101B2D] border-[#EF4444]/50'
            : `bg-[#101B2D] ${uMeta.borderClass}`
        } space-y-5`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className={`w-5 h-5 ${uMeta.textClass}`} />
              <span className={`font-mono text-sm font-bold tracking-wider ${uMeta.textClass}`}>
                {uMeta.shortLabel} PRIORITY
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
              {isCritical
                ? 'Suspected Life-Threatening Emergency — Contact Dispatch Immediately'
                : `${uMeta.label} Assessment`}
            </h2>
          </div>

          <div className="bg-[#070B14] border border-[#EF4444]/40 rounded-xl px-4 py-3 flex items-center gap-3 shrink-0">
            <PhoneCall className="w-5 h-5 text-[#EF4444] shrink-0" />
            <div>
              <div className="text-[11px] text-[#94A3B8]">India Unified Emergency</div>
              <div className="font-mono text-lg font-bold text-[#F8FAFC] tabular-nums">
                CALL 112 <span className="text-xs font-normal text-[#94A3B8]">(EMS 108)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-slate-800/80">
          <div className="lg:col-span-7 space-y-2">
            <div className="text-xs font-semibold text-[#94A3B8]">Priority Explanation</div>
            <ul className="space-y-1.5 text-sm text-[#F8FAFC]">
              {a.urgency_reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0`} style={{ backgroundColor: uMeta.hex }} />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 space-y-2">
            <div className="text-xs font-semibold text-[#94A3B8]">Risk Indicators</div>
            <ul className="space-y-1.5 text-sm text-[#F8FAFC]">
              {a.risk_indicators.length > 0 ? (
                a.risk_indicators.map((ind, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#FF8A3D] shrink-0 mt-0.5" />
                    <span>{ind}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-[#94A3B8]">No additional hazard flags recorded.</li>
              )}
            </ul>
          </div>
        </div>

        <div className="text-xs text-[#94A3B8] bg-[#0B1220] border border-slate-800 rounded-lg px-3.5 py-2.5">
          <strong className="text-[#F8FAFC]">AI Assessment Notice:</strong> {incident.aiDisclaimer}
        </div>
      </div>

      {/* Responder Briefing Card with Copy */}
      <div className="bg-[#101B2D] border border-[#22D3EE]/30 rounded-xl p-6 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">Responder Briefing Card</h3>
            <p className="text-xs text-[#94A3B8]">
              Concise structured summary ready to read or send to emergency dispatchers
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyBriefing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#142238] hover:bg-[#1a2c48] border border-[#22D3EE]/35 text-xs font-semibold text-[#22D3EE] transition-colors cursor-pointer shrink-0"
          >
            {copiedBriefing ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#10B981]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Briefing
              </>
            )}
          </button>
        </div>
        <p className="bg-[#070B14] border border-slate-800 rounded-xl p-4 text-sm text-[#F8FAFC] leading-relaxed">
          {a.responder_briefing}
        </p>
      </div>

      {/* Core Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="md:col-span-2 bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-semibold text-[#94A3B8]">Incident Summary</div>
          <p className="text-sm text-[#F8FAFC] leading-relaxed">{a.summary}</p>
        </div>

        <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-semibold text-[#94A3B8]">Incident Category</div>
          <div className="text-lg font-semibold text-[#22D3EE]">
            {CATEGORY_LABELS[a.category]}
          </div>
          <div className="text-xs text-[#94A3B8]">
            Inputs: {incident.inputModalities.join(' · ')}
          </div>
        </div>

        <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#94A3B8]">
            <span>People Affected</span>
            <Users className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <div className="text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {a.people_affected !== null ? a.people_affected : 'Unknown'}
          </div>
          <div className="text-xs text-[#94A3B8]">Extracted strictly from report</div>
        </div>
      </div>

      {/* Location + Facts + Missing + Uncertainty Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#F8FAFC]">Location</h3>
            <MapPin className="w-4 h-4 text-[#22D3EE]" />
          </div>
          <div className="bg-[#070B14] border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="text-sm font-medium text-[#F8FAFC]">
              {a.location.address || 'Not provided'}
            </div>
            <div className="text-xs text-[#94A3B8]">{a.location.location_confidence}</div>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
              <span className="text-[#94A3B8]">Coordinates</span>
              <span className="font-mono text-[#F8FAFC] tabular-nums">
                {a.location.latitude !== null && a.location.longitude !== null
                  ? `${a.location.latitude}, ${a.location.longitude}`
                  : 'Unverified / Null'}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Extracted Facts */}
          <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="text-xs font-semibold text-[#10B981]">Extracted Facts</div>
            <ul className="space-y-2 text-xs text-[#F8FAFC] leading-relaxed">
              {a.extracted_facts.length > 0 ? (
                a.extracted_facts.map((fact, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{fact}</span>
                  </li>
                ))
              ) : (
                <li className="text-[#94A3B8]">No confirmed facts extracted.</li>
              )}
            </ul>
          </div>

          {/* Missing Information */}
          <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="text-xs font-semibold text-[#22D3EE]">Missing Information</div>
            <ul className="space-y-2 text-xs text-[#F8FAFC] leading-relaxed">
              {a.missing_information.length > 0 ? (
                a.missing_information.map((miss, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <HelpCircle className="w-3.5 h-3.5 text-[#22D3EE] shrink-0 mt-0.5" />
                    <span>{miss}</span>
                  </li>
                ))
              ) : (
                <li className="text-[#94A3B8]">No critical gaps flagged.</li>
              )}
            </ul>
          </div>

          {/* Uncertainty Indicators */}
          <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="text-xs font-semibold text-[#FF8A3D]">Uncertainty Indicators</div>
            <ul className="space-y-2 text-xs text-[#F8FAFC] leading-relaxed">
              {a.uncertain_information.length > 0 ? (
                a.uncertain_information.map((unc, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#FF8A3D] shrink-0 mt-0.5" />
                    <span>{unc}</span>
                  </li>
                ))
              ) : (
                <li className="text-[#94A3B8]">No uncertain assumptions flagged.</li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* Multimodal Evidence Observations (if applicable) */}
      {(a.audio_transcript.text ||
        a.audio_transcript.uncertainty_notes.length > 0 ||
        a.image_observations.observations.length > 0 ||
        a.document_highlights.length > 0) && (
        <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-[#F8FAFC]">Multimodal Signal Evidence</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {(a.audio_transcript.text || a.audio_transcript.uncertainty_notes.length > 0) && (
              <div className="bg-[#070B14] border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="inline-flex items-center gap-1.5 font-semibold text-[#FF8A3D]">
                  <Mic className="w-3.5 h-3.5" />
                  Voice Transcript
                </div>
                {a.audio_transcript.text && (
                  <p className="text-[#F8FAFC] italic">“{a.audio_transcript.text}”</p>
                )}
                {a.audio_transcript.uncertainty_notes.map((n, i) => (
                  <p key={i} className="text-[#94A3B8]">
                    • {n}
                  </p>
                ))}
              </div>
            )}

            {a.image_observations.observations.length > 0 && (
              <div className="bg-[#070B14] border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="font-semibold text-[#22D3EE]">Image Observations</div>
                {a.image_observations.observations.map((obs, i) => (
                  <p key={i} className="text-[#F8FAFC]">
                    • {obs}
                  </p>
                ))}
                {a.image_observations.caveats.map((c, i) => (
                  <p key={i} className="text-[#94A3B8]">
                    Caveat: {c}
                  </p>
                ))}
              </div>
            )}

            {a.document_highlights.length > 0 && (
              <div className="bg-[#070B14] border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="font-semibold text-[#10B981]">Document Highlights</div>
                {a.document_highlights.map((h, i) => (
                  <p key={i} className="text-[#F8FAFC]">
                    • {h}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dedicated Section: Recommended Next Actions + Emergency Contacts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-[#F8FAFC]">Recommended Next Actions</h3>
              <p className="text-xs text-[#94A3B8]">
                Ordered visual checklist — mark off completed steps while waiting for responders
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {a.recommended_actions.map((action, idx) => {
              const checked = Boolean(checkedActions[idx]);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleAction(idx)}
                  className={`w-full text-left flex items-start gap-3.5 p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[#10B981]/10 border-[#10B981]/35 text-[#94A3B8]'
                      : 'bg-[#070B14] border-slate-800 hover:border-[#22D3EE]/40 text-[#F8FAFC]'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-6 h-6 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                      checked
                        ? 'bg-[#10B981] text-[#070B14]'
                        : 'bg-[#142238] text-[#22D3EE] border border-[#22D3EE]/30'
                    }`}
                  >
                    {checked ? <Check className="w-3.5 h-3.5" /> : String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className={`text-sm leading-relaxed ${checked ? 'line-through' : ''}`}>
                    {action}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Emergency Contact Section with India 112 */}
        <div className="lg:col-span-5 bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-lg font-semibold text-[#F8FAFC]">Emergency Contacts</h3>
            <p className="text-xs text-[#94A3B8]">
              Always prioritize voice contact with local emergency dispatchers
            </p>
          </div>

          <div className="bg-[#EF4444]/12 border border-[#EF4444]/40 rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#EF4444]">
                India Unified Emergency Helpline
              </div>
              <div className="text-2xl font-bold text-[#F8FAFC] font-mono tabular-nums mt-0.5">
                112
              </div>
              <div className="text-xs text-[#94A3B8] mt-0.5">
                Police · Fire · Ambulance (24x7 National Dispatch)
              </div>
            </div>
            <PhoneCall className="w-7 h-7 text-[#EF4444] shrink-0" />
          </div>

          <div className="space-y-2.5">
            {a.who_to_contact.map((contact, idx) => (
              <div
                key={idx}
                className="bg-[#070B14] border border-slate-800 rounded-xl p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F8FAFC]">{contact.service}</span>
                  <span className="font-mono text-sm font-bold text-[#FF8A3D] tabular-nums">
                    {contact.number}
                  </span>
                </div>
                <div className="text-xs text-[#94A3B8]">
                  {contact.priority} · {contact.reason}
                </div>
              </div>
            ))}
          </div>

          {a.what_to_communicate.length > 0 && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-[#22D3EE]">
                What to Tell the Dispatcher
              </div>
              <ul className="space-y-1.5 text-xs text-[#94A3B8] leading-relaxed">
                {a.what_to_communicate.map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
