import React from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Database,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { firebaseProjectInfo } from '../lib/firebase';
import type { RegionCode, SystemHealthStatus } from '../types/emergency';

interface SettingsAboutProps {
  health: SystemHealthStatus | null;
  user: User | null;
  region: RegionCode;
  onRegionChange: (r: RegionCode) => void;
  onSignIn: () => Promise<void> | void;
  onSignOut: () => Promise<void> | void;
}

export const SettingsAbout: React.FC<SettingsAboutProps> = ({
  health,
  user,
  region,
  onRegionChange,
  onSignIn,
  onSignOut,
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-3">
        <h2 className="text-xl font-bold text-[#F8FAFC]">Settings &amp; Platform Architecture</h2>
        <p className="text-sm text-[#94A3B8] leading-relaxed max-w-3xl">
          LIFEBridge AI transforms unstructured voice, text, images, and documents into structured
          emergency intelligence while preserving strict boundaries between verified facts,
          uncertainty warnings, and missing dispatcher information.
        </p>
      </div>

      {/* Live Integration Readiness */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#94A3B8]">Gemini Intelligence Engine</span>
            <KeyRound className="w-4 h-4 text-[#22D3EE]" />
          </div>
          <div className="text-sm font-semibold">
            {health?.geminiConfigured ? (
              <span className="text-[#10B981] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Configured (Server-Side)
              </span>
            ) : (
              <span className="text-[#FF8A3D]">Not Configured</span>
            )}
          </div>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            Models: <span className="font-mono text-[#F8FAFC]">{health?.model || 'gemini-4-hydrogen'}</span>{' '}
            &amp; <span className="font-mono text-[#F8FAFC]">{health?.transcriptionModel || 'gemini-3.5-transcribe'}</span>.
            Credentials are kept exclusively on the backend server via{' '}
            <code className="font-mono text-[#22D3EE]">GEMINI_API_KEY</code>.
          </p>
        </div>

        <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#94A3B8]">Firebase Firestore &amp; Auth</span>
            <Database className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <div className="text-sm font-semibold text-[#10B981] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Connected ({firebaseProjectInfo.projectId})
          </div>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            {user
              ? `Signed in as ${user.email}. Incidents sync securely to Firestore.`
              : 'Sign in with Google to persist incidents across sessions.'}
          </p>
          <div className="pt-1">
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs text-[#F8FAFC] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#22D3EE] hover:bg-[#38dcf5] text-[#070B14] font-semibold text-xs cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In with Google
              </button>
            )}
          </div>
        </div>

        <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#94A3B8]">Google Maps Resource API</span>
            <MapPin className="w-4 h-4 text-[#22D3EE]" />
          </div>
          <div className="text-sm font-semibold">
            {health?.mapsConfigured ? (
              <span className="text-[#10B981]">Configured</span>
            ) : (
              <span className="text-[#FF8A3D]">Fallback Helpline Mode</span>
            )}
          </div>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            Configure <code className="font-mono text-[#22D3EE]">VITE_GOOGLE_MAPS_API_KEY</code>{' '}
            to render live nearby hospitals. Without it, LIFEBridge AI never invents facilities.
          </p>
        </div>
      </div>

      {/* Regional Preferences & Privacy Safeguards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-[#F8FAFC]">Default Helpline Region</h3>
          <p className="text-xs text-[#94A3B8]">
            Selects primary emergency dispatch numbers across Action Plans and Resource Locator.
          </p>
          <select
            aria-label="Default emergency helpline region"
            value={region}
            onChange={(e) => onRegionChange(e.target.value as RegionCode)}
            className="w-full rounded-xl bg-[#070B14] border border-slate-800 px-3.5 py-2.5 text-sm text-[#F8FAFC]"
          >
            <option value="IN">India — ERSS 112 / Ambulance 108</option>
            <option value="US">United States — 911</option>
            <option value="EU">European Union — 112</option>
            <option value="GLOBAL">Global — 112 / 911 Guidance</option>
          </select>
        </div>

        <div className="lg:col-span-7 bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#22D3EE] text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Privacy &amp; Responsible AI Safeguards
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            <li>
              • <strong className="text-[#F8FAFC]">Server-Side AI Execution:</strong> Gemini keys
              remain strictly on the server.
            </li>
            <li>
              • <strong className="text-[#F8FAFC]">No Unnecessary Media Storage:</strong> Voice,
              images, and PDFs are analyzed in memory and never stored as raw blobs in Firestore.
            </li>
            <li>
              • <strong className="text-[#F8FAFC]">No Automated Dispatch:</strong> Briefings are
              for human review and sharing; emergency responders are never contacted automatically.
            </li>
            <li>
              • <strong className="text-[#F8FAFC]">Strict Location Honesty:</strong> Coordinates and
              street addresses are never fabricated when omitted.
            </li>
          </ul>
        </div>
      </div>

      {/* Emergency Safety Disclaimer */}
      <div className="bg-[#EF4444]/10 border border-[#EF4444]/35 rounded-xl p-5 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
          <div className="font-semibold text-[#EF4444]">Emergency Safety Disclaimer</div>
          <p className="text-[#94A3B8]">
            LIFEBridge AI is a preliminary AI intelligence tool and not a medical device or official
            emergency dispatch center. In any life-threatening emergency, immediately call{' '}
            <strong className="text-[#F8FAFC]">112</strong> (India),{' '}
            <strong className="text-[#F8FAFC]">911</strong> (US/Canada), or your local emergency
            helpline.
          </p>
        </div>
      </div>
    </div>
  );
};
