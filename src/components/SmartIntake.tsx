import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  FileText,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Mic,
  PhoneCall,
  Play,
  Square,
  Trash2,
  Type as TypeIcon,
  Upload,
} from 'lucide-react';
import { apiErrorToAppError, getUserErrorMessage, handleError } from '../lib/errorHandler';
import { AI_TRIBUTE_DISCLAIMER, MEERUT_SAMPLE_PROMPT } from '../data/demoData';
import type {
  EmergencyAnalysisResult,
  IncidentRecord,
  IntakeModality,
  RegionCode,
} from '../types/emergency';
import { useToast } from './ToastProvider';

interface SmartIntakeProps {
  region: RegionCode;
  geminiConfigured: boolean;
  initialSampleText?: string;
  onAnalysisComplete: (record: IncidentRecord) => Promise<void> | void;
  onRunBuiltInDemo: () => void;
}

type IntakeFocusMode = 'text' | 'voice' | 'image' | 'document';

const PROCESSING_STEPS = [
  { num: '01', label: 'Understanding input' },
  { num: '02', label: 'Extracting information' },
  { num: '03', label: 'Assessing urgency' },
  { num: '04', label: 'Structuring incident' },
  { num: '05', label: 'Preparing response' },
];

const SUPPORTED_DOC_EXTENSIONS = ['.pdf', '.txt', '.md', '.csv', '.json', '.log'];
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const WAVEFORM_BARS = 24;

