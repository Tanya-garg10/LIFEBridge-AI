import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  Cpu,
  FileText,
  Image as ImageIcon,
  MapPin,
  Mic,
  PhoneCall,
  Play,
  ShieldAlert,
  ShieldCheck,
  Type as TypeIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { BrandLogo } from './BrandLogo';

export type WorkspaceSection =
  | 'landing'
  | 'overview'
  | 'intake'
  | 'intelligence'
  | 'monitoring'
  | 'locator'
  | 'reports'
  | 'settings';

interface LandingPageProps {
  user: User | null;
  onSignIn: () => Promise<void> | void;
  onNavigate: (section: WorkspaceSection) => void;
  onRunMeerutDemo: () => void;
}

const INPUT_NODES = [
  {
    id: 'VOICE',
    label: 'VOICE',
    icon: Mic,
    color: '#FF8A3D',
    y: 44,
    sample: 'Distressed speech transcribed with uncertainty markers',
  },
  {
    id: 'IMAGE',
    label: 'IMAGE',
    icon: ImageIcon,
    color: '#22D3EE',
    y: 112,
    sample: 'Visual hazard cues extracted without false diagnosis',
  },
  {
    id: 'TEXT',
    label: 'TEXT',
    icon: TypeIcon,
    color: '#3B82F6',
    y: 180,
    sample: 'Natural distress narrative parsed into confirmed facts',
  },
  {
    id: 'LOCATION',
    label: 'LOCATION',
    icon: MapPin,
    color: '#10B981',
    y: 248,
    sample: 'User landmarks preserved verbatim, zero fabrication',
  },
  {
    id: 'DOCUMENT',
    label: 'DOCUMENT',
    icon: FileText,
    color: '#22D3EE',
    y: 316,
    sample: 'PDF medical notes & logs summarized for responders',
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: '01.',
    title: 'Capture Chaotic Signals',
    body: 'Share voice recordings, plain text, scene photos, or medical documents in one unified workspace.',
  },
  {
    step: '02.',
    title: 'Separate Fact From Gap',
    body: 'Gemini structures confirmed facts, flags unverified uncertainties, and lists critical missing details.',
  },
  {
    step: '03.',
    title: 'Protect Life-Threatening Cases',
    body: 'Incomplete details never downgrade a suspected emergency. Critical signs trigger instant 112 guidance.',
  },
  {
    step: '04.',
    title: 'Brief Responders Fast',
    body: 'Generate copy-ready dispatcher scripts, ordered next actions, and downloadable PDF incident reports.',
  },
];

