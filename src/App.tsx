import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FilePlus2,
  FileText,
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Search,
  Settings,
  User as UserIcon,
  X,
} from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { LandingPage, type WorkspaceSection } from './components/LandingPage';
import { useToast } from './components/ToastProvider';
import { URGENCY_META, formatShortTimestamp } from './components/UrgencyUtils';
import { DEMO_INCIDENTS, MEERUT_DEMO_INCIDENT, MEERUT_SAMPLE_PROMPT } from './data/demoData';
import type {
  IncidentRecord,
  IncidentStatus,
  RegionCode,
  SystemHealthStatus,
} from './types/emergency';

// Code-split workspace sections so recharts, jsPDF, firebase-heavy views and
// the intake form stay out of the initial bundle.
const CommandDashboard = lazy(() =>
  import('./components/CommandDashboard').then((m) => ({ default: m.CommandDashboard }))
);
const SmartIntake = lazy(() =>
  import('./components/SmartIntake').then((m) => ({ default: m.SmartIntake }))
);
const RiskAndActionView = lazy(() =>
  import('./components/RiskAndActionView').then((m) => ({ default: m.RiskAndActionView }))
);
const IncidentHistory = lazy(() =>
  import('./components/IncidentHistory').then((m) => ({ default: m.IncidentHistory }))
);
const ResourceLocator = lazy(() =>
  import('./components/ResourceLocator').then((m) => ({ default: m.ResourceLocator }))
);
const IncidentReportView = lazy(() =>
  import('./components/IncidentReportView').then((m) => ({ default: m.IncidentReportView }))
);
const SettingsAbout = lazy(() =>
  import('./components/SettingsAbout').then((m) => ({ default: m.SettingsAbout }))
);

// Firebase + Firestore are heavy; load them asynchronously after first paint
// instead of blocking the initial bundle.
const loadFirebase = () => import('./lib/firebase');
const loadIncidentStore = () => import('./lib/incidentStore');

