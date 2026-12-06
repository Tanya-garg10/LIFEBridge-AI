import type { IncidentCategory, IncidentStatus, UrgencyLevel } from '../types/emergency';

export const CATEGORY_LABELS: Record<IncidentCategory, string> = {
  medical: 'Medical Emergency',
  fire: 'Fire & Smoke',
  road_accident: 'Road Accident',
  natural_disaster: 'Natural Disaster',
  other: 'Other Emergency',
} as const;

export const URGENCY_META: Record<
  UrgencyLevel,
  {
    label: string;
    shortLabel: string;
    textClass: string;
    surfaceClass: string;
    borderClass: string;
    hex: string;
  }
> = {
  critical: {
    label: 'Critical Priority',
    shortLabel: 'CRITICAL',
    textClass: 'text-[#EF4444]',
    surfaceClass: 'bg-[#EF4444]/12',
    borderClass: 'border-[#EF4444]/40',
    hex: '#EF4444',
  },
  high: {
    label: 'High Priority',
    shortLabel: 'HIGH',
    textClass: 'text-[#FF8A3D]',
    surfaceClass: 'bg-[#FF8A3D]/12',
    borderClass: 'border-[#FF8A3D]/40',
    hex: '#FF8A3D',
  },
  medium: {
    label: 'Medium Priority',
    shortLabel: 'MEDIUM',
    textClass: 'text-[#F59E0B]',
    surfaceClass: 'bg-[#F59E0B]/12',
    borderClass: 'border-[#F59E0B]/35',
    hex: '#F59E0B',
  },
  low: {
    label: 'Low Priority',
    shortLabel: 'LOW',
    textClass: 'text-[#22D3EE]',
    surfaceClass: 'bg-[#22D3EE]/12',
    borderClass: 'border-[#22D3EE]/35',
    hex: '#22D3EE',
  },
  unknown: {
    label: 'Unknown Priority',
    shortLabel: 'UNKNOWN',
    textClass: 'text-[#94A3B8]',
    surfaceClass: 'bg-[#94A3B8]/10',
    borderClass: 'border-[#94A3B8]/30',
    hex: '#94A3B8',
  },
} as const;

export const STATUS_META: Record<
  IncidentStatus,
  { label: string; textClass: string; surfaceClass: string; borderClass: string }
> = {
  active: {
    label: 'Active',
    textClass: 'text-[#FF8A3D]',
    surfaceClass: 'bg-[#FF8A3D]/10',
    borderClass: 'border-[#FF8A3D]/30',
  },
  reviewing: {
    label: 'Reviewing',
    textClass: 'text-[#22D3EE]',
    surfaceClass: 'bg-[#22D3EE]/10',
    borderClass: 'border-[#22D3EE]/30',
  },
  resolved: {
    label: 'Resolved',
    textClass: 'text-[#10B981]',
    surfaceClass: 'bg-[#10B981]/10',
    borderClass: 'border-[#10B981]/30',
  },
} as const;

export function formatShortTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