const DEMO_BENCHMARKS = [
  { label: 'Input Modalities', value: '5', sub: 'Voice · Text · Image · Location · Doc' },
  { label: 'Structuring Speed', value: '< 5 s', sub: 'Demo Target Benchmark' },
  { label: 'Emergency Routing', value: '112 / 108', sub: 'India ERSS Ready' },
  { label: 'Hallucination Guard', value: 'Zero', sub: 'Strict Missing-Data Separation' },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  user,
  onSignIn,
  onNavigate,
  onRunMeerutDemo,
}) => {
  const [activeNode, setActiveNode] = useState<string>('TEXT');
  const currentNode = INPUT_NODES.find((n) => n.id === activeNode) || INPUT_NODES[2];

  return (
    <div className="min-h-screen bg-[#070B14] text-[#F8FAFC] flex flex-col">
      {/* Sticky Minimal Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#070B14]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-6">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] rounded-lg"
          >
            <BrandLogo />
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]"
          >
            <a
              href="#platform"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Platform
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <a
              href="#impact"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Impact
            </a>
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="hover:text-[#22D3EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user.displayName?.split(' ')[0] || 'Account'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="px-4 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#38dcf5] text-[#070B14] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
            >
              Launch Command Center
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Full-Screen Hero */}
        <section
          id="hero"
          className="relative overflow-hidden bg-command-grid border-b border-slate-800/60"
        >
          {/* Subtle atmospheric radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/4 w-[520px] h-[520px] rounded-full bg-[#3B82F6]/10 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-1/5 w-[440px] h-[440px] rounded-full bg-[#22D3EE]/8 blur-[120px]"
          />

          <div className="relative max-w-7xl mx-auto px-6 py-14 lg:py-20 min-h-[calc(100vh-68px)] flex flex-col justify-center">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Copy */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 space-y-6"
              >
                <div className="text-xs font-medium tracking-wide text-[#22D3EE]">
                  From Human Distress to Intelligent Action · Societal Benefit Track
                </div>

                <h1 className="font-bold tracking-tight text-[#F8FAFC] text-[clamp(2.35rem,4.4vw,3.75rem)] leading-[1.06] max-w-2xl">
                  When Every Second Matters, Intelligence Connects Lives.
                </h1>

                <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-xl">
                  Transform chaotic emergency information into intelligent, structured and
                  actionable response.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('intake')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FF8A3D] hover:bg-[#ff9b57] text-[#070B14] font-semibold text-sm transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-[#FF8A3D]/15"
                  >
                    Report an Emergency
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('overview')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#101B2D] hover:bg-[#142238] border border-[#22D3EE]/35 text-[#F8FAFC] font-semibold text-sm transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Explore Intelligence
                  </button>
                </div>

                <div className="pt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5 text-[#F8FAFC]">
                    <PhoneCall className="w-3.5 h-3.5 text-[#FF8A3D]" />
                    Active emergency in India? Dial <strong>112</strong> immediately.
                  </span>
                  <button
                    type="button"
                    onClick={onRunMeerutDemo}
                    className="inline-flex items-center gap-1.5 text-[#22D3EE] hover:text-[#67e8f9] underline underline-offset-4 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    Preview Meerut Medical Demo
                  </button>
                </div>
              </motion.div>

              {/* Right: Original Animated AI Emergency Intelligence Visualization */}
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                className="lg:col-span-6"
              >
                <div className="relative rounded-2xl p-[1px] animated-border-glow shadow-2xl">
                  <div className="relative rounded-2xl bg-[#0B1220] p-5 sm:p-6 overflow-hidden">
                    <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                      <span className="text-xs font-medium text-[#22D3EE]">
                        Multimodal Signal Convergence · Live Concept View
                      </span>
                      <span className="font-mono text-[11px] text-[#94A3B8]">
                        GEMINI ENGINE
                      </span>
                    </div>

                    {/* Interactive Convergence Diagram */}
                    <div className="relative mt-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                      {/* Input Nodes Column */}
                      <div className="sm:col-span-4 space-y-2.5 z-10">
                        {INPUT_NODES.map((node) => {
                          const Icon = node.icon;
                          const isSelected = activeNode === node.id;
                          return (
                            <button
                              key={node.id}
                              type="button"
                              onClick={() => setActiveNode(node.id)}
                              onMouseEnter={() => setActiveNode(node.id)}
                              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-[#142238] border-[#22D3EE]/50 text-[#F8FAFC]'
                                  : 'bg-[#101B2D]/80 border-slate-800 text-[#94A3B8] hover:border-slate-700 hover:text-[#F8FAFC]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide">
                                <Icon
                                  className="w-3.5 h-3.5 shrink-0"
                                  style={{ color: node.color }}
                                />
                                {node.label}
                              </span>
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: isSelected ? node.color : '#334155',
                                }}
                              />
                            </button>
                          );
                        })}
                      </div>

                      {/* Animated SVG Signal Pulses + Central Intelligence Node */}
                      <div className="hidden sm:flex sm:col-span-3 relative h-[320px] items-center justify-center">
                        <svg
                          viewBox="0 0 180 340"
                          className="absolute inset-0 w-full h-full"
                          fill="none"
                          aria-hidden="true"
                        >
                          {INPUT_NODES.map((node, idx) => {
                            const isSelected = activeNode === node.id;
                            const d = `M 0 ${node.y} C 55 ${node.y}, 50 170, 90 170`;
                            return (
                              <g key={node.id}>
                                <path
                                  d={d}
                                  stroke={isSelected ? node.color : '#1E293B'}
                                  strokeOpacity={isSelected ? 0.85 : 0.7}
                                  strokeWidth={isSelected ? 2 : 1.2}
                                />
                                <motion.circle
                                  r={isSelected ? 3.5 : 2.2}
                                  fill={node.color}
                                  initial={{ offsetDistance: '0%' }}
                                  animate={{
                                    cx: [6, 48, 90],
                                    cy: [node.y, (node.y + 170) / 2, 170],
                                    opacity: [0, 1, 0],
                                  }}
                                  transition={{
                                    duration: 2.2,
                                    repeat: Infinity,
                                    delay: idx * 0.35,
                                    ease: 'easeInOut',
                                  }}
                                />
                              </g>
                            );
                          })}
                          {/* Output line from central node to response card */}
                          <path
                            d="M 90 170 L 180 170"
                            stroke="#22D3EE"
                            strokeOpacity="0.55"
                            strokeWidth="1.8"
                          />
                          <motion.circle
                            r="3.2"
                            fill="#22D3EE"
                            animate={{ cx: [94, 176], opacity: [0, 1, 0] }}
                            transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                            cy="170"
                          />
                        </svg>

                        {/* Central Glowing Intelligence Node */}
                        <div className="relative z-10 flex flex-col items-center justify-center">
                          <motion.div
                            animate={{ scale: [1, 1.07, 1] }}
                            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                            className="w-16 h-16 rounded-2xl bg-[#142238] border border-[#22D3EE]/60 shadow-[0_0_32px_rgba(34,211,238,0.28)] flex items-center justify-center"
                          >
                            <Cpu className="w-7 h-7 text-[#22D3EE]" />
                          </motion.div>
                          <span className="mt-2 font-mono text-[10px] tracking-wider text-[#22D3EE] bg-[#070B14]/90 px-2 py-0.5 rounded">
                            LIFEBRIDGE AI
                          </span>
                        </div>
                      </div>

                      {/* Converged Structured Emergency Response Card */}
                      <div className="sm:col-span-5 z-10">
                        <div className="bg-[#101B2D] border border-slate-700/80 rounded-xl p-4 space-y-3.5 shadow-xl">
                          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
                            <span className="font-mono text-[11px] font-semibold text-[#EF4444]">
                              CRITICAL · MEDICAL
                            </span>
                            <span className="font-mono text-[11px] text-[#94A3B8]">
                              DEMO PREVIEW
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-xs font-semibold text-[#F8FAFC]">
                              Structured Emergency Briefing
                            </div>
                            <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                              Sudden collapse at home; reduced responsiveness near Main Market,
                              Meerut, UP. Immediate EMS dispatch advised.
                            </p>
                          </div>

                          <div className="bg-[#0B1220] border border-slate-800 rounded-lg p-2.5 space-y-1.5 text-[11px]">
                            <div className="flex items-center justify-between">
                              <span className="text-[#94A3B8]">Active Signal</span>
                              <span className="font-mono text-[#22D3EE]">{currentNode.label}</span>
                            </div>
                            <div className="text-[#F8FAFC] leading-snug">{currentNode.sample}</div>
                          </div>

                          <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#FF8A3D] font-semibold">
                              Action: Call 112 Now
                            </span>
                            <button
                              type="button"
                              onClick={onRunMeerutDemo}
                              className="text-[#22D3EE] hover:underline font-medium cursor-pointer"
                            >
                              Inspect →
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Platform Capabilities Section */}
        <section id="platform" className="max-w-7xl mx-auto px-6 py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-semibold text-[#22D3EE]">
                Platform Architecture
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
                Built for calm clarity when callers are in panic.
              </h2>
            </div>
            <div className="text-xs text-[#94A3B8]">
              Demo Data · Sample platform capability metrics
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {DEMO_BENCHMARKS.map((item) => (
              <div
                key={item.label}
                className="bg-[#101B2D] border border-slate-800/90 rounded-xl p-5 hover:border-[#22D3EE]/35 transition-colors"
              >
                <div className="text-xs text-[#94A3B8]">{item.label}</div>
                <div className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-2 tabular-nums">
                  {item.value}
                </div>
                <div className="text-xs text-[#22D3EE] mt-1">{item.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-4">
              <div className="text-xs font-medium text-[#22D3EE]">Multimodal Triage</div>
              <h3 className="text-xl font-semibold text-[#F8FAFC]">
                Unified Voice, Vision, Document & Text Intelligence
              </h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed max-w-2xl">
                Instead of forcing distressed families through multi-page forms, LIFEBridge AI
                accepts natural voice notes, photos, PDFs, or fragmented sentences and turns them
                into structured JSON briefings backed by server-side Gemini processing.
              </p>
            </div>

            <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-4">
              <ShieldAlert className="w-6 h-6 text-[#EF4444]" />
              <h3 className="text-xl font-semibold text-[#F8FAFC]">
                Zero-Downgrade Safety
              </h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Incomplete addresses or unconfirmed vitals never downgrade life-threatening
                symptoms. Suspect collapse or airway distress always surfaces immediate 112 action.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="bg-[#0B1220] border-y border-slate-800/70 py-20"
        >
          <div className="max-w-7xl mx-auto px-6 space-y-10">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-semibold text-[#22D3EE]">Workflow</div>
              <h2 className="text-3xl font-bold tracking-tight text-[#F8FAFC]">
                How distress becomes coordinated response
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-3 hover:border-[#3B82F6]/45 transition-colors"
                >
                  <div className="font-mono text-sm font-semibold text-[#22D3EE] tabular-nums">
                    {item.step}
                  </div>
                  <h3 className="text-lg font-semibold text-[#F8FAFC]">{item.title}</h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Impact Section */}
        <section id="impact" className="max-w-7xl mx-auto px-6 py-20">
          <div className="bg-[#101B2D] border border-slate-800 rounded-2xl p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#10B981]">
                <ShieldCheck className="w-4 h-4" />
                Societal Impact Track
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
                Built for real families in critical moments.
              </h2>
              <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                Test the built-in demonstration scenario: a sudden collapse at home near the main
                market in Meerut, Uttar Pradesh. See how LIFEBridge AI avoids fabricating street
                numbers, flags critical urgency, and prioritizes India’s 112 helpline immediately.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onRunMeerutDemo}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22D3EE] hover:bg-[#38dcf5] text-[#070B14] font-semibold text-sm transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Launch Meerut Demo Scenario
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('intake')}
                  className="px-5 py-2.5 rounded-xl bg-[#142238] hover:bg-[#1a2d4a] border border-slate-700 text-[#F8FAFC] font-medium text-sm transition-colors cursor-pointer"
                >
                  Open Smart Intake
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#070B14] border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="text-xs font-semibold text-[#FF8A3D]">
                Sample Input · Meerut Scenario
              </div>
              <p className="text-sm text-[#F8FAFC] italic leading-relaxed">
                “My father suddenly collapsed at home. He is not responding properly. We are near
                the main market in Meerut, Uttar Pradesh. We need emergency help.”
              </p>
              <div className="pt-2 border-t border-slate-800 text-xs text-[#94A3B8]">
                Demo simulation clearly labeled in workspace; never treated as a live dispatch.
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/70 bg-[#070B14]">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <div>
            <span className="font-semibold text-[#F8FAFC]">LIFEBridge AI</span> — Preliminary AI
            emergency intelligence platform. Always call 112 (India) or 911 in real emergencies.
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="hover:text-[#F8FAFC] cursor-pointer"
            >
              Command Center
            </button>
            <button
              type="button"
              onClick={() => onNavigate('intake')}
              className="hover:text-[#F8FAFC] cursor-pointer"
            >
              Emergency Intake
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hover:text-[#F8FAFC] cursor-pointer"
            >
              Safety & Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
