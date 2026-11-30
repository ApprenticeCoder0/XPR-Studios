import { AnimatePresence, motion, useInView } from "motion/react";
import { Download, Palette, X } from "lucide-react";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { CMS_DATA } from "./data";
import { Navigation } from "./components/Navigation";
import { StaffPanel } from "./components/StaffPanel";
import { AdminPanel } from "./components/AdminPanel";
import { BansPage } from "./components/BansPage";
import { ProjectsPage } from "./components/ProjectsPage";
import { AboutPage } from "./components/AboutPage";
import { UserDashboard } from "./components/UserDashboard";
import { CommunityPage } from "./components/CommunityPage";
import { BlogPage } from "./components/BlogPage";
import { WikiPage } from "./components/WikiPage";
import { InteractiveBackground } from "./components/InteractiveBackground";
import { ThemePickerModal } from "./components/ThemePickerModal";
import { useAuth } from "./contexts/AuthContext";
import { useAchievements } from "./contexts/AchievementContext";
import { useToast } from "./contexts/ToastContext";
import { useTheme } from "./contexts/ThemeContext";
import { LiveMap } from "./components/LiveMap";
import { AvatarModal } from "./components/AvatarModal";
import { LegalModal, LegalDocType } from "./components/LegalModal";
import { CAN_USE_TEST_TOOLS, APP_ENV } from "./config/env";
import { mapFirebaseAuthError, filterTicketsForUser } from "./utils/security";
import {
  buildTicketSummaryFilename,
  buildTicketSummaryJson,
  getTicketStatusBadgeStyle,
  mapFirestoreTicketError,
  splitHighlightSegments,
} from "./utils/support";
import { UserRole, Ticket, TicketSituation } from "./types";
import {
  auth,
  createTicket,
  subscribeToMyTickets,
  subscribeToNewsletter,
} from "./firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";

function VortexText({ text }: { text: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "0px" });

  const letterTransforms = useMemo(
    () =>
      text.split("").map((char, index) => ({
        char,
        index,
        x: (Math.random() - 0.5) * 800,
        y: (Math.random() - 0.5) * 800,
        rotate: (Math.random() - 0.5) * 720,
        scale: Math.random() * 3 + 0.5,
        delay: index * 0.05 + Math.random() * 0.5,
      })),
    [text]
  );

  return (
    <span ref={ref} className="inline-block relative">
      {letterTransforms.map((item) => {
        if (item.char === " ")
          return (
            <span key={item.index} className="inline-block w-[0.3em]">
              &nbsp;
            </span>
          );

        return (
          <motion.span
            key={item.index}
            className="inline-block"
            initial={{
              opacity: 0,
              x: item.x,
              y: item.y,
              rotateZ: item.rotate,
              scale: item.scale,
              filter: "blur(10px)",
            }}
            animate={
              isInView
                ? {
                    opacity: 1,
                    x: 0,
                    y: 0,
                    rotateZ: 0,
                    scale: 1,
                    filter: "blur(0px)",
                  }
                : {}
            }
            transition={{
              duration: 2.5,
              ease: [0.16, 1, 0.3, 1],
              delay: item.delay,
            }}
          >
            {item.char}
          </motion.span>
        );
      })}
    </span>
  );
}

function ExponentialCounter({
  target,
  suffix,
}: {
  target: number;
  suffix: string;
}) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (!isInView) return;

    let startTimestamp: number | null = null;
    const duration = 2500; // 2.5 seconds

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);

      // easeOutExpo
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

      const currentCount = Math.floor(easeProgress * target);
      setCount(currentCount);

      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        setCount(target);
      }
    };

    window.requestAnimationFrame(step);
  }, [isInView, target]);

  if (count === target) {
    return (
      <span ref={ref}>
        {target >= 1000 ? `${Math.floor(target / 1000)}K` : target}
        {suffix}
      </span>
    );
  }

  return (
    <span ref={ref} className="tabular-nums font-mono">
      {count.toLocaleString()}
    </span>
  );
}

