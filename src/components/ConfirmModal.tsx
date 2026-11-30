import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertTriangle, X } from "lucide-react";

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirm",
  destructive = false,
  countdownSeconds = 3,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  destructive?: boolean;
  countdownSeconds?: number;
}) {
  const [countdown, setCountdown] = useState(countdownSeconds);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) {
      setCountdown(countdownSeconds);
      return;
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, countdownSeconds]);

  useEffect(() => {
    if (!isOpen || countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [isOpen, countdown]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/75"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            initial={{ scale: 0.98, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.98, y: 8 }}
            className="w-full max-w-md bg-[#141618] border border-[#373B42] rounded p-6 sm:p-7 relative shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute top-4 right-4 p-2 text-[#9C9990] hover:text-[#EDEAE2] transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3.5 mb-4 pr-8">
              <div
                className={`w-9 h-9 rounded flex items-center justify-center border shrink-0 ${
                  destructive
                    ? "bg-[#C94A4A]/10 border-[#C94A4A]/35 text-[#E06C6C]"
                    : "bg-[#C4A048]/10 border-[#C4A048]/35 text-[#C4A048]"
                }`}
              >
                <AlertTriangle size={17} />
              </div>
              <h3 id="confirm-modal-title" className="text-xl font-serif font-semibold text-[#EDEAE2]">
                {title}
              </h3>
            </div>

            <p className="text-sm text-[#9C9990] mb-6 leading-relaxed">{description}</p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 text-xs font-mono uppercase tracking-[0.14em] border border-[#373B42] text-[#EDEAE2] hover:bg-[#1B1E21] transition-colors rounded"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={countdown > 0}
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className={`flex-1 py-2.5 text-xs font-mono uppercase tracking-[0.14em] rounded transition-colors font-semibold ${
                  countdown > 0
                    ? "bg-[#1B1E21] text-[#68665F] border border-[#26292D] cursor-not-allowed tabular-nums"
                    : destructive
                      ? "bg-[#C94A4A] text-white hover:bg-[#b53e3e]"
                      : "bg-[#C4A048] text-[#0D0E10] hover:bg-[#D4B25C]"
                }`}
              >
                {countdown > 0 ? `Wait (${countdown}s)` : confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
