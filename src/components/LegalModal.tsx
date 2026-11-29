import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ShieldCheck, FileText } from "lucide-react";

export type LegalDocType = "privacy" | "terms" | null;

export function LegalModal({
  docType,
  onClose,
}: {
  docType: LegalDocType;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {docType && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.96, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 16 }}
            className="w-full max-w-2xl bg-[#0C0C0C] border border-[#222] rounded-lg p-6 sm:p-10 relative max-h-[85vh] overflow-y-auto custom-scrollbar shadow-2xl"
          >
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-60" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute top-5 right-5 text-white/40 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
                {docType === "privacy" ? <ShieldCheck size={18} /> : <FileText size={18} />}
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#D4AF37]">
                  XPR Studio Legal Notice
                </p>
                <h2 className="text-xl font-serif italic text-white">
                  {docType === "privacy"
                    ? "Privacy Policy & LGPD Compliance"
                    : "Terms of Service & Community Rules"}
                </h2>
              </div>
            </div>

            {docType === "privacy" ? (
              <div className="space-y-4 text-xs text-white/70 leading-relaxed">
                <p>
                  <strong className="text-white">1. Data Controller & Collection:</strong> XPR Studio collects only the data strictly required for account authentication (email and UID via Firebase Authentication), player support tickets, ban appeals, and optional developer profile metadata (display name, bio, avatar URL, and public creations).
                </p>
                <p>
                  <strong className="text-white">2. Isolation of Personal Data (LGPD Art. 7 & Art. 46):</strong> Account emails are isolated in owner-restricted records and are never exposed to public listings or other players.
                </p>
                <p>
                  <strong className="text-white">3. Data Subject Rights (LGPD Art. 18):</strong> Authenticated users may update their profile settings or permanently delete their account and profile documents directly from the Dashboard under Privacy &amp; Security.
                </p>
                <p>
                  <strong className="text-white">4. Newsletter Opt-In:</strong> Newsletter emails are collected solely for studio updates and stored in write-only records inaccessible to client enumeration.
                </p>
                <p>
                  <strong className="text-white">5. Official Contact &amp; DPO Channel:</strong> For formal privacy requests, account inquiries, or moderation disputes, please open a verified ticket in the Support Portal or contact studio leadership via our official Discord community.
                </p>
              </div>
            ) : (
              <div className="space-y-4 text-xs text-white/70 leading-relaxed">
                <p>
                  <strong className="text-white">1. Acceptable Use:</strong> Users must comply with XPR Studio community rules across all connected portals and experiences. Harassment, exploiting, impersonation, and unauthorized access attempts are strictly prohibited.
                </p>
                <p>
                  <strong className="text-white">2. Accounts &amp; Moderation:</strong> Administrative and moderation privileges are assigned strictly by authorized XPR Studio leadership. Attempting to bypass access controls or abuse support channels may result in account suspension.
                </p>
                <p>
                  <strong className="text-white">3. External Platforms:</strong> XPR Studio experiences hosted on Roblox and community channels hosted on Discord are also subject to their respective platform Terms of Service.
                </p>
                <p>
                  <strong className="text-white">4. Service Availability:</strong> Telemetry panels marked as awaiting external game-server integration display connectivity placeholders until the corresponding server bridge is provisioned.
                </p>
              </div>
            )}

            <div className="mt-8 pt-4 border-t border-[#222] flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="text-[10px] uppercase tracking-[0.2em] px-6 py-2.5 bg-[#D4AF37] text-black font-bold rounded hover:bg-white transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