function AnimatedStat({ text }: { text: string }) {
  // Check if it's "50K+"
  if (text === "50K+") return <ExponentialCounter target={50000} suffix="+" />;
  // Check if it's "3"
  if (text === "3") return <ExponentialCounter target={3} suffix="" />;

  // For normal text like "<2h" or "N:H"
  return (
    <motion.span
      initial={{ opacity: 0, filter: "blur(5px)" }}
      whileInView={{ opacity: 1, filter: "blur(0px)" }}
      viewport={{ once: true }}
      transition={{ duration: 1 }}
    >
      {text}
    </motion.span>
  );
}


export default function App() {
  const [view, setView] = useState("home");
  const { trackNavigation } = useAchievements();
  const { effectiveTheme } = useTheme();

  useEffect(() => {
    trackNavigation(view);
  }, [view, trackNavigation]);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const { user, logout } = useAuth();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] font-sans flex flex-col relative transition-colors duration-500">
      <InteractiveBackground />
      {/* Unified Header */}
      <motion.header
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="h-20 px-4 sm:px-8 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-xl sticky top-0 z-50 transition-colors duration-500"
      >
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex items-center gap-3 cursor-pointer group shrink-0"
          onClick={() => setView("home")}
        >
          <div className="w-3 h-3 bg-[var(--accent)] rounded-full shrink-0 shadow-[0_0_10px_var(--accent)] group-hover:shadow-[0_0_15px_var(--accent)] transition-shadow duration-500"></div>
          <h1 className="text-xs font-bold tracking-[0.2em] sm:tracking-[0.35em] uppercase text-[var(--accent)] group-hover:text-white transition-colors duration-500 whitespace-nowrap">
            XPR Studio
          </h1>
        </motion.div>

        <Navigation currentView={view} onNavigate={setView} />

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-3">
              {user.profilePicture && (
                <img
                  onClick={() => setIsAvatarModalOpen(true)}
                  style={{ cursor: "pointer" }}
                  title="Change Profile Picture"
                  src={user.profilePicture}
                  alt="Profile"
                  className="hidden sm:block w-8 h-8 rounded-full border border-[#333] hover:border-[#D4AF37] transition-colors shrink-0 object-cover"
                />
              )}
              <span className="text-[10px] uppercase tracking-[0.1em] text-white/70 hidden 2xl:inline-block max-w-[140px] truncate">
                {user.name} ({UserRole[user.role]})
              </span>
              {user.role >= UserRole.STAFF_INITIATE && user.role < UserRole.ADMIN && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setView("staff")}
                  className="text-[9px] sm:text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.15em] px-2.5 sm:px-3 py-1.5 border border-[#D4AF37] text-[#D4AF37] rounded-full hover:bg-[#D4AF37]/10 transition-all duration-500 whitespace-nowrap shrink-0"
                >
                  Staff<span className="hidden sm:inline"> Panel</span>
                </motion.button>
              )}
              {user.role >= UserRole.ADMIN && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setView("admin")}
                  className="text-[9px] sm:text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.15em] px-2.5 sm:px-3 py-1.5 border border-red-500 text-red-500 rounded-full hover:bg-red-500/10 transition-all duration-500 whitespace-nowrap shrink-0"
                >
                  Admin<span className="hidden sm:inline"> Panel</span>
                </motion.button>
              )}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={logout}
                className="text-[9px] sm:text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.15em] px-2.5 sm:px-3 py-1.5 border border-[#333] rounded-full hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-500 transition-all duration-500 whitespace-nowrap shrink-0"
              >
                Logout
              </motion.button>
            </div>
          ) : (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsLoginOpen(true)}
              className="text-[10px] uppercase tracking-[0.2em] px-5 py-2.5 border border-[var(--border-strong)] rounded-full hover:border-[var(--accent)]/60 hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] transition-all duration-500 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              Sign In
            </motion.button>
          )}
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="flex-1 w-full relative z-10">
        <AnimatePresence mode="wait">
          {(() => {
            switch (view) {
              case "dashboard":
                return <UserDashboard key="dashboard" onNavigate={setView} />;
              case "home":
                return <LandingPage key="landing" onNavigate={setView} />;
              case "support":
                return (
                  <SupportPortal
                    key="support"
                    onOpenLogin={() => setIsLoginOpen(true)}
                  />
                );
              case "bans":
                return <BansPage key="bans" />;
              case "staff":
                return <StaffPanel key="staff" />;
              case "admin":
                return <AdminPanel key="admin" />;
              case "projects":
                return <ProjectsPage key="projects" />;
              case "about":
                return <AboutPage key="about" />;
              case "community":
                return <CommunityPage key="community" />;
              case "blog":
                return <BlogPage key="blog" />;
              case "wiki":
                return <WikiPage key="wiki" />;
              case "map":
                return (
                  <div key="map" className="p-6 sm:p-12 max-w-7xl mx-auto w-full">
                    <LiveMap userRole={user?.role} />
                  </div>
                );
              default:
                return (
                  <motion.div
                    key="placeholder"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex items-center justify-center min-h-[60vh]"
                  >
                    <div className="text-center">
                      <h2 className="text-3xl font-serif italic text-white/50 mb-4">
                        Module Offline
                      </h2>
                      <p className="text-white/30 text-sm max-w-md mx-auto">
                        This section is currently undergoing maintenance or has
                        not been deployed to this environment.
                      </p>
                    </div>
                  </motion.div>
                );
            }
          })()}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1 }}
        className="min-h-24 py-6 border-t border-[var(--border)] px-6 sm:px-12 flex flex-col sm:flex-row items-center justify-between gap-4 text-[9px] uppercase tracking-[0.3em] text-white/50 relative z-10"
      >
        <div className="flex items-center gap-3 hover:text-white transition-colors duration-300">
          <div className="w-2 h-2 bg-[var(--accent)] rounded-full shadow-[0_0_5px_var(--accent)]"></div>
          <span>XPR Studio</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => setIsThemeModalOpen(true)}
            className="inline-flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors uppercase text-white/70"
          >
            <Palette size={12} className="text-[var(--accent)]" />
            Theme: {effectiveTheme.name}
          </button>
          <button
            type="button"
            onClick={() => setLegalDoc("privacy")}
            className="hover:text-[var(--accent)] transition-colors uppercase"
          >
            Privacy &amp; LGPD
          </button>
          <button
            type="button"
            onClick={() => setLegalDoc("terms")}
            className="hover:text-[var(--accent)] transition-colors uppercase"
          >
            Terms of Service
          </button>
        </div>
        <div className="hover:text-white transition-colors duration-300">
          © 2026 XPR Studio. All rights reserved.
        </div>
      </motion.footer>

      {/* Modals */}
      <AnimatePresence>
        {isLoginOpen && <AuthModal onClose={() => setIsLoginOpen(false)} />}
      </AnimatePresence>
      <AvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
      />
      <ThemePickerModal
        isOpen={isThemeModalOpen}
        onClose={() => setIsThemeModalOpen(false)}
      />
      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}