export const SmartIntake: React.FC<SmartIntakeProps> = ({
  region,
  geminiConfigured,
  initialSampleText,
  onAnalysisComplete,
  onRunBuiltInDemo,
}) => {
  const { pushToast } = useToast();
  const [activeMode, setActiveMode] = useState<IntakeFocusMode>('text');

  const [narrative, setNarrative] = useState(initialSampleText || '');
  const [locationHint, setLocationHint] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  // Voice recording & real AudioContext waveform levels
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [waveLevels, setWaveLevels] = useState<number[]>(
    Array.from({ length: WAVEFORM_BARS }, () => 14)
  );
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Image state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState('');

  // Document state
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docError, setDocError] = useState('');

  // Processing state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [submitError, setSubmitError] = useState<{ message: string; code?: string } | null>(null);

  useEffect(() => {
    if (initialSampleText) {
      setNarrative(initialSampleText);
    }
  }, [initialSampleText]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [audioPreviewUrl, imagePreviewUrl]);

  useEffect(() => {
    if (!isSubmitting) {
      setStageIndex(0);
      return;
    }
    const id = window.setInterval(() => {
      setStageIndex((prev) => (prev < PROCESSING_STEPS.length - 1 ? prev + 1 : prev));
    }, 1150);
    return () => window.clearInterval(id);
  }, [isSubmitting]);

  const handleLoadMeerutSample = () => {
    setNarrative(MEERUT_SAMPLE_PROMPT);
    setLocationHint('');
    setCoords(null);
    setSubmitError(null);
    setActiveMode('text');
    pushToast({
      tone: 'info',
      title: 'Meerut Sample Loaded',
      description: 'Review the emergency narrative and submit to analyze with Gemini.',
    });
  };

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Browser geolocation is unavailable on this device.');
      return;
    }
    setGpsStatus('Requesting device coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat, lng });
        setGpsStatus(`Captured GPS: ${lat}, ${lng}`);
        pushToast({
          tone: 'success',
          title: 'Device Coordinates Attached',
          description: `${lat}, ${lng} added strictly for this incident.`,
        });
      },
      (err) => {
        setGpsStatus(`Location unavailable (${err.message}). Type your area or landmark instead.`);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const startRecording = async () => {
    setAudioError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setAudioError('Audio recording is not supported in this browser. Upload an audio file instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      // Web Audio Analyser for real live waveform
      try {
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const updateBars = () => {
          analyser.getByteFrequencyData(dataArray);
          const nextBars = Array.from({ length: WAVEFORM_BARS }, (_, i) => {
            const val = dataArray[i % dataArray.length] || 0;
            return Math.max(12, Math.min(100, Math.round((val / 255) * 100)));
          });
          setWaveLevels(nextBars);
          animFrameRef.current = requestAnimationFrame(updateBars);
        };
        updateBars();
      } catch {
        // Ignore visualizer failure if AudioContext blocked
      }

      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
          audioCtxRef.current.close().catch(() => {});
        }
        setWaveLevels(Array.from({ length: WAVEFORM_BARS }, () => 14));

        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mime });
        const ext = mime.includes('mp4') ? 'm4a' : 'webm';
        const recordedFile = new File([blob], `voice-emergency-${Date.now()}.${ext}`, {
          type: mime,
        });
        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
        setAudioFile(recordedFile);
        setAudioPreviewUrl(URL.createObjectURL(blob));
        pushToast({
          tone: 'success',
          title: 'Voice Recording Captured',
          description: 'Ready for Gemini transcription and emergency structuring.',
        });
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      setAudioError(
        err instanceof Error
          ? `Microphone unavailable (${err.message}). Upload an audio file instead.`
          : 'Unable to access microphone.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleAudioFileUpload = (file: File | undefined) => {
    setAudioError('');
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setAudioError('Audio file exceeds 12 MB limit.');
      return;
    }
    if (!file.type.startsWith('audio/')) {
      setAudioError(`Unsupported audio file (${file.type || file.name}). Use WEBM, WAV, MP3, OGG, or M4A.`);
      return;
    }
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioFile(file);
    setAudioPreviewUrl(URL.createObjectURL(file));
    pushToast({ tone: 'success', title: 'Audio Attached', description: file.name });
  };

  const handleImageSelect = (file: File | undefined) => {
    setImageError('');
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setImageError('Image exceeds 12 MB limit.');
      return;
    }
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setImageError(`Unsupported image format (${file.type || file.name}). Use JPEG, PNG, WEBP, or GIF.`);
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    pushToast({ tone: 'success', title: 'Scene Image Validated', description: file.name });
  };

  const handleDocSelect = (file: File | undefined) => {
    setDocError('');
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setDocError('Document exceeds 12 MB limit.');
      return;
    }
    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = SUPPORTED_DOC_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const allowedMimes = [
      'application/pdf',
      'text/plain',
      'text/markdown',
      'text/csv',
      'application/json',
    ];
    if (!allowedMimes.includes(file.type) && !hasAllowedExt) {
      const msg = `Unsupported file "${file.name}". Supported: PDF, TXT, MD, CSV, JSON, LOG.`;
      setDocError(msg);
      pushToast({ tone: 'error', title: 'Unsupported Document', description: msg });
      return;
    }
    setDocFile(file);
    pushToast({ tone: 'success', title: 'Document Attached', description: file.name });
  };

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60).toString().padStart(2, '0');
    const rem = (secs % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!narrative.trim() && !audioFile && !imageFile && !docFile) {
      setSubmitError({
        message: 'Provide a description or attach a voice clip, image, or document.',
      });
      return;
    }

    if (!consentAccepted) {
      setSubmitError({
        message: 'Confirm the safety & processing consent checkbox before running Gemini analysis.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('text', narrative.trim());
      formData.append('regionHint', region);
      if (locationHint.trim()) formData.append('userLocationHint', locationHint.trim());
      if (coords) {
        formData.append('latitude', String(coords.lat));
        formData.append('longitude', String(coords.lng));
      }
      if (audioFile) formData.append('audio', audioFile);
      if (imageFile) formData.append('image', imageFile);
      if (docFile) formData.append('document', docFile);

      const res = await fetch('/api/analyze-emergency', {
        method: 'POST',
        body: formData,
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        const appError = apiErrorToAppError(res.status, payload);
        setSubmitError({
          message: appError.message,
          code: appError.code,
        });
        pushToast({
          tone: 'error',
          title: 'Analysis Failed',
          description: appError.message,
        });
        return;
      }

      const analysis: EmergencyAnalysisResult = payload.analysis;
      const usedModalities: IntakeModality[] = [];
      if (narrative.trim()) usedModalities.push('text');
      if (audioFile) usedModalities.push('voice');
      if (imageFile) usedModalities.push('image');
      if (docFile) usedModalities.push('document');

      const nowIso = new Date().toISOString();
      const record: IncidentRecord = {
        id: analysis.incident_id,
        incident_id: analysis.incident_id,
        source: 'live_ai',
        status: 'active',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        inputModalities: usedModalities.length > 0 ? usedModalities : ['text'],
        rawNarrativeExcerpt: narrative.trim().slice(0, 1800) || '(Multimodal submission)',
        aiDisclaimer: AI_TRIBUTE_DISCLAIMER,
        analysis,
      };

      pushToast({
        tone: 'success',
        title: `Structured Briefing Ready (${analysis.incident_id})`,
        description: `Priority classified as ${analysis.urgency.toUpperCase()}.`,
      });
      await onAnalysisComplete(record);
    } catch (err) {
      const appError = handleError(err, 'analyze-emergency');
      setSubmitError({ message: getUserErrorMessage(appError) });
      pushToast({
        tone: 'error',
        title: 'Analysis Failed',
        description: getUserErrorMessage(appError),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const modeCards: Array<{
    id: IntakeFocusMode;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
    activeStatus: string | null;
  }> = [
    {
      id: 'text',
      title: 'Text Description',
      subtitle: 'Natural narrative & landmarks',
      icon: TypeIcon,
      accent: 'text-[#3B82F6]',
      activeStatus: narrative.trim() ? `${narrative.trim().length} chars` : null,
    },
    {
      id: 'voice',
      title: 'Voice Input',
      subtitle: 'Live mic waveform or upload',
      icon: Mic,
      accent: 'text-[#FF8A3D]',
      activeStatus: isRecording
        ? `Recording ${formatDuration(recordingSeconds)}`
        : audioFile
          ? 'Audio attached'
          : null,
    },
    {
      id: 'image',
      title: 'Upload Image',
      subtitle: 'Scene photo hazard cues',
      icon: ImageIcon,
      accent: 'text-[#22D3EE]',
      activeStatus: imageFile ? 'Image validated' : null,
    },
    {
      id: 'document',
      title: 'Upload Document',
      subtitle: 'PDF, TXT, CSV, or MD logs',
      icon: FileText,
      accent: 'text-[#10B981]',
      activeStatus: docFile ? 'Document ready' : null,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Immersive Intake Header + Urgent Helpline Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            Tell us what happened.
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Describe the situation naturally. LIFEBridge AI will organize the information.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleLoadMeerutSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#101B2D] hover:bg-[#142238] border border-[#22D3EE]/35 text-xs font-semibold text-[#22D3EE] transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Load Meerut Demo Narrative
          </button>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/35 text-xs text-[#F8FAFC]">
            <PhoneCall className="w-3.5 h-3.5 text-[#EF4444]" />
            <span>
              Life-threatening? Call <strong className="text-[#EF4444]">112</strong> now
            </span>
          </div>
        </div>
      </div>

      {!geminiConfigured && (
        <div className="bg-[#101B2D] border border-[#FF8A3D]/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#F8FAFC]">
            <strong className="text-[#FF8A3D]">Gemini API Key Not Configured:</strong> Configure{' '}
            <code className="font-mono text-[#22D3EE]">GEMINI_API_KEY</code> in Settings &gt;
            Secrets for live analysis, or preview the built-in demonstration scenario.
          </div>
          <button
            type="button"
            onClick={onRunBuiltInDemo}
            className="px-3.5 py-2 rounded-lg bg-[#FF8A3D] hover:bg-[#ff9b57] text-[#070B14] font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            Inspect Built-in Demo
          </button>
        </div>
      )}

      {/* Four Input Mode Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {modeCards.map((card) => {
          const Icon = card.icon;
          const isSelected = activeMode === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveMode(card.id)}
              className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#142238] border-[#22D3EE]/60 shadow-[0_0_24px_rgba(34,211,238,0.08)]'
                  : 'bg-[#101B2D] border-slate-800 hover:border-slate-700 hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className={`w-5 h-5 ${card.accent}`} />
                {card.activeStatus && (
                  <span className="font-mono text-[11px] text-[#22D3EE]">
                    {card.activeStatus}
                  </span>
                )}
              </div>
              <div className="mt-3 text-sm font-semibold text-[#F8FAFC]">{card.title}</div>
              <div className="text-xs text-[#94A3B8] mt-0.5">{card.subtitle}</div>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Primary Active Workspace (Text or Voice) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Text Description Card */}
            <div
              className={`bg-[#101B2D] rounded-xl p-6 space-y-4 border transition-colors ${
                activeMode === 'text' ? 'border-[#22D3EE]/50' : 'border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <TypeIcon className="w-4 h-4 text-[#3B82F6]" />
                  <h3 className="text-base font-semibold text-[#F8FAFC]">Text Description</h3>
                </div>
                <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                  {narrative.length} / 8000
                </span>
              </div>

              <textarea
                aria-label="Emergency narrative"
                rows={6}
                maxLength={8000}
                value={narrative}
                onFocus={() => setActiveMode('text')}
                onChange={(e) => setNarrative(e.target.value)}
                placeholder="Describe the emergency in your own words..."
                className="w-full rounded-xl bg-[#070B14] border border-slate-800 focus:border-[#22D3EE] focus:outline-none p-4 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/60 leading-relaxed resize-y"
              />

              <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="intake-location" className="text-xs font-medium text-[#94A3B8]">
                    Optional Location / Landmark Confirmation
                  </label>
                  <button
                    type="button"
                    onClick={handleRequestGps}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22D3EE] hover:underline cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Attach Device GPS
                  </button>
                </div>
                <input
                  id="intake-location"
                  type="text"
                  maxLength={300}
                  value={locationHint}
                  onChange={(e) => setLocationHint(e.target.value)}
                  placeholder="Optional: house number, cross-street, or nearest landmark"
                  className="w-full rounded-lg bg-[#070B14] border border-slate-800 focus:border-[#22D3EE] focus:outline-none px-3.5 py-2.5 text-xs text-[#F8FAFC] placeholder:text-[#94A3B8]/60"
                />
                {gpsStatus && (
                  <div className="font-mono text-[11px] text-[#22D3EE]">{gpsStatus}</div>
                )}
              </div>
            </div>

            {/* Voice Mode Card with Animated Waveform & Circular Control */}
            <div
              className={`bg-[#101B2D] rounded-xl p-6 space-y-5 border transition-colors ${
                activeMode === 'voice' ? 'border-[#FF8A3D]/55' : 'border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Mic className="w-4 h-4 text-[#FF8A3D]" />
                  <h3 className="text-base font-semibold text-[#F8FAFC]">Voice Input</h3>
                </div>
                <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                  {isRecording ? `REC ${formatDuration(recordingSeconds)}` : 'WEBM · WAV · MP3'}
                </span>
              </div>

              <div className="bg-[#070B14] border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row items-center gap-5">
                {/* Circular Recording Button */}
                <button
                  type="button"
                  aria-label={isRecording ? 'Stop voice recording' : 'Start voice recording'}
                  onClick={() => {
                    setActiveMode('voice');
                    if (isRecording) stopRecording();
                    else startRecording();
                  }}
                  className={`relative w-16 h-16 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                    isRecording
                      ? 'bg-[#EF4444] text-white shadow-[0_0_28px_rgba(239,68,68,0.45)]'
                      : 'bg-[#FF8A3D] hover:bg-[#ff9b57] text-[#070B14] shadow-[0_0_24px_rgba(255,138,61,0.25)]'
                  }`}
                >
                  {isRecording ? (
                    <Square className="w-5 h-5 fill-current" />
                  ) : (
                    <Mic className="w-6 h-6" />
                  )}
                </button>

                {/* Animated Waveform */}
                <div className="flex-1 w-full space-y-2">
                  <div className="h-12 flex items-center gap-1 justify-between px-1">
                    {waveLevels.map((lvl, idx) => (
                      <motion.span
                        key={idx}
                        animate={{
                          height: isRecording ? `${lvl}%` : `${14 + ((idx * 7) % 18)}%`,
                          opacity: isRecording ? 0.95 : 0.35,
                        }}
                        transition={{ duration: 0.12 }}
                        className={`w-1.5 rounded-full ${
                          isRecording ? 'bg-[#FF8A3D]' : 'bg-[#22D3EE]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>
                      {isRecording
                        ? 'Listening — speak naturally...'
                        : 'Tap circular button to record or upload an audio clip'}
                    </span>
                    <label className="text-[#22D3EE] hover:underline cursor-pointer font-medium shrink-0">
                      Upload Audio
                      <input
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={(e) => handleAudioFileUpload(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {audioError && (
                <div className="text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg p-3">
                  {audioError}
                </div>
              )}

              {audioFile && audioPreviewUrl && (
                <div className="bg-[#0B1220] border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#F8FAFC] font-medium truncate">{audioFile.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
                        setAudioFile(null);
                        setAudioPreviewUrl(null);
                      }}
                      className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#EF4444] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                  <audio controls src={audioPreviewUrl} className="w-full h-9" />
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Image & Document Uploads */}
          <div className="lg:col-span-5 space-y-6">
            {/* Upload Image Card */}
            <div
              className={`bg-[#101B2D] rounded-xl p-6 space-y-4 border transition-colors ${
                activeMode === 'image' ? 'border-[#22D3EE]/55' : 'border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ImageIcon className="w-4 h-4 text-[#22D3EE]" />
                  <h3 className="text-base font-semibold text-[#F8FAFC]">Upload Image</h3>
                </div>
                <span className="font-mono text-[11px] text-[#94A3B8]">
                  {imageFile ? 'Ready for Vision' : 'Optional'}
                </span>
              </div>

              <label
                onClick={() => setActiveMode('image')}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  setActiveMode('image');
                  handleImageSelect(e.dataTransfer.files?.[0]);
                }}
                className="block border border-dashed border-slate-700 hover:border-[#22D3EE]/70 bg-[#070B14] rounded-xl p-5 text-center cursor-pointer transition-colors"
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleImageSelect(e.target.files?.[0])}
                />
                <Upload className="w-6 h-6 text-[#22D3EE] mx-auto mb-2" />
                <div className="text-xs font-medium text-[#F8FAFC]">
                  Drop scene image or click to browse
                </div>
                <div className="text-[11px] text-[#94A3B8] mt-1">
                  JPEG, PNG, WEBP, GIF · Max 12 MB · Non-diagnostic visual cues only
                </div>
              </label>

              {imageError && (
                <div className="text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg p-3">
                  {imageError}
                </div>
              )}

              {imageFile && imagePreviewUrl && (
                <div className="bg-[#0B1220] border border-slate-800 rounded-xl p-3 space-y-2.5">
                  <img
                    src={imagePreviewUrl}
                    alt="Uploaded scene preview"
                    className="w-full h-40 object-cover rounded-lg"
                  />
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F8FAFC] truncate">{imageFile.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
                        setImageFile(null);
                        setImagePreviewUrl(null);
                      }}
                      className="text-[#94A3B8] hover:text-[#EF4444] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Upload Document Card */}
            <div
              className={`bg-[#101B2D] rounded-xl p-6 space-y-4 border transition-colors ${
                activeMode === 'document' ? 'border-[#10B981]/55' : 'border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-[#10B981]" />
                  <h3 className="text-base font-semibold text-[#F8FAFC]">Upload Document</h3>
                </div>
                <span className="font-mono text-[11px] text-[#94A3B8]">
                  {docFile ? 'Validated' : 'Optional'}
                </span>
              </div>

              <label
                onClick={() => setActiveMode('document')}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  setActiveMode('document');
                  handleDocSelect(e.dataTransfer.files?.[0]);
                }}
                className="block border border-dashed border-slate-700 hover:border-[#10B981]/70 bg-[#070B14] rounded-xl p-5 text-center cursor-pointer transition-colors"
              >
                <input
                  type="file"
                  accept=".pdf,.txt,.md,.csv,.json,.log"
                  className="hidden"
                  onChange={(e) => handleDocSelect(e.target.files?.[0])}
                />
                <FileText className="w-6 h-6 text-[#10B981] mx-auto mb-2" />
                <div className="text-xs font-medium text-[#F8FAFC]">
                  Drop report, prescription, or log
                </div>
                <div className="text-[11px] text-[#94A3B8] mt-1">
                  Supported: PDF, TXT, MD, CSV, JSON, LOG · Max 12 MB
                </div>
              </label>

              {docError && (
                <div className="text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg p-3">
                  {docError}
                </div>
              )}

              {docFile && (
                <div className="bg-[#0B1220] border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="text-[#F8FAFC] font-medium truncate">{docFile.name}</div>
                    <div className="font-mono text-[#94A3B8] tabular-nums mt-0.5">
                      {(docFile.size / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDocFile(null)}
                    className="text-[#94A3B8] hover:text-[#EF4444] cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Consent, Multi-Step Intelligence Animation & Primary CTA */}
        <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-6 space-y-5">
          <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-600 bg-[#070B14] text-[#22D3EE] focus:ring-[#22D3EE]"
            />
            <span>
              I understand LIFEBridge AI structures emergency inputs for preliminary guidance only,
              does not automatically dispatch responders, and I consent to processing these inputs.
            </span>
          </label>

          {submitError && (
            <div className="bg-[#EF4444]/10 border border-[#EF4444]/40 rounded-xl p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#F8FAFC]">
                <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                <span>{submitError.message}</span>
              </div>
              {submitError.code === 'GEMINI_NOT_CONFIGURED' && (
                <button
                  type="button"
                  onClick={onRunBuiltInDemo}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF8A3D] hover:bg-[#ff9b57] text-[#070B14] font-semibold text-xs cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Inspect Built-in Meerut Demo Simulation
                </button>
              )}
            </div>
          )}

          {/* 5-Step Intelligence Processing Animation */}
          {isSubmitting && (
            <div className="bg-[#070B14] border border-[#22D3EE]/35 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#22D3EE]">
                  <Cpu className="w-4 h-4 animate-pulse" />
                  Gemini Intelligence Pipeline Active
                </div>
                <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                  Step {stageIndex + 1} / {PROCESSING_STEPS.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                {PROCESSING_STEPS.map((st, idx) => {
                  const done = idx < stageIndex;
                  const active = idx === stageIndex;
                  return (
                    <div
                      key={st.num}
                      className={`rounded-lg border p-3 transition-colors ${
                        done
                          ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#10B981]'
                          : active
                            ? 'bg-[#142238] border-[#22D3EE]/60 text-[#F8FAFC]'
                            : 'bg-[#0B1220] border-slate-800 text-[#94A3B8]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span>{st.num}</span>
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : active ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#22D3EE]" />
                        ) : null}
                      </div>
                      <div className="text-xs font-medium mt-1.5 leading-snug">{st.label}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <span className="text-xs text-[#94A3B8]">
              Media attachments are analyzed in memory and never stored as raw blobs.
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onRunBuiltInDemo}
                className="px-4 py-2.5 rounded-xl bg-[#0B1220] hover:bg-[#142238] border border-slate-700 text-[#F8FAFC] text-xs sm:text-sm font-medium transition-colors cursor-pointer"
              >
                Preview Demo Result
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FF8A3D] hover:bg-[#ff9b57] disabled:opacity-60 text-[#070B14] font-semibold text-sm transition-all cursor-pointer shadow-lg shadow-[#FF8A3D]/15"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing with Gemini...
                  </>
                ) : (
                  <>
                    <Cpu className="w-4 h-4" />
                    Analyze Emergency with Gemini
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
