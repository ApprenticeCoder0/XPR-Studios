import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  Shield,
  BarChart3,
  Clock,
  ArrowRight,
  Settings,
  Users,
  FileText,
  Database,
  Terminal,
  ShieldAlert,
  Cpu,
  Map,
  RefreshCw,
  Info,
  AlertTriangle,
} from "lucide-react";
import { LiveMap } from "./LiveMap";
import { RoleBadge } from "./RoleBadge";
import { ConfirmModal } from "./ConfirmModal";
import { AdvancedFeatures } from "./AdvancedFeatures";
import { useAuth } from "../contexts/AuthContext";
import { useServer } from "../contexts/ServerContext";
import { useToast } from "../contexts/ToastContext";
import { useTheme } from "../contexts/ThemeContext";
import {
  BackdropStyle,
  SITE_THEMES,
  SiteThemeId,
  THEME_PRESET_LIST,
  isValidBackdropStyle,
  isValidThemeId,
  sanitizeHexColor,
} from "../utils/theme";
import {
  getTicketStatusBadgeStyle,
  mapFirestoreActionError,
  mapFirestoreTicketError,
} from "../utils/support";
import {
  fetchTicketById,
  subscribeToStaffTickets,
  updateTicketStatus,
  fetchSiteConfig,
  saveSiteConfig,
  assignStaffRole,
  recordAuditLog,
  subscribeToAuditLogs,
  subscribeToBans,
  testFirestoreConnection,
} from "../firebase";
import {
  UserRole,
  Ticket,
  TicketGrade,
  TicketSituation,
  BanRecord,
  SiteConfig,
  AuditLogRecord,
} from "../types";

export const AdminContext = React.createContext<{
  addSystemLog: (type: string, msg: string) => void;
  systemLogs: { time: string; type: string; msg: string }[];
}>({ addSystemLog: () => {}, systemLogs: [] });

export function AdminPanel() {
  const { user, logout, isFirebaseBacked } = useAuth();
  const [activeTab, setActiveTab] = useState("tickets");
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [systemLogs, setSystemLogs] = useState<{ time: string; type: string; msg: string }[]>([
    {
      time: new Date().toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      type: "INFO",
      msg: "Admin console initialized (read/write enforced by Firestore Rules).",
    },
  ]);

  const addSystemLog = useCallback((type: string, msg: string) => {
    const time = new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setSystemLogs((prev) => [{ time, type, msg }, ...prev]);
  }, []);

  if (!user || user.role < UserRole.ADMIN) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <Shield size={48} className="text-red-500 mb-4 opacity-50" />
        <h2 className="text-2xl font-serif italic text-white/80 mb-2">
          Access Denied
        </h2>
        <p className="text-sm text-white/50">
          You do not have the required permissions to view this area.
        </p>
      </div>
    );
  }

  return (
    <AdminContext.Provider value={{ addSystemLog, systemLogs }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="p-6 sm:p-12 max-w-7xl mx-auto flex flex-col w-full"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 border-b border-[#222] pb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-red-500/10 flex items-center justify-center border border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
              <Cpu className="text-red-500" size={24} />
            </div>
            <div>
              <h2 className="text-3xl font-serif italic tracking-wide text-white/90">
                Central Command
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isFirebaseBacked ? "bg-green-500" : "bg-yellow-500"
                  }`}
                ></span>
                <p className="text-[10px] text-red-400 uppercase tracking-widest font-mono">
                  {isFirebaseBacked
                    ? `Firebase Auth Session • Level ${user.role} Clearance`
                    : `Dev Preview Session • Level ${user.role} (Writes Isolated)`}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-[#111] border border-[#222] px-4 py-2 rounded-md">
            {user.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user.name}
                className="w-8 h-8 rounded-full border border-[#333] object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full border border-[#333] bg-[#222] flex items-center justify-center text-xs font-serif italic text-red-400">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex flex-col">
              <span className="text-xs font-bold text-white/80">{user.name}</span>
              <RoleBadge role={user.role} />
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-1 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h3 className="text-[10px] uppercase tracking-widest text-white/40 mb-2 font-mono border-l-2 border-white/20 pl-2">
                Staff Operations
              </h3>
              <TabButton
                active={activeTab === "tickets"}
                onClick={() => {
                  setActiveTab("tickets");
                  setSelectedTicket(null);
                }}
                icon={FileText}
                label="Ticket Queue"
              />
              <TabButton
                active={activeTab === "action_log"}
                onClick={() => setActiveTab("action_log")}
                icon={Clock}
                label="Audit & Session Log"
              />
              <TabButton
                active={activeTab === "live_map"}
                onClick={() => setActiveTab("live_map")}
                icon={Map}
                label="Live Map"
              />
              <TabButton
                active={activeTab === "overview"}
                onClick={() => setActiveTab("overview")}
                icon={BarChart3}
                label="Operations Overview"
              />
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-[10px] uppercase tracking-widest text-red-500 mb-2 font-mono border-l-2 border-red-500 pl-2">
                Administration
              </h3>
              <TabButton
                active={activeTab === "content"}
                onClick={() => setActiveTab("content")}
                icon={Database}
                label="Site Config & Ads"
              />
              <TabButton
                active={activeTab === "editor"}
                onClick={() => setActiveTab("editor")}
                icon={Settings}
                label="Section Editor"
              />
              <TabButton
                active={activeTab === "staff_management"}
                onClick={() => setActiveTab("staff_management")}
                icon={Users}
                label="Role Management"
              />
              <TabButton
                active={activeTab === "system"}
                onClick={() => setActiveTab("system")}
                icon={Terminal}
                label="System Health"
              />
              <TabButton
                active={activeTab === "advanced"}
                onClick={() => setActiveTab("advanced")}
                icon={ShieldAlert}
                label="Advanced Modules"
              />
            </div>

            <div className="mt-auto pt-8">
              <div className="bg-[#111] border border-[#222] p-4 rounded-lg flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded bg-[#222] flex items-center justify-center text-xs font-medium text-white/80 shrink-0">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-white/90 font-medium truncate">{user.name}</p>
                    <RoleBadge role={user.role} />
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="text-[9px] uppercase tracking-wider text-red-500 hover:bg-red-500/10 px-2.5 py-1.5 rounded transition-colors border border-red-500/20 shrink-0"
                  title="Logout"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#0a0a0a] border border-[#1a1a1a] p-1 rounded-lg min-h-[600px] shadow-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:30px_30px] pointer-events-none opacity-20"></div>

            <div className="bg-[#0f0f0f] w-full h-full rounded-md p-6 relative z-10 border border-[#222]">
              <AnimatePresence mode="wait">
                {(() => {
                  switch (activeTab) {
                    case "tickets":
                      return (
                        <TicketCenter
                          key="tickets"
                          selectedTicket={selectedTicket}
                          setSelectedTicket={setSelectedTicket}
                        />
                      );
                    case "action_log":
                      return <TicketActionLog key="action_log" />;
                    case "overview":
                      return <StaffOverview key="overview" />;
                    case "content":
                      return <ContentManager key="content" />;
                    case "staff_management":
                      return <StaffManagement key="staff_management" />;
                    case "system":
                      return <SystemHealthLog key="system" />;
                    case "live_map":
                      return <LiveMap userRole={user.role} />;
                    case "editor":
                      return <SectionEditor key="editor" />;
                    case "advanced":
                      return <AdvancedFeatures userRole={user.role} />;
                    default:
                      return null;
                  }
                })()}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>
    </AdminContext.Provider>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 text-left px-4 py-3 transition-all text-xs font-medium rounded-md relative overflow-hidden ${
        active
          ? "text-red-500 bg-[#1a1a1a]"
          : "hover:bg-[#1a1a1a] text-white/60 hover:text-white/90"
      }`}
    >
      {active && (
        <motion.div
          layoutId="activeTabIndicatorAdmin"
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-red-500 shadow-[0_0_8px_#ef4444]"
        />
      )}
      <Icon
        size={16}
        className={`relative z-10 ${active ? "text-red-500" : "text-white/40"}`}
      />
      <span className="relative z-10">{label}</span>
    </button>
  );
}