function AuthModal({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { loginTestUser } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleFirebaseAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    setAuthError(null);

    try {
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        addToast("Signed in via Firebase Authentication.", "success");
        onClose();
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        try {
          await sendEmailVerification(cred.user);
          addToast("Account created. Please check your inbox to verify your email.", "success");
        } catch {
          addToast("Account created successfully with Firebase.", "success");
        }
        onClose();
      }
    } catch (err) {
      const safeMessage = mapFirebaseAuthError(err);
      setAuthError(safeMessage);
      addToast(safeMessage, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = (role: UserRole, roleName: string) => {
    if (!CAN_USE_TEST_TOOLS) return;
    loginTestUser(role, roleName);
    addToast(`Preview session active (${APP_ENV}): ${roleName}`, "info");
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="w-full max-w-md bg-[#0C0C0C] border border-[#222] p-8 sm:p-10 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-50"></div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-6 right-6 text-white/40 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-between mb-6">
          <div className="text-[10px] font-mono text-[#D4AF37] uppercase tracking-[0.4em]">
            {mode === "login" ? "Firebase Sign In" : "Register Account"}
          </div>
          <span className="text-[8px] font-mono uppercase bg-green-500/10 text-green-400 border border-green-500/30 px-2 py-0.5 rounded">
            xpr-studio-website
          </span>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleFirebaseAuth}>
          <div className="flex flex-col gap-2">
            <label className="text-[9px] uppercase tracking-[0.2em] opacity-50">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="player@example.com"
              className="bg-[#111] border border-[#222] text-sm p-3 outline-none focus:border-[#D4AF37] transition-colors text-white"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-[9px] uppercase tracking-[0.2em] opacity-50">Password</label>
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="bg-[#111] border border-[#222] text-sm p-3 outline-none focus:border-[#D4AF37] transition-colors text-white"
            />
          </div>

          {authError && (
            <div role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="text-[10px] uppercase tracking-[0.2em] px-8 py-3.5 bg-[#D4AF37] text-black font-bold hover:bg-white transition-colors mt-2 disabled:opacity-50"
          >
            {loading ? "Connecting..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <div className="flex items-center justify-between mt-4 text-[10px] text-white/50">
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setAuthError(null);
            }}
            className="hover:text-[#D4AF37] transition-colors"
          >
            {mode === "login" ? "Need an account? Register" : "Already registered? Sign In"}
          </button>
        </div>

        {/* Development / Staging QA Switcher ONLY (stripped in production builds) */}
        {CAN_USE_TEST_TOOLS && (
          <div className="mt-8 pt-6 border-t border-[#1a1a1a]">
            <p className="text-[9px] uppercase tracking-widest text-white/40 mb-3 font-mono">
              UI Preview Switcher ({APP_ENV} only — no DB write access):
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo(UserRole.USER, "Player")}
                className="px-2 py-1.5 border border-[#333] hover:border-[#D4AF37] text-[9px] uppercase tracking-wider rounded text-white/70 hover:text-white transition-colors"
              >
                Player
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo(UserRole.STAFF_INITIATE, "Staff")}
                className="px-2 py-1.5 border border-[#333] hover:border-yellow-400 text-[9px] uppercase tracking-wider rounded text-yellow-400/80 hover:text-yellow-400 transition-colors"
              >
                Staff
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo(UserRole.ADMIN, "Admin")}
                className="px-2 py-1.5 border border-[#333] hover:border-red-500 text-[9px] uppercase tracking-wider rounded text-red-400/80 hover:text-red-400 transition-colors"
              >
                Admin
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { addToast } = useToast();

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await subscribeToNewsletter(email);
      addToast("Subscription saved to XPR Studio updates list.", "success");
      setEmail("");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Could not save subscription. Check Firestore permissions.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.8, delay: 0.3 }}
      onSubmit={handleSubscribe}
      className="flex w-full max-w-md gap-4"
    >
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter your email address"
        className="flex-1 bg-[var(--surface)] border border-[var(--border)] text-sm px-4 py-3 outline-none focus:border-[var(--accent)] transition-colors text-white"
        required
      />
      <button
        type="submit"
        disabled={submitting}
        className="text-[10px] uppercase tracking-[0.2em] px-8 py-3 bg-[var(--accent)] text-black font-bold hover:bg-white transition-colors disabled:opacity-50"
      >
        {submitting ? "Saving..." : "Subscribe"}
      </button>
    </motion.form>
  );
}