const SIDEBAR_ITEMS: Array<{
  id: Exclude<WorkspaceSection, 'landing'>;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Overview', icon: LayoutDashboard },
  { id: 'intake', label: 'Emergency Intake', mobileLabel: 'Intake', icon: FilePlus2 },
  { id: 'intelligence', label: 'Intelligence Engine', mobileLabel: 'Intel', icon: Cpu },
  { id: 'monitoring', label: 'Incident Monitoring', mobileLabel: 'Monitor', icon: ListChecks },
  { id: 'locator', label: 'Resource Locator', mobileLabel: 'Locator', icon: MapPin },
  { id: 'reports', label: 'Reports', mobileLabel: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', mobileLabel: 'Settings', icon: Settings },
];

const BREADCRUMB_LABELS: Record<Exclude<WorkspaceSection, 'landing'>, string> = {
  overview: 'Overview',
  intake: 'Emergency Intake',
  intelligence: 'Intelligence Engine',
  monitoring: 'Incident Monitoring',
  locator: 'Resource Locator',
  reports: 'Reports',
  settings: 'Settings',
};

export default function App() {
  const { pushToast } = useToast();

  const [section, setSection] = useState<WorkspaceSection>('landing');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [health, setHealth] = useState<SystemHealthStatus | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [region, setRegion] = useState<RegionCode>('IN');

  const [sessionLiveIncidents, setSessionLiveIncidents] = useState<IncidentRecord[]>([]);
  const [firestoreIncidents, setFirestoreIncidents] = useState<IncidentRecord[]>([]);
  const [demoStatuses, setDemoStatuses] = useState<Record<string, IncidentStatus>>({});
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(MEERUT_DEMO_INCIDENT.id);
  const [intakePrefill, setIntakePrefill] = useState<string>('');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setHealth(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let disposed = false;
    (async () => {
      try {
        const [{ auth, testFirestoreConnection }, { onAuthStateChanged }, store] =
          await Promise.all([loadFirebase(), import('firebase/auth'), loadIncidentStore()]);
        if (disposed) return;
        testFirestoreConnection().catch(() => {});
        unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
          setUser(nextUser);
          setAuthReady(true);
          if (nextUser) {
            try {
              const savedRegion = await store.ensureUserProfile(
                nextUser.uid,
                nextUser.displayName || nextUser.email || 'Operator',
                'IN'
              );
              setRegion(savedRegion);
              const remoteItems = await store.fetchUserIncidents(nextUser.uid);
              setFirestoreIncidents(remoteItems);
              if (remoteItems.length > 0) {
                setSelectedIncidentId(remoteItems[0].id);
              }
            } catch (err) {
              console.error('Auth/Firestore sync error:', err);
            }
          } else {
            setFirestoreIncidents([]);
          }
        });
      } catch (err) {
        console.error('Failed to initialize Firebase:', err);
        setAuthReady(true);
      }
    })();
    return () => {
      disposed = true;
      unsubscribe?.();
    };
  }, []);

  const allIncidents = useMemo(() => {
    const demoWithStatus = DEMO_INCIDENTS.map((d) => ({
      ...d,
      status: demoStatuses[d.id] || d.status,
    }));
    const liveMap = new Map<string, IncidentRecord>();
    for (const item of firestoreIncidents) liveMap.set(item.id, item);
    for (const item of sessionLiveIncidents) {
      if (!liveMap.has(item.id)) liveMap.set(item.id, item);
    }
    const combinedLive = Array.from(liveMap.values()).sort(
      (a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
    );
    return [...combinedLive, ...demoWithStatus];
  }, [firestoreIncidents, sessionLiveIncidents, demoStatuses]);

  const activeIncident = useMemo(() => {
    return (
      allIncidents.find((i) => i.id === selectedIncidentId) ||
      allIncidents[0] ||
      MEERUT_DEMO_INCIDENT
    );
  }, [allIncidents, selectedIncidentId]);

  const urgentAlerts = useMemo(
    () =>
      allIncidents.filter(
        (i) =>
          i.status !== 'resolved' &&
          (i.analysis.urgency === 'critical' || i.analysis.urgency === 'high')
      ),
    [allIncidents]
  );

  const navigateTo = useCallback((next: WorkspaceSection) => {
    setSection(next);
    setMobileMenuOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRegionChange = async (nextRegion: RegionCode) => {
    setRegion(nextRegion);
    pushToast({ tone: 'info', title: `Emergency Region Set: ${nextRegion}` });
    if (user) {
      try {
        const { updateUserRegionPreference } = await loadIncidentStore();
        await updateUserRegionPreference(
          user.uid,
          user.displayName || user.email || 'Operator',
          nextRegion
        );
      } catch (err) {
        console.error('Failed to persist region preference:', err);
      }
    }
  };

  const handleAnalysisComplete = async (record: IncidentRecord) => {
    let savedRecord = record;
    if (user) {
      try {
        const { saveIncidentToFirestore } = await loadIncidentStore();
        savedRecord = await saveIncidentToFirestore(user.uid, record);
        setFirestoreIncidents((prev) => [savedRecord, ...prev]);
        pushToast({
          tone: 'success',
          title: 'Saved to Firestore',
          description: `${savedRecord.incident_id} synced to your account.`,
        });
      } catch (err) {
        console.error('Firestore save error:', err);
        setSessionLiveIncidents((prev) => [record, ...prev]);
      }
    } else {
      setSessionLiveIncidents((prev) => [record, ...prev]);
    }
    setSelectedIncidentId(savedRecord.id);
    navigateTo('intelligence');
  };

  const handleSelectIncident = (
    incident: IncidentRecord,
    targetSection: WorkspaceSection = 'intelligence'
  ) => {
    setSelectedIncidentId(incident.id);
    navigateTo(targetSection);
  };

  const handleRunMeerutDemo = () => {
    setSelectedIncidentId(MEERUT_DEMO_INCIDENT.id);
    setIntakePrefill(MEERUT_SAMPLE_PROMPT);
    pushToast({
      tone: 'warning',
      title: 'Meerut Demo Scenario Active',
      description: 'Showing simulated critical medical collapse output (Demo Data).',
    });
    navigateTo('intelligence');
  };

  const handleStatusChange = async (incidentId: string, nextStatus: IncidentStatus) => {
    const target = allIncidents.find((i) => i.id === incidentId);
    if (!target || target.status === 'resolved') return;

    if (target.source === 'demo_simulation') {
      setDemoStatuses((prev) => ({ ...prev, [incidentId]: nextStatus }));
      pushToast({ tone: 'info', title: `Demo Status Updated: ${nextStatus}` });
      return;
    }

    if (user && target.persistedInFirestore) {
      const { updateIncidentStatusInFirestore } = await loadIncidentStore();
      await updateIncidentStatusInFirestore(incidentId, nextStatus);
      setFirestoreIncidents((prev) =>
        prev.map((item) =>
          item.id === incidentId
            ? { ...item, status: nextStatus, updatedAtIso: new Date().toISOString() }
            : item
        )
      );
      pushToast({ tone: 'success', title: `Incident Status Updated: ${nextStatus}` });
    } else {
      setSessionLiveIncidents((prev) =>
        prev.map((item) =>
          item.id === incidentId
            ? { ...item, status: nextStatus, updatedAtIso: new Date().toISOString() }
            : item
        )
      );
      pushToast({ tone: 'info', title: `Session Status Updated: ${nextStatus}` });
    }
  };

  const handleDeleteIncident = async (incident: IncidentRecord) => {
    if (incident.source === 'demo_simulation') return;
    if (user && incident.persistedInFirestore) {
      const { deleteIncidentFromFirestore } = await loadIncidentStore();
      await deleteIncidentFromFirestore(incident.id);
      setFirestoreIncidents((prev) => prev.filter((item) => item.id !== incident.id));
    } else {
      setSessionLiveIncidents((prev) => prev.filter((item) => item.id !== incident.id));
    }
    if (selectedIncidentId === incident.id) {
      setSelectedIncidentId(MEERUT_DEMO_INCIDENT.id);
    }
    pushToast({
      tone: 'info',
      title: `Incident Removed (${incident.incident_id})`,
    });
  };

  const handleSignIn = async () => {
    try {
      const { signInWithGoogle } = await loadFirebase();
      await signInWithGoogle();
      setProfileOpen(false);
      pushToast({
        tone: 'success',
        title: 'Signed In with Google',
        description: 'Cloud Firestore sync is now enabled.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Sign-In Cancelled',
        description: err instanceof Error ? err.message : 'Unable to sign in.',
      });
    }
  };

  const handleSignOut = async () => {
    const { signOutUser } = await loadFirebase();
    await signOutUser();
    setProfileOpen(false);
    pushToast({ tone: 'info', title: 'Signed Out' });
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTo('monitoring');
  };

  // Debounced search handler to prevent excessive filtering
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    },
    []
  );
  const debouncedSearchHandler = useCallback((query: string) => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => setGlobalSearchQuery(query), 300);
  }, []);

  if (section === 'landing') {
    return (
      <LandingPage
        user={user}
        onSignIn={handleSignIn}
        onNavigate={navigateTo}
        onRunMeerutDemo={handleRunMeerutDemo}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#070B14] text-[#F8FAFC] flex pb-16 lg:pb-0">
      {/* Collapsible Desktop Sidebar */}
      <aside
        className={`no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#0B1220] transition-all duration-200 z-40 ${
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-64'
        }`}
      >
        <div
          className={`px-4 py-4 border-b border-slate-800/80 flex items-center ${
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => navigateTo('landing')}
            className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] rounded-lg"
            title="LIFEBridge AI Overview"
          >
            <BrandLogo iconOnly={sidebarCollapsed} />
          </button>
          {!sidebarCollapsed && (
            <button
              type="button"
              aria-label="Collapse sidebar"
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#142238] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="px-3 pt-3 flex justify-center">
            <button
              type="button"
              aria-label="Expand sidebar"
              onClick={() => setSidebarCollapsed(false)}
              className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#142238] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <nav aria-label="Command Center Navigation" className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={sidebarCollapsed ? item.label : undefined}
                onClick={() => navigateTo(item.id)}
                className={`relative w-full flex items-center ${
                  sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
                } py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#142238] text-[#22D3EE] border border-[#22D3EE]/35'
                    : 'text-[#94A3B8] hover:bg-[#101B2D] hover:text-[#F8FAFC] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* User Profile Section */}
        <div className="p-3 border-t border-slate-800/80">
          {authReady && (
            <div className="bg-[#070B14] border border-slate-800 rounded-xl p-2.5">
              {user ? (
                <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                  <div className="w-8 h-8 rounded-lg bg-[#142238] border border-[#22D3EE]/35 flex items-center justify-center text-xs font-bold text-[#22D3EE] shrink-0">
                    {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                  {!sidebarCollapsed && (
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-[#F8FAFC] truncate">
                        {user.displayName || user.email}
                      </div>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="text-[11px] text-[#94A3B8] hover:text-[#EF4444] cursor-pointer"
                      >
                        Sign out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  title="Sign in with Google"
                  className={`w-full inline-flex items-center justify-center gap-2 py-2 px-2.5 rounded-lg bg-[#22D3EE] hover:bg-[#38dcf5] text-[#070B14] font-semibold text-xs cursor-pointer`}
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  {!sidebarCollapsed && <span>Sign in</span>}
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/70"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative z-10 w-72 max-w-[85vw] bg-[#0B1220] border-r border-slate-800 flex flex-col"
            >
              <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                <BrandLogo />
                <button
                  type="button"
                  aria-label="Close drawer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                        active
                          ? 'bg-[#142238] text-[#22D3EE]'
                          : 'text-[#94A3B8] hover:bg-[#101B2D]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        }`}
      >
        {/* Top Bar: Breadcrumb, System Status, Search, Notifications, Profile Menu */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-800/80 bg-[#070B14]/90 backdrop-blur-xl">
          <div className="px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
            {/* Breadcrumb Navigation */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-[#101B2D] border border-slate-800 text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <Menu className="w-4 h-4" />
              </button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
                <button
                  type="button"
                  onClick={() => navigateTo('overview')}
                  className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer whitespace-nowrap"
                >
                  Command Center
                </button>
                <span className="text-slate-600">/</span>
                <span className="font-semibold text-[#F8FAFC] truncate">
                  {BREADCRUMB_LABELS[section]}
                </span>
              </nav>
            </div>

            {/* Right Utility Controls */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              {/* Search Bar */}
              <form onSubmit={handleGlobalSearchSubmit} className="hidden md:block relative w-52">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Search incidents"
                  value={globalSearchQuery}
                  onChange={(e) => debouncedSearchHandler(e.target.value)}
                  placeholder="Search incidents..."
                  className="w-full rounded-lg bg-[#0B1220] border border-slate-800 focus:border-[#22D3EE] focus:outline-none pl-8 pr-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#94A3B8]/60"
                />
              </form>

              {/* Real System Status Indicator (from /api/health) */}
              <button
                type="button"
                onClick={() => navigateTo('settings')}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B1220] border border-slate-800 text-[11px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer whitespace-nowrap"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    health?.geminiConfigured ? 'bg-[#10B981]' : 'bg-[#FF8A3D]'
                  }`}
                />
                <span>{health?.geminiConfigured ? 'Gemini Ready' : 'Demo Mode'}</span>
              </button>

              {/* Notification Icon + Popover */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Toggle alert notifications"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  className="relative p-2 rounded-lg bg-[#0B1220] hover:bg-[#142238] border border-slate-800 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {urgentAlerts.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#EF4444] text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                      {urgentAlerts.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-[#101B2D] border border-slate-700 rounded-xl shadow-2xl p-3 space-y-2 z-50">
                    <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-800 text-xs">
                      <span className="font-semibold text-[#F8FAFC]">Active Priority Alerts</span>
                      <span className="font-mono text-[#94A3B8]">{urgentAlerts.length}</span>
                    </div>
                    {urgentAlerts.length === 0 ? (
                      <div className="py-4 text-center text-xs text-[#94A3B8]">
                        No active high/critical alerts.
                      </div>
                    ) : (
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/80">
                        {urgentAlerts.map((alert) => {
                          const uMeta = URGENCY_META[alert.analysis.urgency];
                          return (
                            <button
                              key={alert.id}
                              type="button"
                              onClick={() => handleSelectIncident(alert, 'intelligence')}
                              className="w-full text-left py-2.5 px-1.5 hover:bg-[#142238] rounded-lg transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between text-[11px]">
                                <span className={`font-mono font-semibold ${uMeta.textClass}`}>
                                  {uMeta.shortLabel} · {alert.incident_id}
                                </span>
                                <span className="text-[#94A3B8] tabular-nums">
                                  {formatShortTimestamp(alert.createdAtIso)}
                                </span>
                              </div>
                              <div className="text-xs text-[#F8FAFC] line-clamp-1 mt-0.5">
                                {alert.analysis.summary}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Profile Menu */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Open profile menu"
                  onClick={() => {
                    setProfileOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="inline-flex items-center gap-2 p-1.5 pr-2.5 rounded-lg bg-[#0B1220] hover:bg-[#142238] border border-slate-800 text-xs text-[#F8FAFC] cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-md bg-[#142238] text-[#22D3EE] font-bold flex items-center justify-center">
                    {user ? (user.displayName || user.email || 'U').charAt(0).toUpperCase() : <UserIcon className="w-3.5 h-3.5" />}
                  </span>
                  <span className="hidden sm:inline max-w-[96px] truncate">
                    {user ? user.displayName?.split(' ')[0] || 'Account' : 'Guest'}
                  </span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-[#101B2D] border border-slate-700 rounded-xl shadow-2xl p-2 space-y-1 z-50 text-xs">
                    <div className="px-3 py-2 border-b border-slate-800">
                      <div className="font-semibold text-[#F8FAFC] truncate">
                        {user ? user.displayName || 'Signed-in Operator' : 'Guest Session'}
                      </div>
                      <div className="text-[11px] text-[#94A3B8] truncate">
                        {user ? user.email : 'Local session · Sign in for Firestore sync'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('settings')}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#142238] text-[#F8FAFC] cursor-pointer"
                    >
                      Settings &amp; Safety
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('landing')}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#142238] text-[#94A3B8] cursor-pointer"
                    >
                      Landing Overview
                    </button>
                    {user ? (
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#142238] text-[#EF4444] cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSignIn}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-[#22D3EE]/15 text-[#22D3EE] font-semibold cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        Sign In with Google
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Animated Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              <Suspense
                fallback={
                  <div className="bg-[#101B2D] border border-slate-800 rounded-xl p-12 text-center text-sm text-[#94A3B8]">
                    Loading module...
                  </div>
                }
              >
              {section === 'overview' && (
                <CommandDashboard
                  incidents={allIncidents}
                  region={region}
                  onRegionChange={handleRegionChange}
                  onNavigate={navigateTo}
                  onSelectIncident={handleSelectIncident}
                  onRunMeerutDemo={handleRunMeerutDemo}
                />
              )}

              {section === 'intake' && (
                <SmartIntake
                  region={region}
                  geminiConfigured={Boolean(health?.geminiConfigured)}
                  initialSampleText={intakePrefill}
                  onAnalysisComplete={handleAnalysisComplete}
                  onRunBuiltInDemo={handleRunMeerutDemo}
                />
              )}

              {section === 'intelligence' && (
                <RiskAndActionView incident={activeIncident} onNavigate={navigateTo} />
              )}

              {section === 'monitoring' && (
                <IncidentHistory
                  incidents={allIncidents}
                  initialSearch={globalSearchQuery}
                  onSelectIncident={handleSelectIncident}
                  onStatusChange={handleStatusChange}
                  onDeleteIncident={handleDeleteIncident}
                  onNavigate={navigateTo}
                />
              )}

              {section === 'locator' && (
                <ResourceLocator
                  activeIncident={activeIncident}
                  region={region}
                  onRegionChange={handleRegionChange}
                  mapsConfigured={Boolean(
                    health?.mapsConfigured || (import.meta as { env?: { VITE_GOOGLE_MAPS_API_KEY?: string } }).env?.VITE_GOOGLE_MAPS_API_KEY
                  )}
                />
              )}

              {section === 'reports' && (
                <IncidentReportView
                  incident={activeIncident}
                  onStatusChange={handleStatusChange}
                  onNavigate={navigateTo}
                />
              )}

              {section === 'settings' && (
                <SettingsAbout
                  health={health}
                  user={user}
                  region={region}
                  onRegionChange={handleRegionChange}
                  onSignIn={handleSignIn}
                  onSignOut={handleSignOut}
                />
              )}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B1220]/95 backdrop-blur-xl border-t border-slate-800 px-2 py-1.5 grid grid-cols-5 gap-1"
      >
        {SIDEBAR_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-medium ${
                active ? 'text-[#22D3EE] bg-[#142238]' : 'text-[#94A3B8]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
