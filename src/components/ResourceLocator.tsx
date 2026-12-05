import React, { useState } from 'react';
import {
  Compass,
  ExternalLink,
  Flame,
  Hospital,
  Info,
  MapPin,
  PhoneCall,
  Search,
  Shield,
} from 'lucide-react';
import { EMERGENCY_HELPLINES } from '../data/demoData';
import type { IncidentRecord, RegionCode } from '../types/emergency';
import { useToast } from './ToastProvider';

interface ResourceLocatorProps {
  activeIncident: IncidentRecord | null;
  region: RegionCode;
  onRegionChange: (r: RegionCode) => void;
  mapsConfigured: boolean;
}

export const ResourceLocator: React.FC<ResourceLocatorProps> = ({
  activeIncident,
  region,
  onRegionChange,
  mapsConfigured,
}) => {
  const { pushToast } = useToast();
  const [manualQuery, setManualQuery] = useState(
    activeIncident?.analysis.location.address || ''
  );
  const [deviceCoords, setDeviceCoords] = useState<{ lat: number; lng: number } | null>(
    activeIncident?.analysis.location.latitude !== null &&
      activeIncident?.analysis.location.latitude !== undefined &&
      activeIncident?.analysis.location.longitude !== null &&
      activeIncident?.analysis.location.longitude !== undefined
      ? {
          lat: activeIncident.analysis.location.latitude,
          lng: activeIncident.analysis.location.longitude,
        }
      : null
  );
  const [geoStatus, setGeoStatus] = useState('');

  const effectiveLocation =
    manualQuery.trim() || activeIncident?.analysis.location.address || '';
  const helpline = EMERGENCY_HELPLINES[region];

  const handleGetDeviceLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser geolocation is unavailable.');
      return;
    }
    setGeoStatus('Requesting device coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setDeviceCoords({ lat, lng });
        setGeoStatus(`Locked coordinates: ${lat}, ${lng}`);
        pushToast({
          tone: 'success',
          title: 'GPS Coordinates Acquired',
          description: `${lat}, ${lng} locked for facility search.`,
        });
      },
      (err) => {
        setGeoStatus(`Location unavailable (${err.message}).`);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const buildMapsSearchUrl = (facilityType: string) => {
    if (deviceCoords) {
      return `https://www.google.com/maps/search/${encodeURIComponent(
        facilityType
      )}/@${deviceCoords.lat},${deviceCoords.lng},14z`;
    }
    const query = effectiveLocation
      ? `${facilityType} near ${effectiveLocation}`
      : `${facilityType} near me`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  };

  return (
    <div className="space-y-6">
      {/* Top Location Search Bar */}
      <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Location search"
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
              placeholder="Search user-provided city, landmark, or area (e.g., Main Market, Meerut, UP)"
              className="w-full rounded-xl bg-[#070B14] border border-slate-800 focus:border-[#22D3EE] focus:outline-none pl-10 pr-4 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/60"
            />
          </div>
          <button
            type="button"
            onClick={handleGetDeviceLocation}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#142238] hover:bg-[#1a2c48] border border-[#22D3EE]/35 text-xs font-semibold text-[#22D3EE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Compass className="w-4 h-4" />
            Use Device GPS
          </button>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-[#94A3B8]">Region:</span>
          <select
            aria-label="Emergency helpline region"
            value={region}
            onChange={(e) => onRegionChange(e.target.value as RegionCode)}
            className="rounded-lg bg-[#070B14] border border-slate-800 px-3 py-2 text-xs text-[#F8FAFC]"
          >
            <option value="IN">India (112)</option>
            <option value="US">United States (911)</option>
            <option value="EU">European Union (112)</option>
            <option value="GLOBAL">Global</option>
          </select>
        </div>
      </div>

      {/* Full-Width Dark Map Experience + Resource Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Dark Tactical Map Viewport */}
        <div className="lg:col-span-8 bg-[#070B14] border border-slate-800 rounded-2xl overflow-hidden flex flex-col min-h-[440px]">
          <div className="px-5 py-3.5 bg-[#0B1220] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
              <MapPin className="w-4 h-4 text-[#22D3EE]" />
              <span>Dark Geospatial Command Canvas</span>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                <Hospital className="w-3.5 h-3.5 text-[#22D3EE]" />
                Hospitals
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#FF8A3D]" />
                Fire
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#3B82F6]" />
                Police
              </span>
            </div>
          </div>

          <div className="relative flex-1 bg-command-grid flex flex-col items-center justify-center p-6 sm:p-10">
            {/* Dark Cartographic Radar Rings */}
            <svg
              viewBox="0 0 600 380"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="300" cy="190" r="65" stroke="#22D3EE" strokeOpacity="0.25" strokeDasharray="4 4" />
              <circle cx="300" cy="190" r="125" stroke="#3B82F6" strokeOpacity="0.2" />
              <circle cx="300" cy="190" r="185" stroke="#1E293B" strokeOpacity="0.7" />
              <line x1="0" y1="190" x2="600" y2="190" stroke="#1E293B" strokeOpacity="0.5" />
              <line x1="300" y1="0" x2="300" y2="380" stroke="#1E293B" strokeOpacity="0.5" />
            </svg>

            {/* Distinct User Location Marker */}
            <div className="relative z-10 flex flex-col items-center text-center max-w-md space-y-4">
              <div className="relative flex items-center justify-center">
                <span className="absolute w-14 h-14 rounded-full bg-[#FF8A3D]/20 animate-ping" />
                <div className="w-12 h-12 rounded-2xl bg-[#101B2D] border-2 border-[#FF8A3D] flex items-center justify-center shadow-[0_0_28px_rgba(255,138,61,0.35)]">
                  <MapPin className="w-6 h-6 text-[#FF8A3D]" />
                </div>
              </div>

              <div className="bg-[#0B1220]/95 backdrop-blur-md border border-slate-700/80 rounded-xl p-5 space-y-2.5 shadow-2xl">
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#22D3EE]">
                  User-Provided Location Anchor
                </div>
                <div className="text-base font-semibold text-[#F8FAFC]">
                  {effectiveLocation ||
                    (deviceCoords
                      ? `GPS (${deviceCoords.lat}, ${deviceCoords.lng})`
                      : 'No location provided yet')}
                </div>
                <div className="text-xs text-[#94A3B8]">
                  {deviceCoords
                    ? `Exact coordinates: ${deviceCoords.lat}, ${deviceCoords.lng}`
                    : activeIncident?.analysis.location.location_confidence ||
                      'Exact coordinates remain null until GPS or explicit coordinates are supplied.'}
                </div>
                {geoStatus && <div className="text-[11px] text-[#22D3EE]">{geoStatus}</div>}
              </div>

              {/* Honest Maps Integration Notice (Zero Fabricated Facilities) */}
              <div className="bg-[#101B2D]/95 border border-slate-700/80 rounded-xl p-4 text-left flex items-start gap-3">
                <Info className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
                <div className="text-xs text-[#94A3B8] leading-relaxed">
                  <strong className="text-[#F8FAFC]">
                    {mapsConfigured
                      ? 'Places API Configured:'
                      : 'Live Places Integration Not Configured:'}
                  </strong>{' '}
                  LIFEBridge AI never invents hospital names, distances, or map pins. Use the
                  verified Google Maps facility search links in the Resource Detail Panel or
                  configure <code className="font-mono text-[#22D3EE]">VITE_GOOGLE_MAPS_API_KEY</code>{' '}
                  for live embedded Places markers.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Resource Detail Panel */}
        <div className="lg:col-span-4 bg-[#101B2D] border border-slate-800 rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-[#F8FAFC]">Resource Detail Panel</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Verified regional dispatch numbers &amp; external facility search
            </p>
          </div>

          <div className="bg-[#EF4444]/12 border border-[#EF4444]/40 rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#EF4444]">{helpline.primaryLabel}</div>
              <div className="font-mono text-2xl font-bold text-[#F8FAFC] tabular-nums mt-0.5">
                {helpline.primaryNumber}
              </div>
              <div className="text-[11px] text-[#94A3B8] mt-0.5">{helpline.regionLabel}</div>
            </div>
            <PhoneCall className="w-7 h-7 text-[#EF4444] shrink-0" />
          </div>

          {/* Verified External Facility Lookups */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[#22D3EE]">
              Verified External Facility Search
            </div>
            <div className="space-y-2">
              <a
                href={buildMapsSearchUrl('emergency hospital')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B1220] hover:bg-[#142238] border border-[#22D3EE]/30 text-xs font-medium text-[#F8FAFC] transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Hospital className="w-4 h-4 text-[#22D3EE]" />
                  Nearest Emergency Hospitals
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8]" />
              </a>
              <a
                href={buildMapsSearchUrl('fire station')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B1220] hover:bg-[#142238] border border-slate-800 text-xs font-medium text-[#F8FAFC] transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Flame className="w-4 h-4 text-[#FF8A3D]" />
                  Fire &amp; Rescue Stations
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8]" />
              </a>
              <a
                href={buildMapsSearchUrl('police station')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B1220] hover:bg-[#142238] border border-slate-800 text-xs font-medium text-[#F8FAFC] transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-[#3B82F6]" />
                  Police Control Stations
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8]" />
              </a>
            </div>
          </div>

          {/* Regional Helpline Directory */}
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-[#94A3B8]">
              {helpline.regionLabel} Directory
            </div>
            <div className="divide-y divide-slate-800/80">
              {helpline.services.map((svc) => (
                <div
                  key={svc.name}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="text-[#F8FAFC] font-medium truncate">{svc.name}</div>
                    <div className="text-[#94A3B8] truncate">{svc.scope}</div>
                  </div>
                  <span className="font-mono font-bold text-[#22D3EE] shrink-0 tabular-nums">
                    {svc.number}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
