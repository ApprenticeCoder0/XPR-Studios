import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  Shield,
  BarChart3,
  Clock,
  ArrowRight,
  Settings,
  FileText,
  Cpu,
  Map,
  AlertTriangle,
} from "lucide-react";
import { LiveMap } from "./LiveMap";
import { RoleBadge } from "./RoleBadge";
import { AdvancedFeatures } from "./AdvancedFeatures";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import {
  getTicketStatusBadgeStyle,
  mapFirestoreActionError,
  mapFirestoreTicketError,
} from "../utils/support";
import {
  fetchTicketById,
  subscribeToStaffTickets,
  updateTicketStatus,
  recordAuditLog,
  subscribeToAuditLogs,
  subscribeToBans,
  fetchSiteConfig,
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

interface SessionActionEntry {
  id: number;
  time: string;
  action: string;
  target: string;
  actor: string;
}

export function StaffPanel() {
  const { user, logout, isFirebaseBacked } = useAuth();
  const [activeTab, setActiveTab] = useState("tickets");
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [sessionActions, setSessionActions] = useState<SessionActionEntry[]>([]);

  const addSessionAction = (action: string, target: string) => {
    setSessionActions((prev) => [
      {
        id: Date.now(),
        time: new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        action,
        target,
        actor: user?.name || "Staff",
      },
      ...prev,
    ]);
  };

  if (!user || user.role < UserRole.STAFF_INITIATE) {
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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="p-6 sm:p-12 max-w-7xl mx-auto flex flex-col w-full"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 border-b border-[#222] pb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center border border-[#D4AF37]/30 shadow-[0_0_15px_rgba(212,175,55,0.1)]">
            <Cpu className="text-[#D4AF37]" size={24} />
          </div>
          <div>
            <h2 className="text-3xl font-serif italic tracking-wide text-white/90">
              Staff Operations
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`w-2 h-2 rounded-full ${
                  isFirebaseBacked ? "bg-green-500" : "bg-yellow-500"
                }`}
              ></span>
              <p className="text-[10px] text-[#D4AF37] uppercase tracking-widest font-mono">
                {isFirebaseBacked
                  ? `Firebase Auth Session • Level ${user.role}`
                  : `Dev Preview Session • Level ${user.role} (Read/Write Isolated)`}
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
            <div className="w-8 h-8 rounded-full border border-[#333] bg-[#222] flex items-center justify-center text-xs font-serif italic text-[#D4AF37]">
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
            {user.role >= UserRole.STAFF_INITIATE && (
              <TabButton
                active={activeTab === "live_map"}
                onClick={() => setActiveTab("live_map")}
                icon={Map}
                label="Live Map"
              />
            )}
            {user.role >= UserRole.STAFF_SENIOR && (
              <TabButton
                active={activeTab === "overview"}
                onClick={() => setActiveTab("overview")}
                icon={BarChart3}
                label="Operations Overview"
              />
            )}
            {user.role >= UserRole.STAFF_SENIOR && (
              <TabButton
                active={activeTab === "advanced"}
                onClick={() => setActiveTab("advanced")}
                icon={Settings}
                label="Advanced Modules"
              />
            )}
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
                        onAction={addSessionAction}
                      />
                    );
                  case "action_log":
                    return (
                      <TicketActionLog
                        key="action_log"
                        entries={sessionActions}
                      />
                    );
                  case "overview":
                    return <StaffOverview key="overview" />;
                  case "live_map":
                    return <LiveMap userRole={user.role} />;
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
          ? "text-[#D4AF37] bg-[#1a1a1a]"
          : "hover:bg-[#1a1a1a] text-white/60 hover:text-white/90"
      }`}
    >
      {active && (
        <motion.div
          layoutId="activeTabIndicatorStaff"
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D4AF37] shadow-[0_0_8px_#D4AF37]"
        />
      )}
      <Icon
        size={16}
        className={`relative z-10 ${active ? "text-[#D4AF37]" : "text-white/40"}`}
      />
      <span className="relative z-10">{label}</span>
    </button>
  );
}

function TicketCenter({
  selectedTicket,
  setSelectedTicket,
  onAction,
}: {
  selectedTicket: Ticket | null;
  setSelectedTicket: (ticket: Ticket | null) => void;
  onAction: (action: string, target: string) => void;
  key?: React.Key;
}) {
  const { user, isFirebaseBacked } = useAuth();
  const { addToast } = useToast();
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
      addToast("Sign in with an authorized Firebase Staff account to fetch tickets.", "error");
      return;
    }
    setSearching(true);
    try {
      const found = await fetchTicketById(lookupId);
      if (!found) {
        addToast("No ticket document found for that ID.", "error");
      } else {
        setSelectedTicket(found);
      }
    } catch (err) {
      addToast(
        mapFirestoreActionError(err, "Failed to look up ticket (permission or network error)."),
        "error"
      );
    } finally {
      setSearching(false);
    }
  };

  const handleUpdateTicket = async () => {
    if (!selectedTicket || !user) return;
    if (!isFirebaseBacked) {
      addToast("Dev Preview mode cannot modify Firestore tickets.", "error");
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
        action: "TICKET_UPDATE",
        target: selectedTicket.id,
        details: `Updated status to ${nextSituation} (${nextGrade})`,
      });
      const updated = {
        ...selectedTicket,
        situation: nextSituation,
        grade: nextGrade,
        staffResponse: responseText,
        assignedStaffId: user.id,
      };
      setSelectedTicket(updated);
      onAction(`Updated Ticket (${nextSituation})`, selectedTicket.id);
      addToast("Ticket updated in Firestore.", "success");
    } catch (err) {
      addToast(
        mapFirestoreActionError(err, "Permission denied or ticket locked."),
        "error"
      );
    } finally {
      setUpdating(false);
    }
  };

  if (selectedTicket) {
    const isResolved = selectedTicket.situation === TicketSituation.RESOLVED;
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
      >
        <button
          onClick={() => setSelectedTicket(null)}
          className="text-[10px] uppercase tracking-wider text-white/50 hover:text-[#D4AF37] transition-colors flex items-center gap-2 mb-6"
        >
          <ArrowRight size={12} className="rotate-180" /> Back to Lookup
        </button>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div>
            <h3 className="text-xl font-serif italic text-white/90">
              {selectedTicket.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="text-[9px] uppercase tracking-wider bg-[#D4AF37]/10 text-[#D4AF37] px-2 py-1 rounded border border-[#D4AF37]/20">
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
          <h4 className="text-[10px] uppercase tracking-widest text-[#D4AF37] mb-4 font-mono">
            Staff Response Protocol
          </h4>
          {isResolved && user?.role !== UserRole.ADMIN && (
            <div className="mb-4 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-xs p-3 rounded">
              This ticket is in terminal Resolved status. Only Root Admin can reopen or modify resolved tickets per Firestore rules.
            </div>
          )}
          <textarea
            rows={4}
            value={responseText}
            onChange={(e) => setResponseText(e.target.value)}
            placeholder="Write an official staff response..."
            className="w-full bg-[#111] border border-[#333] focus:border-[#D4AF37] outline-none rounded p-3 text-sm resize-none transition-colors text-white"
          ></textarea>
          <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
            <div className="flex flex-wrap gap-3">
              <select
                value={nextSituation}
                onChange={(e) => setNextSituation(e.target.value as TicketSituation)}
                className="bg-[#111] border border-[#333] text-[10px] uppercase tracking-wider p-2 rounded outline-none focus:border-[#D4AF37] text-white/80"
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
                className="bg-[#111] border border-[#333] text-[10px] uppercase tracking-wider p-2 rounded outline-none focus:border-[#D4AF37] text-white/80"
              >
                {Object.values(TicketGrade).map((gr) => (
                  <option key={gr} value={gr}>
                    {gr}
                  </option>
                ))}
              </select>
            </div>
            <button
              disabled={updating || (isResolved && user?.role !== UserRole.ADMIN)}
              onClick={handleUpdateTicket}
              className="text-[10px] uppercase tracking-[0.2em] px-6 py-2.5 bg-[#D4AF37] text-black font-bold hover:bg-[#c5a230] transition-colors rounded disabled:opacity-40"
            >
              {updating ? "Saving..." : "Save Ticket Update"}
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-serif italic text-white/90">
            Support Ticket Queue &amp; Lookup
          </h3>
          <p className="text-xs text-white/50 font-mono mt-1">
            Live Firestore ticket queue for verified Staff, plus direct ID triage.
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
            className="w-full bg-black border border-[#333] rounded-md pl-9 pr-3 py-2.5 text-xs text-white outline-none focus:border-[#D4AF37] transition-colors font-mono"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="px-5 py-2.5 bg-[#D4AF37] text-black text-[10px] uppercase tracking-widest font-bold rounded-md hover:bg-[#c5a230] transition-colors disabled:opacity-50"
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
          className="flex-1 bg-[#111] border border-[#222] rounded-md px-3.5 py-2 text-xs text-white outline-none focus:border-[#D4AF37] transition-colors"
        />
        <select
          aria-label="Filter queue by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#111] border border-[#222] rounded-md px-3 py-2 text-xs text-white outline-none focus:border-[#D4AF37]"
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
              Dev Preview session active — sign in with an authorized Firebase Staff account (/roles/&#123;uid&#125; &ge; 3) to load the live Firestore queue.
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
                  className="w-full text-left p-3.5 border border-[#222] bg-black/50 hover:border-[#D4AF37]/50 rounded flex items-center justify-between gap-4 transition-colors"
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
          Live counts read from public Firestore collections.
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
          <p className="text-xl font-serif italic text-[#D4AF37]">
            {siteConfig ? (siteConfig.maintenanceMode ? "Enabled" : "Disabled") : "Not Configured"}
          </p>
        </div>
        <div className="bg-[#111] border border-[#222] p-4 rounded-md">
          <p className="text-[10px] text-white/50 uppercase tracking-wider font-mono mb-1">
            Whitelist Enforcement
          </p>
          <p className="text-xl font-serif italic text-white/90">
            {siteConfig ? (siteConfig.whitelistEnforced ? "Active" : "Open") : "Not Configured"}
          </p>
        </div>
      </div>

      <div className="bg-[#111] border border-[#222] rounded-md p-5 flex items-start gap-3 text-xs text-white/60 leading-relaxed">
        <AlertTriangle size={16} className="text-yellow-400 shrink-0 mt-0.5" />
        <div>
          <span className="text-white/90 font-medium block mb-1">
            Cross-Server Telemetry & Historical Ticket Metrics Pending
          </span>
          Weekly ticket volume charts and in-game server lock controls require a backend analytics aggregator and Roblox Open Cloud webhook bridge. Modifying <code className="text-white/80">site_config/public_settings</code> is restricted to Root Admin clearance.
        </div>
      </div>
    </motion.div>
  );
}

function TicketActionLog({ entries }: { entries: SessionActionEntry[]; key?: React.Key }) {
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
          Live Firestore <code className="text-white/80">audit_logs</code> stream paired with your current session activity.
        </p>
      </div>

      {auditError && (
        <div className="p-3 border border-red-500/30 bg-red-500/10 rounded text-xs text-red-300 font-mono">
          {auditError}
        </div>
      )}

      <div className="flex-1 border border-[#222] bg-[#111] rounded-md overflow-y-auto p-4 space-y-2 max-h-[480px] custom-scrollbar">
        {auditLogs.length === 0 && entries.length === 0 ? (
          <p className="text-xs text-white/40 font-mono text-center py-8">
            No audit operations recorded yet.
          </p>
        ) : (
          <>
            {auditLogs.map((entry) => (
              <div
                key={entry.id}
                className="p-3 border border-[#222] bg-black/60 rounded flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono"
              >
                <div>
                  <span className="text-[#D4AF37] mr-2">[{entry.action}]</span>
                  <span className="text-white/85">{entry.details}</span>
                  <span className="text-white/40 ml-2">({entry.target})</span>
                </div>
                <span className="text-white/45 whitespace-nowrap">
                  {entry.actorName} • {new Date(entry.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="p-3 border border-[#222] bg-black/40 rounded flex items-center justify-between text-xs font-mono"
              >
                <div>
                  <span className="text-[#D4AF37] mr-2">[{entry.time}]</span>
                  <span className="text-white/85">{entry.action}</span>
                  <span className="text-white/40 ml-2">({entry.target})</span>
                </div>
                <span className="text-white/50">{entry.actor}</span>
              </div>
            ))}
          </>
        )}
      </div>
    </motion.div>
  );
}
