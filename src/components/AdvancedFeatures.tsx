import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { UserRole } from "../types";
import {
  Terminal,
  Database,
  Server,
  Users,
  Activity,
  Lock,
  Globe,
  Key,
  FileText,
  Bell,
  MessageSquare,
  Briefcase,
  Compass,
  Archive,
  Box,
  Layers,
  Crosshair,
  ShieldAlert,
  Clock,
  RefreshCw,
  X,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { recordAuditLog } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { mapFirestoreActionError } from "../utils/support";

interface FeatureDefinition {
  id: string;
  name: string;
  role: UserRole;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  category: string;
  type: "input" | "textarea" | "toggle" | "select" | "notice";
  label: string;
  options?: string[];
  action: string;
  destructive?: boolean;
  /** True when the browser can honestly record an audit-log request to Firestore; false when external infrastructure / backend is required */
  auditLoggable: boolean;
  backendRequirement: string;
}

const FEATURES: FeatureDefinition[] = [
  // Senior Staff (Level 4)
  {
    id: "sen1",
    name: "User Mute Request",
    role: UserRole.STAFF_SENIOR,
    icon: MessageSquare,
    category: "Moderation",
    type: "input",
    label: "Target Roblox Username / ID & Reason",
    action: "Record Audit Request",
    auditLoggable: true,
    backendRequirement: "Logs moderation request in Firestore audit_logs; requires Roblox MessagingService webhook to mute in-game.",
  },
  {
    id: "sen2",
    name: "Formal Warning Log",
    role: UserRole.STAFF_SENIOR,
    icon: ShieldAlert,
    category: "Moderation",
    type: "input",
    label: "Target Username & Warning Details",
    action: "Record Warning Log",
    auditLoggable: true,
    backendRequirement: "Persists staff warning entry to Firestore audit_logs.",
  },
  {
    id: "sen3",
    name: "Chat Policy Proposal",
    role: UserRole.STAFF_SENIOR,
    icon: FileText,
    category: "Filters",
    type: "toggle",
    label: "Flag Strict Profanity Review",
    action: "Log Policy Toggle",
    auditLoggable: true,
    backendRequirement: "Records policy review intent in Firestore audit_logs; in-game Roblox TextService filtering runs on Roblox servers.",
  },
  {
    id: "sen5",
    name: "Staff Queue Metrics",
    role: UserRole.STAFF_SENIOR,
    icon: Activity,
    category: "Metrics",
    type: "notice",
    label: "Cross-User Analytics Require Backend Aggregation",
    action: "Unavailable",
    auditLoggable: false,
    backendRequirement: "Requires Cloud Function or scheduled Firestore aggregation index.",
  },

  // Executive Staff (Level 5)
  {
    id: "exec1",
    name: "Global Announcement",
    role: UserRole.STAFF_EXECUTIVE,
    icon: Bell,
    category: "Comms",
    type: "textarea",
    label: "Broadcast Message",
    action: "Log Broadcast Request",
    auditLoggable: true,
    backendRequirement: "Records announcement in Firestore audit_logs; requires Roblox MessagingService backend relay to reach live servers.",
  },
  {
    id: "exec2",
    name: "District Spawn Override",
    role: UserRole.STAFF_EXECUTIVE,
    icon: Compass,
    category: "Game World",
    type: "select",
    options: ["Shiganshina Gate", "Trost District", "Cadet Grounds"],
    label: "Requested Default Spawn",
    action: "Log Spawn Request",
    auditLoggable: true,
    backendRequirement: "Logs configuration intent; live teleport/spawn state requires game-server webhook.",
  },
  {
    id: "exec6",
    name: "Whitelist Policy Notice",
    role: UserRole.STAFF_EXECUTIVE,
    icon: Lock,
    category: "Access",
    type: "notice",
    label: "Whitelist toggle is persisted in Admin > Content & Config (site_config/public_settings).",
    action: "Managed in Config",
    auditLoggable: false,
    backendRequirement: "Use Admin > Content & Config tab to update Firestore site_config directly.",
  },
  {
    id: "exec9",
    name: "World Weather Event",
    role: UserRole.STAFF_EXECUTIVE,
    icon: Globe,
    category: "Game World",
    type: "select",
    options: ["Clear", "Rain", "Storm", "Fog"],
    label: "Requested Weather State",
    action: "Log Weather Request",
    auditLoggable: true,
    backendRequirement: "Logs event intent in Firestore audit_logs; requires Roblox server listener.",
  },

  // Head Staff (Level 6)
  {
    id: "head3",
    name: "Rules Revision Log",
    role: UserRole.STAFF_HEAD,
    icon: FileText,
    category: "Content",
    type: "textarea",
    label: "Proposed Rule Update",
    action: "Record Revision Note",
    auditLoggable: true,
    backendRequirement: "Records rule change proposal in Firestore audit_logs.",
  },
  {
    id: "head4",
    name: "Discord Webhook Sync",
    role: UserRole.STAFF_HEAD,
    icon: Server,
    category: "Integration",
    type: "notice",
    label: "Discord Bot & Ban Webhook Relay",
    action: "Backend Required",
    auditLoggable: false,
    backendRequirement: "Must be hosted on Cloud Functions / Cloud Run with server-side Discord bot secrets (never client-side).",
  },
  {
    id: "head5",
    name: "Anticheat Thresholds",
    role: UserRole.STAFF_HEAD,
    icon: Crosshair,
    category: "Security",
    type: "notice",
    label: "Roblox Server Anticheat Tuning",
    action: "Backend Required",
    auditLoggable: false,
    backendRequirement: "Requires authenticated Roblox Open Cloud DataStore / Universe API endpoint.",
  },
  {
    id: "head10",
    name: "Regiment Event Trigger",
    role: UserRole.STAFF_HEAD,
    icon: Briefcase,
    category: "Game World",
    type: "select",
    options: ["Wall Breach Drill", "Expedition Briefing", "Double Training XP"],
    label: "Scheduled Event",
    action: "Log Event Trigger",
    auditLoggable: true,
    backendRequirement: "Records scheduled event in Firestore audit_logs; requires Roblox backend consumer.",
  },
  {
    id: "head15",
    name: "Roblox Store Sync",
    role: UserRole.STAFF_HEAD,
    icon: RefreshCw,
    category: "Integration",
    type: "notice",
    label: "Marketplace / Gamepass Verification",
    action: "Backend Required",
    auditLoggable: false,
    backendRequirement: "Requires server-side Roblox Open Cloud verification; never trust client assertions.",
  },

  // Admin (Level 7)
  {
    id: "adm1",
    name: "Roblox Open Cloud Bridge",
    role: UserRole.ADMIN,
    icon: Server,
    category: "System",
    type: "notice",
    label: "User Restrictions & MessagingService API",
    action: "Backend Required",
    auditLoggable: false,
    backendRequirement: "Requires Cloud Function / Cloud Run proxy holding ROBLOX_OPEN_CLOUD_KEY.",
  },
  {
    id: "adm2",
    name: "Cloud Run / SSH Ops",
    role: UserRole.ADMIN,
    icon: Terminal,
    category: "System",
    type: "notice",
    label: "Direct Infrastructure Access Disabled in Browser",
    action: "Unavailable",
    destructive: true,
    auditLoggable: false,
    backendRequirement: "Infrastructure operations must be executed via authenticated GCP CLI / CI/CD pipelines, never browser shells.",
  },
  {
    id: "adm5",
    name: "Secret & Key Rotation",
    role: UserRole.ADMIN,
    icon: Key,
    category: "Security",
    type: "notice",
    label: "API Key & Credential Lifecycle",
    action: "Console Only",
    destructive: true,
    auditLoggable: false,
    backendRequirement: "Rotate credentials directly in Google Cloud Console & Firebase Console Secret Manager.",
  },
  {
    id: "adm9",
    name: "Database Governance",
    role: UserRole.ADMIN,
    icon: Database,
    category: "Database",
    type: "notice",
    label: "Schema & Firestore Rules Deployment",
    action: "CLI / Console Only",
    destructive: true,
    auditLoggable: false,
    backendRequirement: "Deploy audited firestore.rules via Firebase CLI after owner review.",
  },
  {
    id: "adm10",
    name: "Live Telemetry Stream",
    role: UserRole.ADMIN,
    icon: Layers,
    category: "Metrics",
    type: "notice",
    label: "Instance Health & Player Telemetry",
    action: "Backend Required",
    auditLoggable: false,
    backendRequirement: "Requires server-side telemetry ingestion from Roblox game servers.",
  },
  {
    id: "adm11",
    name: "Archive & Retention",
    role: UserRole.ADMIN,
    icon: Archive,
    category: "Database",
    type: "notice",
    label: "Automated LGPD Deletion & Export Jobs",
    action: "Backend Required",
    auditLoggable: false,
    backendRequirement: "Requires scheduled Cloud Function with Firebase Admin SDK.",
  },
  {
    id: "adm12",
    name: "Maintenance Schedule",
    role: UserRole.ADMIN,
    icon: Clock,
    category: "System",
    type: "notice",
    label: "Windowed Maintenance Notifications",
    action: "Managed in Config",
    auditLoggable: false,
    backendRequirement: "Toggle Maintenance Mode directly in Content & Config tab.",
  },
  {
    id: "adm13",
    name: "Item & Loadout Registry",
    role: UserRole.ADMIN,
    icon: Box,
    category: "Game World",
    type: "notice",
    label: "Server-Authoritative Inventory DataStores",
    action: "Backend Required",
    auditLoggable: false,
    backendRequirement: "Requires Roblox Open Cloud DataStore v2 backend API.",
  },
  {
    id: "adm14",
    name: "Faction Governance",
    role: UserRole.ADMIN,
    icon: Users,
    category: "Management",
    type: "notice",
    label: "Regiment Roster & Rank Synchronization",
    action: "Backend Required",
    auditLoggable: false,
    backendRequirement: "Requires Roblox Group / Open Cloud backend integration.",
  },
];

export function AdvancedFeatures({ userRole }: { userRole: UserRole }) {
  const { user, isFirebaseBacked } = useAuth();
  const { addToast } = useToast();
  const [selectedFeature, setSelectedFeature] = useState<FeatureDefinition | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [actionValue, setActionValue] = useState("");
  const [actionToggle, setActionToggle] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loggedSuccess, setLoggedSuccess] = useState(false);

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsModalOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isModalOpen]);

  const handleOpen = (feat: FeatureDefinition) => {
    setSelectedFeature(feat);
    setActionValue("");
    setActionToggle(false);
    setLoggedSuccess(false);
    setIsModalOpen(true);
  };

  const handleExecute = async () => {
    if (!selectedFeature) return;

    if (!selectedFeature.auditLoggable) {
      addToast(selectedFeature.backendRequirement, "info");
      return;
    }

    if (!user || !isFirebaseBacked) {
      addToast(
        "Dev Preview mode cannot write to Firestore. Sign in with a real authorized Firebase Staff/Admin account.",
        "error"
      );
      return;
    }

    const detailValue =
      selectedFeature.type === "toggle"
        ? `Toggle set to ${actionToggle ? "ENABLED" : "DISABLED"}`
        : actionValue.trim();

    if (!detailValue) {
      addToast("Please provide details before recording this audit entry.", "error");
      return;
    }

    setSubmitting(true);
    try {
      await recordAuditLog({
        actorName: user.name,
        action: selectedFeature.id.toUpperCase(),
        target: selectedFeature.name,
        details: detailValue,
      });
      setLoggedSuccess(true);
      addToast("Entry recorded to Firestore audit_logs (awaiting game-server webhook consumer).", "success");
    } catch (err) {
      addToast(
        mapFirestoreActionError(
          err,
          "Firestore rejected this audit write (requires active Staff/Admin rules)."
        ),
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const allowedFeatures = FEATURES.filter((f) => userRole >= f.role);

  const roleColors: Record<number, string> = {
    [UserRole.STAFF_SENIOR]: "border-blue-500/30 text-blue-400 hover:bg-blue-500/10",
    [UserRole.STAFF_EXECUTIVE]: "border-purple-500/30 text-purple-400 hover:bg-purple-500/10",
    [UserRole.STAFF_HEAD]: "border-orange-500/30 text-orange-400 hover:bg-orange-500/10",
    [UserRole.ADMIN]: "border-red-500/30 text-red-400 hover:bg-red-500/10",
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
        <div>
          <h3 className="text-lg font-serif italic text-white/90">
            Advanced Operational Capabilities
          </h3>
          <p className="text-[11px] text-white/50 font-mono mt-0.5">
            Modules clearly distinguish Firestore audit-logged requests from external backend integrations. Simulated execution is disabled.
          </p>
        </div>
        <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono whitespace-nowrap">
          {allowedFeatures.length} Modules
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 overflow-y-auto pr-2 custom-scrollbar pb-10">
        {allowedFeatures.map((feat) => {
          const Icon = feat.icon;
          const colorClass =
            roleColors[feat.role] || "border-white/10 text-white/60 hover:bg-white/5";

          return (
            <button
              type="button"
              key={feat.id}
              onClick={() => handleOpen(feat)}
              className={`text-left bg-[#111] border rounded-md p-4 cursor-pointer transition-all duration-300 group flex flex-col justify-between ${colorClass}`}
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <Icon
                    size={18}
                    className="opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-transform"
                  />
                  <span className="text-[8px] uppercase tracking-widest bg-black/50 px-1.5 py-0.5 rounded border border-white/10">
                    {feat.category}
                  </span>
                </div>
                <h4 className="text-xs font-medium uppercase tracking-wide mb-1">
                  {feat.name}
                </h4>
              </div>
              <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between w-full">
                <span className="text-[9px] text-white/40 font-mono">
                  Lvl {feat.role}
                </span>
                <span
                  className={`text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded font-mono ${
                    feat.auditLoggable
                      ? "bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30"
                      : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                  }`}
                >
                  {feat.auditLoggable ? "Audit Log" : "Backend Req."}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {isModalOpen && selectedFeature && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={selectedFeature.name}
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-[#0C0C0C] border border-[#333] rounded-md p-6 relative shadow-2xl"
            >
              <button
                type="button"
                aria-label="Close module dialog"
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-4 border-b border-[#222] pb-4">
                <selectedFeature.icon
                  size={20}
                  className={selectedFeature.destructive ? "text-red-500" : "text-[#D4AF37]"}
                />
                <div>
                  <h3 className="text-sm font-medium uppercase tracking-wider">
                    {selectedFeature.name}
                  </h3>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-mono">
                    {selectedFeature.category}
                  </p>
                </div>
              </div>

              {!loggedSuccess ? (
                <div className="space-y-5">
                  <div className="bg-black border border-[#222] rounded p-3 flex items-start gap-2.5 text-[11px] text-white/60 leading-relaxed">
                    <AlertTriangle size={14} className="text-yellow-400 shrink-0 mt-0.5" />
                    <span>{selectedFeature.backendRequirement}</span>
                  </div>

                  {selectedFeature.type === "input" && (
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-white/70 block mb-2 font-mono">
                        {selectedFeature.label}
                      </label>
                      <input
                        type="text"
                        value={actionValue}
                        onChange={(e) => setActionValue(e.target.value)}
                        className="bg-black border border-[#333] rounded px-3 py-2 text-sm text-white w-full focus:border-[#D4AF37] outline-none transition-colors"
                        placeholder="Enter details for audit log..."
                      />
                    </div>
                  )}

                  {selectedFeature.type === "textarea" && (
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-white/70 block mb-2 font-mono">
                        {selectedFeature.label}
                      </label>
                      <textarea
                        rows={4}
                        value={actionValue}
                        onChange={(e) => setActionValue(e.target.value)}
                        className="bg-black border border-[#333] rounded px-3 py-2 text-sm text-white w-full focus:border-[#D4AF37] outline-none transition-colors resize-none font-mono"
                        placeholder="Enter details for audit log..."
                      />
                    </div>
                  )}

                  {selectedFeature.type === "toggle" && (
                    <div className="flex items-center justify-between bg-black border border-[#222] p-3 rounded">
                      <span className="text-xs text-white/80">{selectedFeature.label}</span>
                      <button
                        type="button"
                        onClick={() => setActionToggle(!actionToggle)}
                        className={`w-10 h-5 rounded-full transition-colors relative ${
                          actionToggle ? "bg-[#D4AF37]" : "bg-[#333]"
                        }`}
                      >
                        <div
                          className={`w-3 h-3 rounded-full bg-white absolute top-1 transition-all ${
                            actionToggle ? "left-6" : "left-1"
                          }`}
                        ></div>
                      </button>
                    </div>
                  )}

                  {selectedFeature.type === "select" && selectedFeature.options && (
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-white/70 block mb-2 font-mono">
                        {selectedFeature.label}
                      </label>
                      <select
                        value={actionValue}
                        onChange={(e) => setActionValue(e.target.value)}
                        className="bg-black border border-[#333] rounded px-3 py-2 text-sm text-white w-full focus:border-[#D4AF37] outline-none transition-colors"
                      >
                        <option value="">-- Select Option --</option>
                        {selectedFeature.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selectedFeature.type === "notice" && (
                    <div className="bg-black border border-[#333] rounded p-3 text-xs text-white/70 font-mono text-center">
                      {selectedFeature.label}
                    </div>
                  )}

                  <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#222]">
                    <button
                      onClick={() => setIsModalOpen(false)}
                      className="text-[10px] uppercase tracking-wider text-white/50 hover:text-white transition-colors"
                    >
                      Close
                    </button>
                    {selectedFeature.auditLoggable && (
                      <button
                        disabled={submitting}
                        onClick={handleExecute}
                        className="text-[10px] uppercase tracking-wider px-4 py-2 rounded transition-colors font-bold bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30 hover:bg-[#D4AF37]/20 disabled:opacity-50"
                      >
                        {submitting ? "Recording..." : selectedFeature.action}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-6 flex flex-col items-center justify-center text-center">
                  <div className="w-12 h-12 rounded-full border-2 border-green-500 flex items-center justify-center mb-4 text-green-500">
                    <CheckCircle2 size={24} />
                  </div>
                  <h4 className="text-sm font-medium text-white mb-2">
                    Audit Entry Recorded
                  </h4>
                  <p className="text-xs text-white/50 font-mono mb-6">
                    Saved to Firestore <code className="text-white/80">audit_logs</code>. In-game execution still requires an active backend webhook consumer.
                  </p>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="text-[10px] uppercase tracking-wider px-6 py-2 bg-[#1a1a1a] border border-[#333] rounded text-white hover:border-[#D4AF37]"
                  >
                    Done
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
