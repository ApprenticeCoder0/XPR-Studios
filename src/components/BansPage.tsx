import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Gavel, Search, ShieldAlert, ArrowRight, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { subscribeToBans, submitBanAppeal } from "../firebase";
import { mapFirestoreActionError, mapFirestoreTicketError } from "../utils/support";
import { BanRecord } from "../types";

export function BansPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [search, setSearch] = useState("");
  const [bans, setBans] = useState<BanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedBan, setSelectedBan] = useState<BanRecord | null>(null);
  const [appealStatement, setAppealStatement] = useState("");
  const [submittingAppeal, setSubmittingAppeal] = useState(false);

  useEffect(() => {
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        setLoading(false);
        setLoadError(
          "Firestore did not respond. Verify Cloud Firestore is enabled and rules are published for this project."
        );
      }
    }, 8000);

    const unsub = subscribeToBans(
      (records) => {
        settled = true;
        window.clearTimeout(timeoutId);
        setBans(records);
        setLoading(false);
        setLoadError(null);
      },
      (err) => {
        settled = true;
        window.clearTimeout(timeoutId);
        setLoading(false);
        setLoadError(mapFirestoreTicketError(err));
      }
    );
    return () => {
      window.clearTimeout(timeoutId);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!selectedBan) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedBan(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedBan]);

  const filteredBans = bans.filter(
    (b) =>
      b.username.toLowerCase().includes(search.toLowerCase()) ||
      b.id.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBan || !user) return;
    if (user.isTestSession) {
      addToast("Preview sessions cannot submit real ban appeals to Firestore.", "error");
      return;
    }
    setSubmittingAppeal(true);
    try {
      await submitBanAppeal({
        banId: selectedBan.id,
        username: user.name,
        statement: appealStatement,
      });
      addToast("Ban appeal submitted to Firestore. Staff will review it shortly.", "success");
      setAppealStatement("");
      setSelectedBan(null);
    } catch (err) {
      addToast(
        mapFirestoreActionError(err, "Failed to submit ban appeal."),
        "error"
      );
    } finally {
      setSubmittingAppeal(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -20, filter: "blur(10px)" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="p-12 sm:p-24 max-w-6xl mx-auto w-full flex flex-col"
    >
      <div className="flex flex-col mb-16">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="text-[10px] font-mono text-[#D4AF37] uppercase tracking-[0.4em] mb-8 flex items-center gap-4"
        >
          <span className="w-8 h-[1px] bg-[#D4AF37]/50"></span>
          Public Records • Firestore
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="text-5xl sm:text-6xl lg:text-7xl font-serif italic tracking-tighter leading-[0.9] mb-8"
        >
          Ban Database
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="text-sm leading-relaxed opacity-50 font-light tracking-wide max-w-xl mb-12"
        >
          Search official disciplinary actions recorded in Firestore. If an entry is marked as appealable, signed-in players may submit a formal appeal.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="flex items-center gap-4 bg-[#111] border border-[#222] rounded-full px-6 py-4 max-w-md focus-within:border-[#D4AF37]/50 transition-colors"
        >
          <Search size={18} className="text-[#D4AF37]/50" />
          <input
            type="text"
            placeholder="Search by Username or Ban ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-none outline-none text-sm w-full placeholder-white/20"
          />
        </motion.div>
      </div>

      {loadError && (
        <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-4 rounded-lg">
          {loadError}
        </div>
      )}

      <div className="grid gap-4">
        {loading ? (
          <div className="text-center py-16 text-xs font-mono text-white/40">
            Loading moderation records from Firestore...
          </div>
        ) : filteredBans.length > 0 ? (
          filteredBans.map((ban, i) => (
            <motion.button
              type="button"
              key={ban.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 + i * 0.05 }}
              onClick={() => {
                setSelectedBan(ban);
                setAppealStatement("");
              }}
              className="w-full text-left bg-[#0A0A0A] border border-[#1A1A1A] hover:border-[#D4AF37]/30 p-6 rounded-lg cursor-pointer group transition-all duration-500 flex flex-col sm:flex-row items-start sm:items-center justify-between"
            >
              <div className="flex items-center gap-6">
                <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
                  <Gavel size={20} className="text-red-500" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-white/90 group-hover:text-white transition-colors">
                    {ban.username}
                  </h3>
                  <div className="flex items-center gap-3 mt-1.5 font-mono text-[9px] uppercase tracking-widest text-white/40">
                    <span>{ban.id}</span>
                    <span className="w-1 h-1 rounded-full bg-[#333]"></span>
                    <span>{ban.date}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 sm:mt-0 flex items-center gap-6 sm:text-right w-full sm:w-auto">
                <div className="flex flex-col sm:items-end">
                  <span className="text-[10px] uppercase tracking-widest text-[#D4AF37]">
                    {ban.reason}
                  </span>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span
                      className={`text-[9px] uppercase tracking-wider px-2 py-0.5 rounded border ${
                        ban.status === "Active"
                          ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
                          : ban.status === "Lifted"
                          ? "bg-green-500/10 text-green-400 border-green-500/20"
                          : "bg-red-500/10 text-red-500 border-red-500/20"
                      }`}
                    >
                      {ban.status}
                    </span>
                    {ban.appealable && (
                      <span className="text-[9px] uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded">
                        Appealable
                      </span>
                    )}
                  </div>
                </div>
                <ArrowRight
                  size={18}
                  className="text-white/20 group-hover:text-[#D4AF37] transition-colors hidden sm:block"
                />
              </div>
            </motion.button>
          ))
        ) : (
          <div className="text-center py-20 border border-[#1A1A1A] border-dashed rounded-lg">
            <ShieldAlert size={32} className="mx-auto text-white/20 mb-4" />
            <p className="text-sm text-white/40">
              {search
                ? `No ban records found matching "${search}".`
                : "No public ban records are currently published in Firestore."}
            </p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedBan && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Ban record details for ${selectedBan.username}`}
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-[#0C0C0C] border border-[#222] p-8 sm:p-10 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-50"></div>

              <button
                type="button"
                aria-label="Close ban details"
                onClick={() => setSelectedBan(null)}
                className="absolute top-6 right-6 text-white/40 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>

              <div className="text-[10px] font-mono text-[#D4AF37] uppercase tracking-[0.4em] mb-6">
                Ban Record {selectedBan.id}
              </div>

              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center">
                  <Gavel size={22} className="text-red-500" />
                </div>
                <div>
                  <h3 className="text-2xl font-serif italic">{selectedBan.username}</h3>
                  <p className="text-[10px] text-white/40 font-mono mt-1">
                    Recorded on {selectedBan.date} • Status: {selectedBan.status}
                  </p>
                </div>
              </div>

              <div className="bg-black border border-[#222] rounded-md p-4 font-mono text-xs mb-6 space-y-1.5">
                <div className="text-white/60">Reason: {selectedBan.reason}</div>
                <div className="text-white/40">Record ID: {selectedBan.id}</div>
              </div>

              {selectedBan.appealable ? (
                <div className="border-t border-[#1A1A1A] pt-6">
                  {user ? (
                    <form onSubmit={handleSubmitAppeal} className="space-y-4">
                      <label className="text-[9px] uppercase tracking-widest text-white/50 block font-mono">
                        Appeal Statement (min. 10 characters)
                      </label>
                      <textarea
                        required
                        minLength={10}
                        maxLength={2000}
                        rows={4}
                        value={appealStatement}
                        onChange={(e) => setAppealStatement(e.target.value)}
                        placeholder="Explain clearly why this ban should be reviewed..."
                        className="w-full bg-[#111] border border-[#333] p-3 text-xs text-white rounded outline-none focus:border-[#D4AF37] resize-none"
                      />
                      <button
                        type="submit"
                        disabled={submittingAppeal}
                        className="w-full text-[10px] uppercase tracking-[0.2em] px-8 py-4 border border-[#D4AF37] text-black bg-[#D4AF37] hover:bg-[#c5a230] transition-colors font-bold disabled:opacity-50"
                      >
                        {submittingAppeal ? "Submitting Appeal..." : "Submit Official Appeal"}
                      </button>
                    </form>
                  ) : (
                    <div className="text-center bg-[#111] border border-[#222] p-4 rounded text-xs text-white/60">
                      You must be signed in to submit an appeal.
                    </div>
                  )}
                </div>
              ) : (
                <div className="border-t border-[#1A1A1A] pt-6">
                  <div className="text-center bg-red-500/5 border border-red-500/10 p-4 rounded text-xs text-red-400/80">
                    This ban is marked non-appealable.
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