function LandingPage({ onNavigate }: { onNavigate: (view: string) => void; key?: React.Key; }) {
  const { hero, stats, about, experiences } = CMS_DATA;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -20, filter: "blur(10px)" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="w-full"
    >
      {/* Hero Section */}
      <section className="min-h-[80vh] flex flex-col justify-center px-12 sm:px-24 py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.03)_0%,transparent_50%)] pointer-events-none"></div>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-[10px] font-mono uppercase tracking-[0.4em] text-[var(--accent)] mb-8 flex items-center gap-4"
        >
          <span className="w-8 h-[1px] bg-[var(--accent)]/50"></span>
          XPR Studio
        </motion.div>
        <motion.h1
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="text-6xl sm:text-7xl lg:text-8xl leading-[0.85] font-serif tracking-tighter italic max-w-4xl mb-6 relative z-10"
        >
          <VortexText text={hero.title} />
        </motion.h1>
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl text-base leading-relaxed opacity-70 font-light tracking-wide mb-12 relative z-10 space-y-4"
        >
          <p>{hero.subtitle}</p>
          <p className="text-sm border-l-2 border-[var(--accent)]/50 pl-4 py-1">Step inside the Walls in a dedicated Roblox Attack on Titan roleplay experience built around regiment teamwork, ODM gear mastery, and community governance.</p>
        </motion.div>
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-wrap gap-8 relative z-10"
        >
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate("support")}
            className="text-[10px] uppercase tracking-[0.2em] px-8 py-3.5 border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-black transition-all duration-500 rounded-full"
          >
            Open a Ticket
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate("projects")}
            className="text-[10px] uppercase tracking-[0.2em] px-8 py-3.5 border border-[#333] hover:border-[#D4AF37]/50 hover:bg-white/5 transition-all duration-500 rounded-full"
          >
            View Projects
          </motion.button>
          
          <motion.a
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            href={CMS_DATA.socials?.discord || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] uppercase tracking-[0.2em] px-8 py-3.5 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 hover:border-indigo-500/60 transition-all duration-500 rounded-full flex items-center gap-2"
          >
            Join Discord
          </motion.a>
        </motion.div>
      </section>

      {/* Community Newsletter */}
      <section className="border-t border-[var(--border)] py-20 px-12 sm:px-24">
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-[10px] font-mono uppercase tracking-[0.4em] text-[var(--accent)] mb-6 flex items-center gap-4"
          >
            <span className="w-8 h-[1px] bg-[var(--accent)]/50"></span>
            Stay Updated
            <span className="w-8 h-[1px] bg-[var(--accent)]/50"></span>
          </motion.div>
          
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="text-4xl sm:text-5xl font-serif italic tracking-tighter mb-6"
          >
            Community Newsletter
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-sm leading-relaxed opacity-50 font-light tracking-wide max-w-lg mb-10"
          >
            Subscribe to receive the latest updates, patch notes, and exclusive events directly in your inbox.
          </motion.p>

          <NewsletterForm />
        </div>
      </section>
    </motion.div>
  );
}
function SupportPortal({
  onOpenLogin,
}: {
  onOpenLogin?: () => void;
  key?: React.Key;
}) {
  const [isTicketOpen, setIsTicketOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [liveTickets, setLiveTickets] = useState<Ticket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.isTestSession) {
      setLiveTickets([]);
      setTicketError(null);
      setLoadingTickets(false);
      return;
    }

    let settled = false;
    setLoadingTickets(true);
    setTicketError(null);

    const fallbackTimer = window.setTimeout(() => {
      if (!settled) {
        setLoadingTickets(false);
      }
    }, 8000);

    const unsub = subscribeToMyTickets(
      user.id,
      (tickets) => {
        settled = true;
        window.clearTimeout(fallbackTimer);
        setLiveTickets(tickets);
        setTicketError(null);
        setLoadingTickets(false);
      },
      (err) => {
        settled = true;
        window.clearTimeout(fallbackTimer);
        setTicketError(mapFirestoreTicketError(err));
        setLoadingTickets(false);
      }
    );
    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, [user]);

  const scopedTickets = filterTicketsForUser(liveTickets, user);

  const filteredTickets = scopedTickets.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesStatus = statusFilter === "All" || t.situation === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openNewTicketModal = () => {
    setSelectedTicket(null);
    setIsTicketOpen(true);
  };

  const openTicketDetailsModal = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setIsTicketOpen(true);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={{ opacity: 0, scale: 0.98, filter: "blur(10px)" }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="p-12 sm:p-24 max-w-6xl mx-auto flex flex-col"
      >
        <div className="flex flex-col mb-24">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="text-[10px] font-mono text-[var(--accent)] uppercase tracking-[0.4em] mb-8 flex items-center gap-4"
          >
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse shadow-[0_0_8px_var(--accent)]"></span>
            Support is Online • Firebase Connected
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="text-5xl sm:text-6xl lg:text-7xl font-serif italic tracking-tighter leading-[0.9] mb-10"
          >
            Welcome to <br />
            <span className="ml-12 sm:ml-24">Support</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-sm leading-relaxed opacity-50 font-light tracking-wide max-w-md"
          >
            Open a ticket, report a rule-breaker, or appeal a ban — our team
            handles every request personally.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-12 flex flex-wrap gap-8"
          >
            {user ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={openNewTicketModal}
                className="text-[10px] uppercase tracking-[0.2em] px-8 py-3.5 border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-black transition-all duration-500 rounded-full"
              >
                Open New Ticket
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onOpenLogin}
                className="text-[10px] uppercase tracking-[0.2em] px-8 py-3.5 border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-black transition-all duration-500 rounded-full"
              >
                Sign In to Open Ticket
              </motion.button>
            )}
          </motion.div>
        </div>

        <div className="grid md:grid-cols-2 gap-20 border-t border-[var(--border)] pt-20">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col"
          >
            <h3 className="text-xs uppercase tracking-widest font-bold mb-10 opacity-70">
              Categories
            </h3>
            <div className="grid grid-cols-2 gap-x-12 gap-y-8">
              {[
                { id: "report", label: "Report a user" },
                { id: "ban", label: "Appeal your ban" },
                { id: "pd", label: "Permadeath" },
                { id: "general", label: "General" },
              ].map((c, i) => (
                <motion.button
                  whileHover={{ x: 5 }}
                  key={c.id}
                  onClick={() =>
                    user ? openNewTicketModal() : onOpenLogin?.()
                  }
                  className="text-left border-t border-[var(--border)] pt-5 hover:border-[var(--accent)] transition-all duration-500 group flex flex-col relative"
                >
                  <div className="absolute top-[-1px] left-0 w-0 h-[1px] bg-[var(--accent)] group-hover:w-full transition-all duration-700 ease-out"></div>
                  <span className="text-[var(--accent)] text-xl font-serif italic opacity-40 mb-5 group-hover:opacity-100 group-hover:scale-110 transform origin-left transition-all duration-500">
                    <ScrambleNumber text={`0${i + 1}`} />
                  </span>
                  <span className="text-xs font-medium tracking-wide mb-3 group-hover:text-white transition-colors duration-500">
                    {c.label}
                  </span>
                  <span className="text-[9px] uppercase tracking-[0.2em] opacity-30 group-hover:opacity-100 group-hover:text-[var(--accent)] transition-all duration-500">
                    Open Ticket ↗
                  </span>
                </motion.button>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col border-l border-[var(--border)] md:pl-20"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
              <h3 className="text-xs uppercase tracking-widest font-bold opacity-70">
                My Tickets
              </h3>
              {user && (
                <div className="flex gap-2 w-full sm:w-auto">
                  <input
                    type="text"
                    placeholder="Search tickets..."
                    aria-label="Search my tickets"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-[var(--surface)] border border-[var(--border)] px-3 py-1.5 text-xs text-white rounded outline-none focus:border-[var(--accent)] w-full sm:w-36"
                  />
                  <select
                    aria-label="Filter tickets by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="bg-[var(--surface)] border border-[var(--border)] px-2 py-1.5 text-xs text-white rounded outline-none focus:border-[var(--accent)]"
                  >
                    <option value="All">All Statuses</option>
                    {Object.values(TicketSituation).map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {user ? (
              <div className="flex flex-col gap-4 overflow-y-auto max-h-72 pr-2 custom-scrollbar">
                {user.isTestSession && (
                  <p className="text-[10px] text-yellow-400/80 font-mono border border-yellow-500/20 bg-yellow-500/5 p-3 rounded">
                    Staging/Dev Preview Session: sign in with a real Firebase account to load and submit live Firestore tickets.
                  </p>
                )}
                {ticketError && (
                  <p className="text-[10px] text-red-400 font-mono border border-red-500/20 bg-red-500/5 p-3 rounded">
                    {ticketError}
                  </p>
                )}
                {loadingTickets ? (
                  <div
                    role="status"
                    aria-label="Loading tickets from Firestore"
                    className="flex flex-col gap-3"
                  >
                    {[0, 1, 2].map((skeletonIdx) => (
                      <div
                        key={skeletonIdx}
                        className="border border-[var(--border)] p-4 bg-[var(--surface)] rounded animate-pulse space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="h-3.5 bg-white/10 rounded w-2/3" />
                          <div className="h-5 bg-white/10 rounded-full w-20" />
                        </div>
                        <div className="h-2.5 bg-white/5 rounded w-1/3" />
                      </div>
                    ))}
                  </div>
                ) : filteredTickets.length > 0 ? (
                  filteredTickets.map((ticket) => {
                    const shortId =
                      ticket.id.length > 6
                        ? ticket.id.slice(-4).toUpperCase()
                        : ticket.id;
                    const badge = getTicketStatusBadgeStyle(ticket.situation);
                    const titleSegments = splitHighlightSegments(
                      ticket.title,
                      searchQuery
                    );

                    return (
                      <button
                        type="button"
                        key={ticket.id}
                        onClick={() => openTicketDetailsModal(ticket)}
                        className="text-left border border-[var(--border)] p-4 bg-[var(--surface)] hover:border-[var(--accent)]/60 rounded transition-colors group"
                      >
                        <div className="flex justify-between items-start gap-3 mb-2">
                          <p className="text-sm font-medium text-white/90 group-hover:text-white">
                            {titleSegments.map((seg, segIdx) =>
                              seg.match ? (
                                <mark
                                  key={segIdx}
                                  className="bg-[var(--accent-soft)] text-[var(--accent)] rounded px-0.5 font-semibold"
                                >
                                  {seg.text}
                                </mark>
                              ) : (
                                <React.Fragment key={segIdx}>{seg.text}</React.Fragment>
                              )
                            )}{" "}
                            <span className="text-xs font-mono text-white/40">
                              #{shortId}
                            </span>
                          </p>
                          <span
                            className={`inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${badge.badgeClass}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${badge.dotClass}`}
                            />
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-[10px] text-white/45 font-mono">
                          {ticket.category} • Click to inspect or download summary
                        </p>
                      </button>
                    );
                  })
                ) : (
                  !ticketError && (
                    <p className="text-[10px] text-white/40 font-mono">
                      {searchQuery.trim() || statusFilter !== "All"
                        ? "No tickets match the current search or status filter."
                        : "No tickets submitted yet."}
                    </p>
                  )
                )}
              </div>
            ) : (
              <div
                onClick={onOpenLogin}
                className="flex flex-col items-center justify-center h-48 text-center border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] transition-colors duration-500 group cursor-pointer"
              >
                <span className="text-[10px] uppercase tracking-[0.2em] opacity-40 mb-3 group-hover:opacity-60 transition-opacity duration-500 group-hover:text-[var(--accent)]">
                  Please sign in
                </span>
                <span className="text-[10px] opacity-30 leading-relaxed group-hover:opacity-50 transition-opacity duration-500">
                  Sign in to view your tickets
                </span>
              </div>
            )}
          </motion.div>
        </div>
      </motion.div>

      <AnimatePresence>
        {isTicketOpen && (
          <TicketModal
            ticket={selectedTicket}
            onClose={() => {
              setIsTicketOpen(false);
              setSelectedTicket(null);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function TicketModal({
  ticket,
  onClose,
}: {
  ticket?: Ticket | null;
  onClose: () => void;
}) {
  const { addToast } = useToast();
  const { user } = useAuth();
  const [category, setCategory] = useState(ticket?.category || "Report a user");
  const [title, setTitle] = useState(ticket?.title || "");
  const [description, setDescription] = useState(ticket?.description || "");
  const [submitting, setSubmitting] = useState(false);

  const isReadOnly = Boolean(ticket);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleDownloadSummary = () => {
    const json = buildTicketSummaryJson({
      id: ticket?.id,
      category: ticket?.category || category,
      title: ticket?.title || title,
      description: ticket?.description || description,
      status: ticket?.situation || "Draft",
      grade: ticket?.grade,
      time: ticket?.time,
      staffResponse: ticket?.staffResponse,
      authorId: ticket?.authorId || user?.id,
      authorName: user?.name,
      createdAt: ticket?.createdAt,
      updatedAt: ticket?.updatedAt,
    });
    const filename = buildTicketSummaryFilename(
      ticket?.title || title,
      ticket?.id
    );
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    addToast(`Downloaded ${filename}`, "success");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    if (!user) {
      addToast("Please sign in first.", "error");
      return;
    }
    if (user.isTestSession) {
      addToast("Test preview sessions cannot write tickets to live Firestore.", "error");
      return;
    }
    setSubmitting(true);
    try {
      await createTicket({
        title,
        description,
        category,
        authorId: user.id,
      });
      addToast("Ticket created in Firestore. Staff will review it shortly.", "success");
      onClose();
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to submit ticket to Firestore.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = ticket
    ? getTicketStatusBadgeStyle(ticket.situation)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border-strong)] p-8 sm:p-10 relative overflow-hidden rounded-lg shadow-2xl"
      >
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-60"></div>

        <button
          type="button"
          aria-label="Close ticket modal"
          onClick={onClose}
          className="absolute top-6 right-6 text-white/40 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-between gap-3 mb-6 pr-8">
          <div className="text-[10px] font-mono text-[var(--accent)] uppercase tracking-[0.35em]">
            {isReadOnly ? `Ticket #${ticket!.id.slice(-6).toUpperCase()}` : "New Ticket (Firebase Firestore)"}
          </div>
          {statusBadge && (
            <span
              className={`inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${statusBadge.badgeClass}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dotClass}`} />
              {statusBadge.label}
            </span>
          )}
        </div>

        {isReadOnly && ticket ? (
          <div className="flex flex-col gap-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/45 font-mono mb-1">
                {ticket.category} • Priority: {ticket.grade}
              </p>
              <h3 className="text-xl font-serif italic text-white">{ticket.title}</h3>
            </div>
            <div className="bg-black/40 border border-[var(--border)] rounded p-4 text-sm text-white/85 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto custom-scrollbar">
              {ticket.description}
            </div>
            {ticket.staffResponse && (
              <div className="bg-[var(--accent-soft)] border border-[var(--accent)]/30 rounded p-4">
                <p className="text-[10px] font-mono uppercase tracking-widest text-[var(--accent)] mb-1.5">
                  Staff Response
                </p>
                <p className="text-sm text-white/90 whitespace-pre-wrap">
                  {ticket.staffResponse}
                </p>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={handleDownloadSummary}
                className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] px-5 py-3 border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-black font-bold transition-colors rounded"
              >
                <Download size={14} />
                Download Summary
              </button>
              <button
                type="button"
                onClick={onClose}
                className="text-[10px] uppercase tracking-[0.2em] px-5 py-3 border border-[var(--border-strong)] text-white/70 hover:text-white rounded transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2">
              <label className="text-[9px] uppercase tracking-[0.2em] opacity-50">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="bg-black/50 border border-[var(--border)] text-sm p-3 outline-none focus:border-[var(--accent)] transition-colors appearance-none text-white/80 rounded"
              >
                <option>Report a user</option>
                <option>Appeal your ban</option>
                <option>Permadeath</option>
                <option>General support</option>
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[9px] uppercase tracking-[0.2em] opacity-50">
                Subject
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brief description of the issue"
                className="bg-black/50 border border-[var(--border)] text-sm p-3 outline-none focus:border-[var(--accent)] transition-colors text-white rounded"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[9px] uppercase tracking-[0.2em] opacity-50">
                Details
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide as much context as possible..."
                className="bg-black/50 border border-[var(--border)] text-sm p-3 outline-none focus:border-[var(--accent)] transition-colors text-white resize-none rounded"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadSummary}
                className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] px-4 py-3.5 border border-[var(--border-strong)] text-white/80 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors rounded"
              >
                <Download size={14} />
                Download Summary
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 text-[10px] uppercase tracking-[0.2em] px-8 py-3.5 bg-[var(--accent)] text-black font-bold hover:bg-white transition-colors disabled:opacity-50 rounded"
              >
                {submitting ? "Submitting to Firestore..." : "Submit Ticket"}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}

function ScrambleNumber({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  return (
    <span ref={ref} className="inline-flex tracking-tight overflow-hidden">
      {text.split("").map((char, i) => (
        <RouletteChar
          key={i}
          char={char}
          delay={i * 0.15}
          isInView={isInView}
        />
      ))}
    </span>
  );
}

function RouletteChar({
  char,
  delay,
  isInView,
}: { char: string; delay: number; isInView: boolean; key?: React.Key; }) {
  const [display, setDisplay] = useState(char);

  useEffect(() => {
    if (!isInView) return;
    
    let iterations = 0;
    const maxIterations = 20;
    let timeout: NodeJS.Timeout;

    const tick = () => {
      if (iterations >= maxIterations) {
        setDisplay(char);
        return;
      }
      setDisplay(Math.floor(Math.random() * 10).toString());
      iterations++;
      timeout = setTimeout(tick, 30);
    };

    const initialDelay = setTimeout(tick, delay * 1000);
    return () => {
      clearTimeout(timeout);
      clearTimeout(initialDelay);
    };
  }, [char, delay, isInView]);

  return <span className="inline-block w-[0.6em] text-center">{display}</span>;
}