function TicketCenter({
  selectedTicket,
  setSelectedTicket,
}: {
  selectedTicket: Ticket | null;
  setSelectedTicket: (ticket: Ticket | null) => void;
  key?: React.Key;
}) {
  const { user, isFirebaseBacked } = useAuth();
  const { addToast } = useToast();
  const { addSystemLog } = React.useContext(AdminContext);
  const [lookupId, setLookupId] = useState("");
  const [searching, setSearching] = useState(false);
  const [queueTickets, setQueueTickets] = useState<Ticket[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [queueSearch, setQueueSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [responseText, setResponseText] = useState("");
  const [nextSituation, setNextSituation] = useState<TicketSituation>(
    TicketSituation.COMMUNICATION_PHASE
  );
  const [nextGrade, setNextGrade] = useState<TicketGrade>(TicketGrade.NORMAL);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!user || !isFirebaseBacked) {
      setQueueTickets([]);
      setQueueError(null);
      setLoadingQueue(false);
      return;
    }

    let settled = false;
    setLoadingQueue(true);
    setQueueError(null);

    const timer = window.setTimeout(() => {
      if (!settled) setLoadingQueue(false);
    }, 8000);

    const unsub = subscribeToStaffTickets(
      (list) => {
        settled = true;
        window.clearTimeout(timer);
        setQueueTickets(list);
        setQueueError(null);
        setLoadingQueue(false);
      },
      (err) => {
        settled = true;
        window.clearTimeout(timer);
        setQueueError(mapFirestoreTicketError(err));
        setLoadingQueue(false);
      }
    );
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, [user, isFirebaseBacked]);

  useEffect(() => {
    if (selectedTicket) {
      setResponseText(selectedTicket.staffResponse || "");
      setNextSituation(selectedTicket.situation);
      setNextGrade(selectedTicket.grade);
    }
  }, [selectedTicket]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupId.trim()) return;
    if (!isFirebaseBacked) {
      addToast("Sign in with a real Firebase Admin session to query Firestore tickets.", "error");
      return;
    }
    setSearching(true);
    try {
      const found = await fetchTicketById(lookupId);
      if (!found) {
        addToast("No ticket document found with that ID.", "error");
      } else {
        setSelectedTicket(found);
      }
    } catch (err) {
      const msg = mapFirestoreActionError(err, "Ticket lookup failed.");
      addToast(msg, "error");
      addSystemLog("ERROR", msg);
    } finally {
      setSearching(false);
    }
  };

  const handleUpdateTicket = async () => {
    if (!selectedTicket || !user) return;
    if (!isFirebaseBacked) {
      addToast("Dev Preview mode cannot write to Firestore.", "error");
      return;
    }
    setUpdating(true);
    try {
      await updateTicketStatus(selectedTicket.id, {
        situation: nextSituation,
        grade: nextGrade,
        staffResponse: responseText,
        assignedStaffId: user.id,
      });
      await recordAuditLog({
        actorName: user.name,
        action: "ADMIN_TICKET_UPDATE",
        target: selectedTicket.id,
        details: `Updated status to ${nextSituation} (${nextGrade})`,
      });
      setSelectedTicket({
        ...selectedTicket,
        situation: nextSituation,
        grade: nextGrade,
        staffResponse: responseText,
        assignedStaffId: user.id,
      });
      addSystemLog("SUCCESS", `Ticket ${selectedTicket.id} updated to ${nextSituation}.`);
      addToast("Ticket updated in Firestore.", "success");
    } catch (err) {
      const msg = mapFirestoreActionError(err, "Failed to update ticket.");
      addToast(msg, "error");
      addSystemLog("ERROR", msg);
    } finally {
      setUpdating(false);
    }
  };

  if (selectedTicket) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
      >
        <button
          onClick={() => setSelectedTicket(null)}
          className="text-[10px] uppercase tracking-wider text-white/50 hover:text-red-500 transition-colors flex items-center gap-2 mb-6"
        >
          <ArrowRight size={12} className="rotate-180" /> Back to Lookup
        </button>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div>
            <h3 className="text-xl font-serif italic text-white/90">
              {selectedTicket.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="text-[9px] uppercase tracking-wider bg-red-500/10 text-red-400 px-2 py-1 rounded border border-red-500/20">
                {selectedTicket.category}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-red-400 border border-red-500/30 px-2 py-1 rounded bg-red-500/5">
                {selectedTicket.grade}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-blue-400 border border-blue-500/30 px-2 py-1 rounded bg-blue-500/5">
                {selectedTicket.situation}
              </span>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] text-white/40 font-mono uppercase">
              ID: {selectedTicket.id}
            </p>
            <p className="text-[10px] text-white/40 mt-1 font-mono">
              Author UID: {selectedTicket.authorId}
            </p>
          </div>
        </div>

        <div className="bg-[#111] border border-[#222] rounded-md p-4 mb-6">
          <p className="text-sm text-white/80 leading-relaxed font-light whitespace-pre-wrap">
            {selectedTicket.description}
          </p>
        </div>

        <div className="border-t border-[#222] pt-6">
          <h4 className="text-[10px] uppercase tracking-widest text-red-500 mb-4 font-mono">
            Admin Response Protocol
          </h4>
          <textarea
            rows={4}
            value={responseText}
            onChange={(e) => setResponseText(e.target.value)}
            placeholder="Type your official response here..."
            className="w-full bg-[#111] border border-[#333] focus:border-red-500 outline-none rounded p-3 text-sm resize-none transition-colors text-white"
          ></textarea>
          <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
            <div className="flex flex-wrap gap-3">
              <select
                value={nextSituation}
                onChange={(e) => setNextSituation(e.target.value as TicketSituation)}
                className="bg-[#111] border border-[#333] text-[10px] uppercase tracking-wider p-2 rounded outline-none focus:border-red-500 text-white/80"
              >
                {Object.values(TicketSituation).map((sit) => (
                  <option key={sit} value={sit}>
                    {sit}
                  </option>
                ))}
              </select>
              <select
                value={nextGrade}
                onChange={(e) => setNextGrade(e.target.value as TicketGrade)}
                className="bg-[#111] border border-[#333] text-[10px] uppercase tracking-wider p-2 rounded outline-none focus:border-red-500 text-white/80"
              >
                {Object.values(TicketGrade).map((gr) => (
                  <option key={gr} value={gr}>
                    {gr}
                  </option>
                ))}
              </select>
            </div>
            <button
              disabled={updating}
              onClick={handleUpdateTicket}
              className="text-[10px] uppercase tracking-[0.2em] px-6 py-2.5 bg-red-500 text-black font-bold hover:bg-red-400 transition-colors rounded disabled:opacity-50"
            >
              {updating ? "Saving..." : "Submit Response"}
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  const normalizedSearch = queueSearch.trim().toLowerCase();
  const filteredQueue = queueTickets.filter((t) => {
    const matchesSearch =
      !normalizedSearch ||
      t.title.toLowerCase().includes(normalizedSearch) ||
      t.id.toLowerCase().includes(normalizedSearch) ||
      t.category.toLowerCase().includes(normalizedSearch) ||
      t.authorId.toLowerCase().includes(normalizedSearch);
    const matchesStatus = statusFilter === "All" || t.situation === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openCount = queueTickets.filter(
    (t) => t.situation !== TicketSituation.RESOLVED
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full gap-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-serif italic text-white/90">
            Support Ticket Queue &amp; Lookup
          </h3>
          <p className="text-xs text-white/50 font-mono mt-1">
            Live Firestore ticket queue for authorized Admins &amp; Staff, plus direct ID lookup.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider">
          <span className="px-2.5 py-1 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">
            {openCount} Active
          </span>
          <span className="px-2.5 py-1 rounded bg-white/5 text-white/60 border border-[#222]">
            {queueTickets.length} Total
          </span>
        </div>
      </div>

      <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
          />
          <input
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Jump directly to exact Firestore Ticket ID..."
            className="w-full bg-black border border-[#333] rounded-md pl-9 pr-3 py-2.5 text-xs text-white outline-none focus:border-red-500 transition-colors font-mono"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="px-5 py-2.5 bg-red-500 text-black text-[10px] uppercase tracking-widest font-bold rounded-md hover:bg-red-400 transition-colors disabled:opacity-50"
        >
          {searching ? "Loading..." : "Lookup by ID"}
        </button>
      </form>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={queueSearch}
          onChange={(e) => setQueueSearch(e.target.value)}
          placeholder="Filter queue by title, ID, category, or author UID..."
          aria-label="Filter support ticket queue"
          className="flex-1 bg-[#111] border border-[#222] rounded-md px-3.5 py-2 text-xs text-white outline-none focus:border-red-500 transition-colors"
        />
        <select
          aria-label="Filter queue by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#111] border border-[#222] rounded-md px-3 py-2 text-xs text-white outline-none focus:border-red-500"
        >
          <option value="All">All Statuses</option>
          {Object.values(TicketSituation).map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 border border-[#222] bg-[#111] rounded-md overflow-hidden flex flex-col">
        <div className="p-3 bg-[#1a1a1a] border-b border-[#222] flex items-center justify-between text-[10px] uppercase tracking-widest text-white/50 font-mono">
          <span>All Submitted Tickets ({filteredQueue.length})</span>
          <span>Newest First</span>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[380px] custom-scrollbar">
          {!isFirebaseBacked ? (
            <p className="text-xs text-yellow-400/80 font-mono p-4 text-center">
              Dev Preview session active — sign in with a real Firebase Admin account (/admins/&#123;uid&#125;) to load the live Firestore queue.
            </p>
          ) : queueError ? (
            <div className="p-4 border border-red-500/30 bg-red-500/10 rounded text-xs text-red-300 font-mono leading-relaxed">
              {queueError}
            </div>
          ) : loadingQueue ? (
            <div className="space-y-2">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="p-3 border border-[#222] bg-black/50 rounded animate-pulse space-y-2"
                >
                  <div className="h-3.5 bg-white/10 rounded w-2/3" />
                  <div className="h-2.5 bg-white/5 rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : filteredQueue.length === 0 ? (
            <p className="text-xs text-white/40 font-mono p-6 text-center">
              {queueSearch.trim() || statusFilter !== "All"
                ? "No tickets match the current queue filters."
                : "No support tickets have been submitted in Firestore yet."}
            </p>
          ) : (
            filteredQueue.map((t) => {
              const badge = getTicketStatusBadgeStyle(t.situation);
              return (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setSelectedTicket(t)}
                  className="w-full text-left p-3.5 border border-[#222] bg-black/50 hover:border-red-500/50 rounded flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="min-w-0">
                    <h4 className="text-sm font-medium text-white/90 truncate">
                      {t.title}
                    </h4>
                    <span className="text-[10px] font-mono text-white/40 block truncate mt-0.5">
                      #{t.id.slice(-6).toUpperCase()} • {t.category} • UID {t.authorId.slice(0, 10)}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 font-mono ${badge.badgeClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dotClass}`} />
                    {badge.label}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </motion.div>
  );
}

function StaffOverview() {
  const [bans, setBans] = useState<BanRecord[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);

  useEffect(() => {
    const unsub = subscribeToBans(
      (list) => setBans(list),
      () => {}
    );
    void fetchSiteConfig().then((cfg) => setSiteConfig(cfg));
    return () => unsub();
  }, []);

  const activeBansCount = bans.filter(
    (b) => b.status === "Active" || b.status === "Permanent"
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full gap-6"
    >
      <div>
        <h3 className="text-lg font-serif italic text-white/90">
          Operations Overview
        </h3>
        <p className="text-xs text-white/50 font-mono mt-1">
          Live counts read directly from Firestore. Synthetic telemetry charts are disabled.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#111] border border-[#222] p-4 rounded-md">
          <p className="text-[10px] text-white/50 uppercase tracking-wider font-mono mb-1">
            Active / Permanent Bans
          </p>
          <p className="text-2xl font-serif italic text-red-400">{activeBansCount}</p>
        </div>
        <div className="bg-[#111] border border-[#222] p-4 rounded-md">
          <p className="text-[10px] text-white/50 uppercase tracking-wider font-mono mb-1">
            Maintenance Mode
          </p>
          <p className="text-xl font-serif italic text-white/90">
            {siteConfig ? (siteConfig.maintenanceMode ? "Enabled" : "Disabled") : "Not Configured"}
          </p>
        </div>
        <div className="bg-[#111] border border-[#222] p-4 rounded-md">
          <p className="text-[10px] text-white/50 uppercase tracking-wider font-mono mb-1">
            Max Players Setting
          </p>
          <p className="text-xl font-serif italic text-white/90">
            {siteConfig ? siteConfig.maxPlayers : "—"}
          </p>
        </div>
      </div>

      <div className="bg-[#111] border border-[#222] rounded-md p-5 flex items-start gap-3 text-xs text-white/60 leading-relaxed">
        <AlertTriangle size={16} className="text-yellow-400 shrink-0 mt-0.5" />
        <div>
          <span className="text-white/90 font-medium block mb-1">
            External Analytics Aggregator Required
          </span>
          Historical response-time metrics and cross-user ticket traffic require a Cloud Function / Admin SDK aggregator reading <code className="text-white/80">tickets</code> and <code className="text-white/80">audit_logs</code> server-side.
        </div>
      </div>
    </motion.div>
  );
}

function SystemHealthLog() {
  const { systemLogs: logs, addSystemLog } = React.useContext(AdminContext);
  const [testing, setTesting] = useState(false);
  const [dbStatus, setDbStatus] = useState<"Checking" | "Online" | "Unreachable">("Checking");

  const runHealthCheck = useCallback(async () => {
    setTesting(true);
    setDbStatus("Checking");
    const ok = await testFirestoreConnection();
    setDbStatus(ok ? "Online" : "Unreachable");
    addSystemLog(
      ok ? "SUCCESS" : "WARN",
      ok
        ? "Firestore connectivity check succeeded (site_config/public_settings reachable)."
        : "Firestore connectivity check failed or blocked by network/rules."
    );
    setTesting(false);
  }, [addSystemLog]);

  useEffect(() => {
    void runHealthCheck();
  }, [runHealthCheck]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-serif italic text-white/90">
          System Health & Session Logs
        </h3>
        <button
          onClick={runHealthCheck}
          disabled={testing}
          className="flex items-center gap-2 text-[10px] uppercase tracking-wider px-3 py-1.5 rounded transition-colors bg-[#111] border border-[#333] text-white/80 hover:border-red-500 disabled:opacity-50"
        >
          <RefreshCw size={12} className={testing ? "animate-spin" : ""} />
          {testing ? "Checking..." : "Test Firebase Connection"}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div
          className={`bg-[#111] border rounded-md p-4 flex flex-col justify-between ${
            dbStatus === "Online"
              ? "border-green-500/30"
              : dbStatus === "Checking"
              ? "border-yellow-500/30"
              : "border-red-500/30"
          }`}
        >
          <h4
            className={`text-[10px] uppercase tracking-widest font-mono mb-2 ${
              dbStatus === "Online"
                ? "text-green-400"
                : dbStatus === "Checking"
                ? "text-yellow-400"
                : "text-red-400"
            }`}
          >
            Database Status (Firebase Firestore)
          </h4>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                dbStatus === "Online"
                  ? "bg-green-500"
                  : dbStatus === "Checking"
                  ? "bg-yellow-500 animate-pulse"
                  : "bg-red-500"
              }`}
            ></span>
            <span className="text-xs text-white/80">
              {dbStatus === "Online"
                ? "Online — Reachable (xpr-studio-website)"
                : dbStatus === "Checking"
                ? "Checking Firestore..."
                : "Offline / Rules Restricted"}
            </span>
          </div>
        </div>

        <div className="bg-[#111] border border-yellow-500/30 rounded-md p-4 flex flex-col justify-between">
          <h4 className="text-[10px] uppercase tracking-widest text-yellow-400 font-mono mb-2">
            Game Server Bridge (Roblox)
          </h4>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
            <span className="text-xs text-white/70">
              Pending External Integration (Backend Required)
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-black border border-[#222] rounded-md p-4 font-mono text-[10px] sm:text-xs overflow-y-auto custom-scrollbar mt-2 space-y-2">
        {logs.map((log, i) => (
          <div
            key={i}
            className={`p-1.5 rounded border-l-2 ${
              log.type === "ERROR"
                ? "text-red-400 bg-red-500/10 border-red-500"
                : log.type === "WARN"
                ? "text-yellow-400 bg-yellow-500/10 border-yellow-500"
                : log.type === "SUCCESS"
                ? "text-green-400 bg-green-500/10 border-green-500"
                : "text-white/70 bg-white/5 border-white/20"
            }`}
          >
            [{log.time}] [{log.type}] {log.msg}
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function ContentManager() {
  const { user, isFirebaseBacked } = useAuth();
  const { addToast } = useToast();
  const { addSystemLog } = React.useContext(AdminContext);
  const { ads, setAds } = useServer();
  const { setPreviewGlobalTheme } = useTheme();

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [previewLive, setPreviewLive] = useState(false);
  const [config, setConfig] = useState<SiteConfig>({
    maintenanceMode: false,
    maxPlayers: 1000,
    globalMultiplier: 1.0,
    serverLocked: false,
    whitelistEnforced: true,
    globalChatMute: false,
    siteTheme: "obsidian",
    siteAccentColor: undefined,
    siteBackdrop: "grid",
  });

  useEffect(() => {
    void fetchSiteConfig().then((loaded) => {
      if (loaded) setConfig(loaded);
      setLoadingConfig(false);
    });
  }, []);

  useEffect(() => {
    if (!previewLive) {
      setPreviewGlobalTheme(null);
      return;
    }
    setPreviewGlobalTheme({
      themeId: isValidThemeId(config.siteTheme) ? config.siteTheme : "obsidian",
      accentColor: sanitizeHexColor(config.siteAccentColor),
      backdropStyle: isValidBackdropStyle(config.siteBackdrop) ? config.siteBackdrop : "grid",
    });
  }, [previewLive, config.siteTheme, config.siteAccentColor, config.siteBackdrop, setPreviewGlobalTheme]);

  useEffect(() => {
    return () => setPreviewGlobalTheme(null);
  }, [setPreviewGlobalTheme]);

  const handleAddAd = () => {
    setAds([
      ...ads,
      {
        id: Date.now(),
        tag: "Event",
        title: "New Announcement",
        desc: "Session preview announcement.",
        image:
          "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop",
        link: "#",
      },
    ]);
  };

  const removeAd = (id: number) => {
    setAds(ads.filter((a) => a.id !== id));
  };

  const updateAd = (id: number, field: string, value: string) => {
    setAds(ads.map((a) => (a.id === id ? { ...a, [field]: value } : a)));
  };

  const handleSave = async () => {
    if (!user || !isFirebaseBacked) {
      addToast("Dev Preview mode cannot persist site_config to Firestore.", "error");
      return;
    }
    setSaving(true);
    try {
      await saveSiteConfig(config);
      await recordAuditLog({
        actorName: user.name,
        action: "SITE_CONFIG_UPDATE",
        target: "site_config/public_settings",
        details: `maintenanceMode=${config.maintenanceMode}, maxPlayers=${config.maxPlayers}, multiplier=${config.globalMultiplier}, theme=${config.siteTheme || "obsidian"}, backdrop=${config.siteBackdrop || "grid"}`,
      });
      setPreviewLive(false);
      addSystemLog("SUCCESS", "Updated site_config/public_settings in Firestore.");
      addToast("Global site configuration saved to Firestore.", "success");
    } catch (err) {
      const msg = mapFirestoreActionError(
        err,
        "Firestore rejected site_config write (requires /admins/{uid})."
      );
      addSystemLog("ERROR", msg);
      addToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full overflow-y-auto pr-2 custom-scrollbar"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h3 className="text-lg font-serif italic text-white/90">
            Site Config & Announcements
          </h3>
          <p className="text-xs text-white/50 font-mono mt-1">
            {loadingConfig
              ? "Loading site_config/public_settings..."
              : "Core settings persist to Firestore site_config/public_settings (requires Root Admin /admins/{uid})."}
          </p>
        </div>
        <button
          onClick={() => setIsConfirmOpen(true)}
          disabled={saving}
          className="text-[10px] uppercase tracking-wider bg-red-500/10 border border-red-500/30 text-red-500 px-6 py-3 rounded hover:bg-red-500/20 transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          {saving ? "Saving..." : "Save to Firestore"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111] border border-[#222] rounded-md p-6 space-y-5">
          <h4 className="text-[10px] uppercase tracking-widest text-[#D4AF37] mb-2 font-mono border-b border-[#222] pb-2">
            Firestore Site Settings
          </h4>

          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-white/90">Maintenance Mode</h4>
              <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">
                Marks maintenance flag in public_settings.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setConfig({ ...config, maintenanceMode: !config.maintenanceMode })
              }
              className={`w-12 h-6 rounded-full transition-colors relative ${
                config.maintenanceMode ? "bg-red-500" : "bg-[#333]"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${
                  config.maintenanceMode ? "left-7" : "left-1"
                }`}
              ></div>
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-[#222] pt-4">
            <div>
              <h4 className="text-sm font-medium text-white/90">Whitelist Flag</h4>
              <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">
                Stored in Firestore; requires game bridge to enforce in-game.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setConfig({ ...config, whitelistEnforced: !config.whitelistEnforced })
              }
              className={`w-12 h-6 rounded-full transition-colors relative ${
                config.whitelistEnforced ? "bg-[#D4AF37]" : "bg-[#333]"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${
                  config.whitelistEnforced ? "left-7" : "left-1"
                }`}
              ></div>
            </button>
          </div>

          <div className="border-t border-[#222] pt-4">
            <label className="text-[10px] uppercase tracking-widest text-white/70 block mb-2 font-mono">
              Max Concurrent Players
            </label>
            <input
              type="number"
              min={1}
              max={100000}
              value={config.maxPlayers}
              onChange={(e) =>
                setConfig({ ...config, maxPlayers: Number(e.target.value) || 1 })
              }
              className="bg-black border border-[#333] rounded px-4 py-2 text-sm text-white w-full focus:border-red-500/50 outline-none transition-colors"
            />
          </div>

          <div className="border-t border-[#222] pt-4">
            <label className="text-[10px] uppercase tracking-widest text-white/70 block mb-2 font-mono">
              Global XP Multiplier
            </label>
            <input
              type="number"
              step="0.1"
              min={0.1}
              max={20}
              value={config.globalMultiplier}
              onChange={(e) =>
                setConfig({
                  ...config,
                  globalMultiplier: Number(e.target.value) || 1.0,
                })
              }
              className="bg-black border border-[#333] rounded px-4 py-2 text-sm text-white w-full focus:border-red-500/50 outline-none transition-colors"
            />
          </div>

          <div className="border-t border-[#222] pt-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-[10px] uppercase tracking-widest text-[#D4AF37] font-mono">
                  Global Website Theme &amp; Backdrop
                </h4>
                <p className="text-[10px] text-white/40 mt-0.5">
                  Sets default site color &amp; backdrop for all visitors.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLive((prev) => !prev)}
                className={`text-[9px] uppercase tracking-wider px-2.5 py-1 rounded border transition-colors ${
                  previewLive
                    ? "bg-[#D4AF37]/20 border-[#D4AF37] text-[#D4AF37]"
                    : "border-[#333] text-white/60 hover:text-white"
                }`}
              >
                {previewLive ? "Previewing Live" : "Live Preview"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {THEME_PRESET_LIST.map((preset) => {
                const active = (config.siteTheme || "obsidian") === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        siteTheme: preset.id as SiteThemeId,
                        siteAccentColor: undefined,
                      })
                    }
                    className={`flex items-center gap-2.5 p-2.5 rounded border text-left transition-colors ${
                      active
                        ? "border-[#D4AF37] bg-white/5 text-white"
                        : "border-[#222] bg-black/40 text-white/60 hover:text-white"
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded border border-white/15 shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: preset.bg }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: preset.accent }}
                      />
                    </span>
                    <span className="text-[11px] font-medium truncate">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(["grid", "ambient", "solid"] as BackdropStyle[]).map((style) => {
                const active = (config.siteBackdrop || "grid") === style;
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setConfig({ ...config, siteBackdrop: style })}
                    className={`px-3 py-2 rounded border text-[10px] uppercase tracking-wider font-mono transition-colors ${
                      active
                        ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]"
                        : "border-[#222] bg-black/40 text-white/55 hover:text-white"
                    }`}
                  >
                    {style}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="admin-global-accent"
                  className="text-[10px] uppercase tracking-widest text-white/60 font-mono"
                >
                  Global Accent
                </label>
                <input
                  id="admin-global-accent"
                  type="color"
                  value={
                    sanitizeHexColor(config.siteAccentColor) ||
                    SITE_THEMES[
                      isValidThemeId(config.siteTheme) ? config.siteTheme : "obsidian"
                    ].accent
                  }
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      siteAccentColor: e.target.value.toUpperCase(),
                    })
                  }
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border border-[#333]"
                />
                <span className="text-[11px] font-mono text-white/70">
                  {sanitizeHexColor(config.siteAccentColor) || "Preset Default"}
                </span>
              </div>
              {config.siteAccentColor && (
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, siteAccentColor: undefined })}
                  className="text-[10px] text-white/50 hover:text-white underline"
                >
                  Clear custom
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="bg-[#111] border border-[#222] rounded-md p-6 flex flex-col">
          <div className="flex items-center justify-between border-b border-[#222] pb-2 mb-4">
            <div>
              <h4 className="text-[10px] uppercase tracking-widest text-[#D4AF37] font-mono">
                Announcements Preview
              </h4>
              <p className="text-[10px] text-white/40 font-mono">
                Local session state only (CMS collection not yet provisioned)
              </p>
            </div>
            <button
              onClick={handleAddAd}
              className="text-[10px] uppercase tracking-wider text-green-400 hover:text-green-300 transition-colors"
            >
              + Add Item
            </button>
          </div>

          <div className="space-y-4 flex-1">
            {ads.map((ad) => (
              <div key={ad.id} className="bg-black border border-[#333] rounded p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <input
                    className="bg-transparent border-b border-[#444] text-sm text-white/90 focus:border-[#D4AF37] outline-none"
                    value={ad.title}
                    onChange={(e) => updateAd(ad.id, "title", e.target.value)}
                    placeholder="Title"
                  />
                  <button
                    onClick={() => removeAd(ad.id)}
                    className="text-[9px] uppercase tracking-widest px-2 py-1 rounded bg-red-500/10 text-red-500 border border-red-500/30"
                  >
                    Delete
                  </button>
                </div>
                <input
                  className="w-full bg-[#111] border border-[#222] text-xs text-white/70 p-2 rounded outline-none focus:border-[#D4AF37]"
                  value={ad.desc}
                  onChange={(e) => updateAd(ad.id, "desc", e.target.value)}
                  placeholder="Description"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => void handleSave()}
        title="Save Site Config to Firestore?"
        description="This writes your settings to Firestore site_config/public_settings. Requires a valid Firebase Root Admin (/admins/{uid}) session."
        confirmText="Save Config"
        destructive={true}
        countdownSeconds={3}
      />
    </motion.div>
  );
}

function TicketActionLog() {
  const { systemLogs } = React.useContext(AdminContext);
  const { user, isFirebaseBacked } = useAuth();
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [auditError, setAuditError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !isFirebaseBacked) {
      setAuditLogs([]);
      setAuditError(null);
      return;
    }
    const unsub = subscribeToAuditLogs(
      (logs) => {
        setAuditLogs(logs);
        setAuditError(null);
      },
      (err) => {
        setAuditError(mapFirestoreActionError(err, "Unable to load audit_logs from Firestore."));
      }
    );
    return () => unsub();
  }, [user, isFirebaseBacked]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex flex-col h-full gap-4"
    >
      <div>
        <h3 className="text-lg font-serif italic text-white/90">
          Audit &amp; Session Action Log
        </h3>
        <p className="text-xs text-white/50 font-mono mt-1">
          Live Firestore <code className="text-white/80">audit_logs</code> stream paired with local session operations.
        </p>
      </div>

      {auditError && (
        <div className="p-3 border border-red-500/30 bg-red-500/10 rounded text-xs text-red-300 font-mono">
          {auditError}
        </div>
      )}

      <div className="flex-1 border border-[#222] bg-[#111] rounded-md overflow-y-auto p-4 space-y-2 font-mono text-xs max-h-[480px] custom-scrollbar">
        {auditLogs.map((entry) => (
          <div
            key={entry.id}
            className="p-3 border border-[#222] bg-black/60 rounded flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <span className="text-red-400 mr-2">[{entry.action}]</span>
              <span className="text-white/90">{entry.details}</span>
              <span className="text-white/40 ml-2">({entry.target})</span>
            </div>
            <span className="text-white/45 whitespace-nowrap">
              {entry.actorName} • {new Date(entry.createdAt).toLocaleString()}
            </span>
          </div>
        ))}
        {systemLogs.map((log, i) => (
          <div
            key={`session-${i}`}
            className="p-3 border border-[#222] bg-black/40 rounded flex items-start justify-between gap-4"
          >
            <span className="text-white/75">{log.msg}</span>
            <span className="text-white/40 whitespace-nowrap">
              {log.time} • {log.type}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function StaffManagement() {
  const { user, isFirebaseBacked } = useAuth();
  const { addToast } = useToast();
  const { addSystemLog } = React.useContext(AdminContext);
  const [targetUid, setTargetUid] = useState("");
  const [targetRole, setTargetRole] = useState<UserRole>(UserRole.STAFF_INITIATE);
  const [submitting, setSubmitting] = useState(false);

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isFirebaseBacked) {
      addToast("Dev Preview mode cannot assign roles in Firestore.", "error");
      return;
    }
    setSubmitting(true);
    try {
      await assignStaffRole(targetUid, targetRole);
      await recordAuditLog({
        actorName: user.name,
        action: "ROLE_ASSIGN",
        target: targetUid.trim(),
        details: `Assigned role level ${targetRole} (${UserRole[targetRole]})`,
      });
      addSystemLog(
        "SUCCESS",
        `Assigned role ${UserRole[targetRole]} (Level ${targetRole}) to UID ${targetUid.trim()}.`
      );
      addToast(`Role ${UserRole[targetRole]} saved to Firestore roles/${targetUid.trim()}.`, "success");
      setTargetUid("");
    } catch (err) {
      const msg = mapFirestoreActionError(
        err,
        "Firestore rejected role update (requires /admins/{uid} document)."
      );
      addSystemLog("ERROR", msg);
      addToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full gap-6"
    >
      <div>
        <h3 className="text-lg font-serif italic text-white/90">
          Authoritative Role Management
        </h3>
        <p className="text-xs text-white/50 font-mono mt-1">
          Assign or revoke staff clearance levels (1–6) in Firestore <code className="text-white/80">roles/{"{uid}"}</code>.
        </p>
      </div>

      <div className="bg-red-500/10 border border-red-500/30 rounded-md p-4 flex items-start gap-3 text-xs text-red-200/90 leading-relaxed">
        <ShieldAlert size={18} className="text-red-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold uppercase tracking-wider text-red-400 block mb-1">
            Root Admin Protection Active
          </span>
          Per hardened <code className="text-white">firestore.rules</code>, client applications can never write to <code className="text-white">/admins/{"{uid}"}</code> (<code className="text-white">allow write: if false</code>) and cannot list all users. Root Admin grants/revocations must be performed by the project owner in Firebase Console or via Admin SDK.
        </div>
      </div>

      <form
        onSubmit={handleAssignRole}
        className="bg-[#111] border border-[#222] rounded-md p-6 space-y-4 max-w-xl"
      >
        <div>
          <label className="text-[10px] uppercase tracking-widest text-white/60 block mb-2 font-mono">
            Target User Firebase UID
          </label>
          <input
            type="text"
            required
            value={targetUid}
            onChange={(e) => setTargetUid(e.target.value)}
            placeholder="e.g. k8xP2m..."
            className="w-full bg-black border border-[#333] rounded px-4 py-2.5 text-sm text-white font-mono focus:border-red-500 outline-none"
          />
        </div>

        <div>
          <label className="text-[10px] uppercase tracking-widest text-white/60 block mb-2 font-mono">
            Clearance Level (1–6)
          </label>
          <select
            value={targetRole}
            onChange={(e) => setTargetRole(Number(e.target.value) as UserRole)}
            className="w-full bg-black border border-[#333] rounded px-4 py-2.5 text-sm text-white focus:border-red-500 outline-none"
          >
            <option value={UserRole.USER}>Level 1 — Standard User (Revoke Staff)</option>
            <option value={UserRole.PARTNERSHIP}>Level 2 — Partnership / Trusted</option>
            <option value={UserRole.STAFF_INITIATE}>Level 3 — Initiate Staff</option>
            <option value={UserRole.STAFF_SENIOR}>Level 4 — Senior Staff</option>
            <option value={UserRole.STAFF_EXECUTIVE}>Level 5 — Executive Staff</option>
            <option value={UserRole.STAFF_HEAD}>Level 6 — Head of Staff</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 bg-red-500 text-black text-[10px] uppercase tracking-widest font-bold rounded hover:bg-red-400 transition-colors disabled:opacity-50"
        >
          {submitting ? "Updating Firestore..." : "Apply Role in Firestore"}
        </button>
      </form>
    </motion.div>
  );
}

function SectionEditor() {
  const { addToast } = useToast();
  const { addSystemLog } = React.useContext(AdminContext);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full gap-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-serif italic text-white/90">
            Static Content Governance
          </h3>
          <p className="text-xs text-white/50 font-mono mt-1">
            Public marketing copy and rules are currently version-controlled in <code className="text-white/80">src/data.ts</code>.
          </p>
        </div>
        <button
          onClick={() => setIsConfirmOpen(true)}
          className="text-[10px] uppercase tracking-wider bg-[#1a1a1a] border border-[#333] text-white/80 px-4 py-2 rounded hover:border-[#D4AF37] transition-colors"
        >
          Check CMS Status
        </button>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/30 rounded p-5 flex items-start gap-3 text-blue-300">
        <Info size={18} className="mt-0.5 shrink-0" />
        <div className="space-y-2 text-xs leading-relaxed">
          <h5 className="font-bold uppercase tracking-wider">
            CMS Firestore Collection Not Provisioned
          </h5>
          <p className="text-blue-200/80">
            Unlike global runtime flags (<code className="text-white">site_config/public_settings</code>), hero copy, projects, and rules are currently served statically from the GitHub Pages build bundle so public visitors never encounter missing-document failures or unauthorized text tampering.
          </p>
        </div>
      </div>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          addSystemLog("INFO", "Checked CMS status: static content served from repository build (src/data.ts).");
          addToast("Public editorial sections are build-managed in src/data.ts.", "info");
        }}
        title="Static Editorial Mode"
        description="Dynamic CMS publishing is intentionally disabled until a dedicated cms_content Firestore schema and sanitization pipeline are approved."
        confirmText="Acknowledge"
        destructive={false}
      />
    </motion.div>
  );
}
