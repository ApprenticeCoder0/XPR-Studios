import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Settings,
  Award,
  Briefcase,
  Link as LinkIcon,
  Shield,
  Code,
  Box,
  Save,
  Edit3,
  X,
  MailCheck,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { useAchievements, ALL_ACHIEVEMENTS } from "../contexts/AchievementContext";
import { AvatarModal } from "./AvatarModal";
import { ConfirmModal } from "./ConfirmModal";
import { deleteCurrentUserAccount, resendVerificationEmail } from "../firebase";
import { mapFirestoreActionError } from "../utils/support";
import { UserPortfolioItem, UserSocialLink } from "../types";

const DEFAULT_SOCIALS: UserSocialLink[] = [
  { name: "Roblox", connected: false, value: "" },
  { name: "Discord", connected: false, value: "" },
  { name: "GitHub", connected: false, value: "" },
  { name: "Twitter / X", connected: false, value: "" },
];

const SOCIAL_COLORS: Record<string, string> = {
  Roblox: "hover:text-red-400",
  Discord: "hover:text-[#5865F2]",
  GitHub: "hover:text-white",
  "Twitter / X": "hover:text-blue-400",
};

export function UserDashboard({
  onNavigate,
}: {
  onNavigate: (view: string) => void;
  key?: React.Key;
}) {
  const { user, updateProfile, logout } = useAuth();
  const { unlockedIds } = useAchievements();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState("overview");
  const [projects, setProjects] = useState<UserPortfolioItem[]>(user?.portfolio || []);
  const [socials, setSocials] = useState<UserSocialLink[]>(
    user?.socials && user.socials.length > 0 ? user.socials : DEFAULT_SOCIALS
  );

  // Modal states
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectRole, setNewProjectRole] = useState("Contributor");
  const [socialModalIndex, setSocialModalIndex] = useState<number | null>(null);
  const [socialInputValue, setSocialInputValue] = useState("");
  const [saving, setSaving] = useState(false);

  // Profile & Privacy states
  const [robloxUsername, setRobloxUsername] = useState(user?.name || "Player");
  const [bio, setBio] = useState(user?.bio || "Cadet of the Walls");
  const [themeColor, setThemeColor] = useState(user?.themeColor || "#D4AF37");
  const [isPublic, setIsPublic] = useState(user?.privacy?.isPublic ?? true);
  const [showPortfolio, setShowPortfolio] = useState(user?.privacy?.showPortfolio ?? true);
  const [showStats, setShowStats] = useState(user?.privacy?.showStats ?? true);
  const [showBadges, setShowBadges] = useState(user?.privacy?.showBadges ?? true);
  const [activityStatus, setActivityStatus] = useState(user?.activityStatus ?? true);

  useEffect(() => {
    if (!user) return;
    setRobloxUsername(user.name || "Player");
    setBio(user.bio || "Cadet of the Walls");
    setThemeColor(user.themeColor || "#D4AF37");
    setProjects(user.portfolio || []);
    setSocials(user.socials && user.socials.length > 0 ? user.socials : DEFAULT_SOCIALS);
    setIsPublic(user.privacy?.isPublic ?? true);
    setShowPortfolio(user.privacy?.showPortfolio ?? true);
    setShowStats(user.privacy?.showStats ?? true);
    setShowBadges(user.privacy?.showBadges ?? true);
    setActivityStatus(user.activityStatus ?? true);
  }, [user]);

  useEffect(() => {
    if (!isProjectModalOpen && socialModalIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsProjectModalOpen(false);
        setSocialModalIndex(null);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isProjectModalOpen, socialModalIndex]);

  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <Shield size={48} className="text-red-500 mb-4 opacity-50" />
        <h2 className="text-2xl font-serif italic text-white/80 mb-2">
          Authentication Required
        </h2>
        <p className="text-sm text-white/50 mb-6">
          Please sign in to view your developer hub.
        </p>
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="text-[10px] uppercase tracking-widest bg-[#D4AF37]/20 text-[#D4AF37] px-6 py-3 rounded border border-[#D4AF37]/30 hover:bg-[#D4AF37]/30 transition-colors"
        >
          Return Home
        </button>
      </div>
    );
  }

  const persistPartial = async (payload: Record<string, unknown>, successMsg: string) => {
    setSaving(true);
    try {
      await updateProfile(payload);
      addToast(successMsg, "success");
    } catch (err) {
      addToast(
        mapFirestoreActionError(err, "Failed to save changes to Firestore."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleOpenAddProject = () => {
    setNewProjectName("");
    setNewProjectRole("Contributor");
    setIsProjectModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    const nextProjects = [
      {
        name: newProjectName.trim().slice(0, 80),
        role: newProjectRole.trim().slice(0, 60) || "Contributor",
        views: "0",
      },
      ...projects,
    ].slice(0, 20);
    setProjects(nextProjects);
    setIsProjectModalOpen(false);
    await persistPartial({ portfolio: nextProjects }, "Project saved to portfolio.");
  };

  const toggleConnection = async (index: number) => {
    const target = socials[index];
    if (!target) return;

    if (target.connected) {
      const next = socials.map((item, i) =>
        i === index ? { ...item, connected: false, value: "" } : item
      );
      setSocials(next);
      await persistPartial({ socials: next }, `${target.name} unlinked.`);
    } else {
      setSocialModalIndex(index);
      setSocialInputValue("");
    }
  };

  const handleConfirmSocialLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (socialModalIndex === null || !socialInputValue.trim()) return;
    const target = socials[socialModalIndex];
    if (!target) return;

    const next = socials.map((item, i) =>
      i === socialModalIndex
        ? { ...item, connected: true, value: socialInputValue.trim().slice(0, 80) }
        : item
    );
    setSocials(next);
    setSocialModalIndex(null);
    await persistPartial({ socials: next }, `${target.name} linked successfully.`);
  };

  const handleSaveProfile = async () => {
    const cleanName = robloxUsername.trim();
    if (cleanName.length < 2 || cleanName.length > 64) {
      addToast("Display Name must be between 2 and 64 characters.", "error");
      return;
    }
    await persistPartial(
      {
        name: cleanName,
        bio: bio.trim(),
        themeColor,
      },
      "Profile settings saved to Firestore."
    );
  };

  const handlePrivacyToggle = async (
    patch: Partial<{
      isPublic: boolean;
      showPortfolio: boolean;
      showStats: boolean;
      showBadges: boolean;
      activityStatus: boolean;
    }>
  ) => {
    const nextPrivacy = {
      isPublic: patch.isPublic ?? isPublic,
      showPortfolio: patch.showPortfolio ?? showPortfolio,
      showStats: patch.showStats ?? showStats,
      showBadges: patch.showBadges ?? showBadges,
    };
    if (patch.isPublic !== undefined) setIsPublic(patch.isPublic);
    if (patch.showPortfolio !== undefined) setShowPortfolio(patch.showPortfolio);
    if (patch.showStats !== undefined) setShowStats(patch.showStats);
    if (patch.showBadges !== undefined) setShowBadges(patch.showBadges);
    if (patch.activityStatus !== undefined) setActivityStatus(patch.activityStatus);

    await persistPartial(
      {
        privacy: nextPrivacy,
        activityStatus: patch.activityStatus ?? activityStatus,
      },
      "Privacy preferences updated."
    );
  };

  const handleSendVerification = async () => {
    if (user.isTestSession) {
      addToast("Email verification is unavailable in preview sessions.", "info");
      return;
    }
    try {
      await resendVerificationEmail();
      addToast("Verification email sent. Check your inbox.", "success");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Could not send verification email.",
        "error"
      );
    }
  };

  const handleDeleteAccount = async () => {
    if (user.isTestSession) {
      await logout();
      addToast("Preview session closed.", "info");
      return;
    }
    try {
      await deleteCurrentUserAccount();
      await logout();
      addToast("Account and profile records permanently deleted.", "success");
      onNavigate("home");
    } catch (err) {
      addToast(
        err instanceof Error
          ? `${err.message} (You may need to sign in again before deleting your account.)`
          : "Account deletion failed.",
        "error"
      );
    }
  };

  const TABS = [
    { id: "overview", label: "Overview", icon: User },
    { id: "portfolio", label: "Portfolio", icon: Briefcase },
    { id: "achievements", label: "Achievements", icon: Award },
    { id: "connections", label: "Connections", icon: LinkIcon },
    { id: "profile", label: "Profile Customization", icon: Settings },
    { id: "privacy", label: "Privacy & Security", icon: Shield },
  ];

  const linkedCount = socials.filter((s) => s.connected).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row gap-8 w-full"
    >
      {/* Sidebar */}
      <div className="w-full md:w-64 flex flex-col gap-2 shrink-0">
        <div className="mb-8 px-4">
          <div
            className="text-[10px] font-mono text-[#D4AF37] uppercase tracking-[0.4em] mb-2"
            style={{ color: themeColor }}
          >
            Identity Hub
          </div>
          <h2 className="text-2xl font-serif italic">My Profile</h2>
        </div>

        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-all duration-300 ${
                isActive
                  ? "bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20"
                  : "text-white/50 hover:text-white/90 hover:bg-[#111]"
              }`}
              style={
                isActive
                  ? {
                      color: themeColor,
                      borderColor: `${themeColor}33`,
                      backgroundColor: `${themeColor}1a`,
                    }
                  : {}
              }
            >
              <Icon
                size={16}
                className={isActive ? "" : "opacity-70"}
                style={isActive ? { color: themeColor } : {}}
              />
              <span className="tracking-wide">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 bg-[#0a0a0a] border border-[#222] rounded-2xl overflow-hidden min-h-[600px] relative">
        <div
          className="h-32 opacity-20 relative transition-colors duration-500"
          style={{ backgroundColor: themeColor }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] to-transparent"></div>
        </div>

        <div className="px-8 pb-8 relative -mt-12">
          <div className="flex items-end gap-6 mb-12">
            <div className="relative group cursor-pointer">
              <img
                src={
                  user.profilePicture ||
                  `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(robloxUsername)}`
                }
                alt="Avatar"
                className="w-24 h-24 rounded-2xl border-4 border-[#0a0a0a] object-cover bg-[#111] transition-all"
              />
              <button
                type="button"
                aria-label="Change profile avatar"
                className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center justify-center transition-opacity"
                onClick={() => setIsAvatarModalOpen(true)}
              >
                <Edit3 size={20} className="text-white" />
              </button>
            </div>
            <div className="pb-2">
              <h1 className="text-3xl font-serif italic">{robloxUsername}</h1>
              <p className="text-sm text-white/50 font-mono mt-1">{bio}</p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "overview" && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-[#111] p-6 rounded-xl border border-[#222] flex flex-col justify-between">
                    <div className="text-white/50 text-xs uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Box size={14} /> Creations
                    </div>
                    <div className="text-3xl font-mono" style={{ color: themeColor }}>
                      {projects.length}
                    </div>
                  </div>
                  <div className="bg-[#111] p-6 rounded-xl border border-[#222] flex flex-col justify-between">
                    <div className="text-white/50 text-xs uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Award size={14} /> Badges
                    </div>
                    <div className="text-3xl font-mono" style={{ color: themeColor }}>
                      {unlockedIds.length} / {ALL_ACHIEVEMENTS.length}
                    </div>
                  </div>
                  <div className="bg-[#111] p-6 rounded-xl border border-[#222] flex flex-col justify-between">
                    <div className="text-white/50 text-xs uppercase tracking-widest mb-4 flex items-center gap-2">
                      <LinkIcon size={14} /> Linked Accounts
                    </div>
                    <div className="text-3xl font-mono" style={{ color: themeColor }}>
                      {linkedCount}
                    </div>
                  </div>
                  <div className="bg-[#111] p-6 rounded-xl border border-[#222] flex flex-col justify-between">
                    <div className="text-white/50 text-xs uppercase tracking-widest mb-4 flex items-center gap-2">
                      <MailCheck size={14} /> Verification
                    </div>
                    <div
                      className={`text-sm font-mono uppercase ${
                        user.emailVerified ? "text-green-400" : "text-yellow-400"
                      }`}
                    >
                      {user.emailVerified ? "Verified" : "Pending"}
                    </div>
                  </div>
                </div>

                <div className="bg-[#111] border border-[#222] rounded-xl p-6">
                  <h3 className="text-xs uppercase tracking-widest text-white/50 mb-4">
                    External Game Telemetry
                  </h3>
                  <p className="text-xs text-white/50 leading-relaxed">
                    Roblox Studio playtime hours, script commit counts, and live game telemetry will appear here automatically once Roblox Open Cloud OAuth / API integration is connected via a trusted backend.
                  </p>
                </div>
              </motion.div>
            )}

            {activeTab === "portfolio" && (
              <motion.div
                key="portfolio"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm uppercase tracking-widest text-white/70">
                    My Creations
                  </h3>
                  <button
                    type="button"
                    onClick={handleOpenAddProject}
                    className="text-[10px] uppercase tracking-widest text-black px-4 py-2 rounded font-bold transition-colors hover:brightness-110"
                    style={{ backgroundColor: themeColor }}
                  >
                    + Add Project
                  </button>
                </div>
                {projects.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {projects.map((proj, i) => (
                      <div
                        key={`${proj.name}-${i}`}
                        className="bg-[#111] border border-[#222] rounded-xl p-6 hover:border-[#444] transition-colors group"
                      >
                        <div className="flex justify-between items-start mb-4">
                          <h4 className="text-lg font-medium" style={{ color: themeColor }}>
                            {proj.name}
                          </h4>
                          <Code size={16} className="text-white/30" />
                        </div>
                        <div className="flex justify-between items-center text-xs text-white/50">
                          <span className="px-2 py-1 bg-[#222] rounded text-white/70">
                            {proj.role}
                          </span>
                          <span className="font-mono">{proj.views} views</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="border border-dashed border-[#222] rounded-xl p-10 text-center text-xs text-white/40">
                    No creations added yet. Click &ldquo;+ Add Project&rdquo; to showcase your work.
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === "achievements" && (
              <motion.div
                key="achievements"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <h3 className="text-sm uppercase tracking-widest text-white/70 mb-6">
                  Studio Badges
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {ALL_ACHIEVEMENTS.map((badge, i) => {
                    const isUnlocked = unlockedIds.includes(badge.id);
                    return (
                      <div
                        key={i}
                        className={`bg-[#111] border ${
                          isUnlocked ? "border-[#D4AF37]/50" : "border-[#222] opacity-50 grayscale"
                        } rounded-xl p-4 text-center transition-all`}
                      >
                        <div className="text-4xl mb-3 drop-shadow-md">{badge.icon}</div>
                        <div className="text-sm font-medium mb-1 text-white/90">{badge.name}</div>
                        <div className="text-[10px] text-white/40 leading-tight">{badge.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {activeTab === "connections" && (
              <motion.div
                key="connections"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <h3 className="text-sm uppercase tracking-widest text-white/70 mb-6">
                  Profile Handles (Self-Declared)
                </h3>
                <div className="space-y-4 max-w-2xl">
                  {socials.map((social, i) => (
                    <div
                      key={social.name}
                      className="flex flex-col sm:flex-row sm:items-center justify-between bg-[#111] border border-[#222] rounded-xl p-5 gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-2 h-2 rounded-full shadow-sm ${
                            social.connected
                              ? "bg-green-500 shadow-green-500/50"
                              : "bg-red-500 shadow-red-500/50"
                          }`}
                        ></div>
                        <span
                          className={`font-medium ${SOCIAL_COLORS[social.name] || ""} transition-colors`}
                        >
                          {social.name}
                        </span>
                      </div>
                      {social.connected ? (
                        <div className="flex items-center gap-4">
                          <span className="text-xs text-white/50 font-mono bg-[#1a1a1a] px-3 py-1 rounded">
                            {social.value}
                          </span>
                          <button
                            type="button"
                            onClick={() => void toggleConnection(i)}
                            className="text-[10px] uppercase tracking-widest text-white/30 hover:text-red-500 transition-colors"
                          >
                            Unlink
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void toggleConnection(i)}
                          className="text-[10px] uppercase tracking-widest bg-[#222] text-white/70 px-6 py-2 rounded hover:bg-[#333] transition-colors self-start sm:self-auto"
                        >
                          Set Handle
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === "profile" && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6 max-w-2xl"
              >
                <h3 className="text-sm uppercase tracking-widest text-white/70 mb-6">
                  Profile Customization
                </h3>
                <div className="space-y-5">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/50 block mb-2">
                      Display Name
                    </label>
                    <input
                      type="text"
                      minLength={2}
                      maxLength={64}
                      value={robloxUsername}
                      onChange={(e) => setRobloxUsername(e.target.value)}
                      className="w-full bg-[#111] border border-[#222] rounded px-4 py-3 text-sm text-white focus:border-[#D4AF37] outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/50 block mb-2">
                      Biography
                    </label>
                    <textarea
                      value={bio}
                      maxLength={300}
                      onChange={(e) => setBio(e.target.value)}
                      rows={4}
                      className="w-full bg-[#111] border border-[#222] rounded px-4 py-3 text-sm text-white focus:border-[#D4AF37] outline-none transition-colors resize-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/50 block mb-2">
                      Profile Avatar
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsAvatarModalOpen(true)}
                      className="text-[10px] uppercase tracking-widest bg-[#111] border border-[#333] hover:border-[#D4AF37] text-white px-5 py-2.5 rounded transition-colors"
                    >
                      Change Avatar URL or Preset
                    </button>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/50 block mb-3">
                      Theme Color
                    </label>
                    <div className="flex gap-4 flex-wrap">
                      {[
                        "#D4AF37",
                        "#4ade80",
                        "#60a5fa",
                        "#c084fc",
                        "#f87171",
                        "#eab308",
                        "#2dd4bf",
                      ].map((color) => (
                        <button
                          key={color}
                          type="button"
                          aria-label={`Select profile accent color ${color}`}
                          onClick={() => setThemeColor(color)}
                          className={`w-8 h-8 rounded-full border-2 transition-transform ${
                            themeColor === color ? "border-white scale-110 shadow-lg" : "border-transparent"
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="pt-6">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveProfile()}
                      className="flex items-center gap-2 text-[10px] uppercase tracking-widest bg-[#D4AF37] text-black px-8 py-3 rounded font-bold hover:bg-white transition-colors disabled:opacity-50"
                    >
                      <Save size={14} />
                      {saving ? "Saving..." : "Save Settings"}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "privacy" && (
              <motion.div
                key="privacy"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6 max-w-2xl"
              >
                <h3 className="text-sm uppercase tracking-widest text-white/70 mb-6">
                  Privacy &amp; Security
                </h3>
                <div className="space-y-4">
                  <div className="bg-[#111] border border-[#222] rounded-xl p-6 flex flex-col gap-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#222]">
                      <div>
                        <h4 className="text-sm font-medium mb-1 text-white/90">Public Profile</h4>
                        <p className="text-xs text-white/40">
                          Allow signed-in members to view your non-PII profile.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handlePrivacyToggle({ isPublic: !isPublic })}
                        className={`w-12 h-6 rounded-full relative transition-colors ${
                          isPublic ? "bg-[#D4AF37]" : "bg-[#333]"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                            isPublic ? "left-7" : "left-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h4 className="text-sm font-medium mb-1 text-white/90">Show Portfolio</h4>
                        <p className="text-xs text-white/40">
                          Display your creations on your profile.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handlePrivacyToggle({ showPortfolio: !showPortfolio })}
                        disabled={!isPublic}
                        className={`w-12 h-6 rounded-full relative transition-colors ${
                          showPortfolio && isPublic ? "bg-[#D4AF37]" : "bg-[#333]"
                        } ${!isPublic && "opacity-50 cursor-not-allowed"}`}
                      >
                        <div
                          className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                            showPortfolio && isPublic ? "left-7" : "left-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h4 className="text-sm font-medium mb-1 text-white/90">Show Statistics</h4>
                        <p className="text-xs text-white/40">
                          Display studio activity metrics.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handlePrivacyToggle({ showStats: !showStats })}
                        disabled={!isPublic}
                        className={`w-12 h-6 rounded-full relative transition-colors ${
                          showStats && isPublic ? "bg-[#D4AF37]" : "bg-[#333]"
                        } ${!isPublic && "opacity-50 cursor-not-allowed"}`}
                      >
                        <div
                          className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                            showStats && isPublic ? "left-7" : "left-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h4 className="text-sm font-medium mb-1 text-white/90">Show Badges</h4>
                        <p className="text-xs text-white/40">
                          Display your studio achievements publicly.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handlePrivacyToggle({ showBadges: !showBadges })}
                        disabled={!isPublic}
                        className={`w-12 h-6 rounded-full relative transition-colors ${
                          showBadges && isPublic ? "bg-[#D4AF37]" : "bg-[#333]"
                        } ${!isPublic && "opacity-50 cursor-not-allowed"}`}
                      >
                        <div
                          className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                            showBadges && isPublic ? "left-7" : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#111] border border-[#222] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-medium mb-1 text-white/90">
                        Email Verification
                      </h4>
                      <p className="text-xs text-white/40">
                        {user.emailVerified
                          ? "Your Firebase email address is verified."
                          : "Verify your email address via Firebase Authentication."}
                      </p>
                    </div>
                    {user.emailVerified ? (
                      <span className="text-[10px] uppercase tracking-widest text-green-400 border border-green-500/30 bg-green-500/10 px-4 py-2 rounded">
                        Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleSendVerification()}
                        className="text-[10px] uppercase tracking-widest border border-[#333] hover:border-[#D4AF37] hover:text-[#D4AF37] text-white px-6 py-2 rounded transition-colors self-start sm:self-auto"
                      >
                        Send Link
                      </button>
                    )}
                  </div>

                  <div className="bg-[#111] border border-[#222] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-medium mb-1 text-white/90">Activity Status</h4>
                      <p className="text-xs text-white/40">
                        Indicate availability status on your studio profile.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handlePrivacyToggle({ activityStatus: !activityStatus })}
                      className={`w-12 h-6 rounded-full relative transition-colors ${
                        activityStatus ? "bg-[#D4AF37]" : "bg-[#333]"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                          activityStatus ? "left-7" : "left-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="bg-[#111] border border-red-500/20 rounded-xl p-6 mt-12 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-red-500/50"></div>
                    <h4 className="text-sm font-medium text-red-500 mb-2">Danger Zone</h4>
                    <p className="text-xs text-white/40 mb-5 max-w-md leading-relaxed">
                      Permanently delete your account and associated profile data (LGPD Art. 18 right to erasure). This action cannot be undone.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsDeleteConfirmOpen(true)}
                      className="text-[10px] uppercase tracking-widest bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white border border-red-500/30 px-6 py-3 rounded transition-colors font-bold"
                    >
                      Delete Account
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Add Project Modal */}
      <AnimatePresence>
        {isProjectModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Add project to portfolio"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-[#0C0C0C] border border-[#222] p-8 relative rounded-lg shadow-2xl"
            >
              <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-60"></div>
              <button
                type="button"
                aria-label="Close add project dialog"
                onClick={() => setIsProjectModalOpen(false)}
                className="absolute top-5 right-5 text-white/40 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
              <h3 className="text-xl font-serif italic text-white/90 mb-1">Add Project</h3>
              <p className="text-[10px] text-white/40 uppercase tracking-widest font-mono mb-6">
                Portfolio Showcase
              </p>

              <form onSubmit={handleSaveProject} className="flex flex-col gap-4">
                <div>
                  <label className="text-[9px] uppercase tracking-widest text-white/50 block mb-1.5 font-mono">
                    Project Name
                  </label>
                  <input
                    required
                    type="text"
                    maxLength={80}
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="e.g. Wall Maria Defenses"
                    className="w-full bg-[#111] border border-[#333] text-sm p-3 rounded outline-none focus:border-[#D4AF37] text-white transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[9px] uppercase tracking-widest text-white/50 block mb-1.5 font-mono">
                    Your Role
                  </label>
                  <input
                    required
                    type="text"
                    maxLength={60}
                    value={newProjectRole}
                    onChange={(e) => setNewProjectRole(e.target.value)}
                    placeholder="e.g. Scripter / Modeller / Architect"
                    className="w-full bg-[#111] border border-[#333] text-sm p-3 rounded outline-none focus:border-[#D4AF37] text-white transition-colors"
                  />
                </div>
                <div className="flex gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setIsProjectModalOpen(false)}
                    className="flex-1 py-3 text-[10px] uppercase tracking-widest border border-[#333] hover:bg-white/5 rounded text-white/60 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 text-[10px] uppercase tracking-widest bg-[#D4AF37] text-black font-bold hover:bg-[#c5a230] rounded transition-colors"
                  >
                    Add Creation
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Social Connection Modal */}
      <AnimatePresence>
        {socialModalIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Link social handle"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-[#0C0C0C] border border-[#222] p-8 relative rounded-lg shadow-2xl"
            >
              <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-60"></div>
              <button
                type="button"
                aria-label="Close social handle dialog"
                onClick={() => setSocialModalIndex(null)}
                className="absolute top-5 right-5 text-white/40 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
              <h3 className="text-xl font-serif italic text-white/90 mb-1">
                Set {socials[socialModalIndex]?.name} Handle
              </h3>
              <p className="text-[10px] text-white/40 uppercase tracking-widest font-mono mb-6">
                Display handle on your developer profile
              </p>

              <form onSubmit={handleConfirmSocialLink} className="flex flex-col gap-4">
                <div>
                  <label className="text-[9px] uppercase tracking-widest text-white/50 block mb-1.5 font-mono">
                    {socials[socialModalIndex]?.name} Handle / Username
                  </label>
                  <input
                    required
                    type="text"
                    maxLength={80}
                    value={socialInputValue}
                    onChange={(e) => setSocialInputValue(e.target.value)}
                    placeholder={`Enter your ${socials[socialModalIndex]?.name} username`}
                    className="w-full bg-[#111] border border-[#333] text-sm p-3 rounded outline-none focus:border-[#D4AF37] text-white transition-colors"
                  />
                </div>
                <div className="flex gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setSocialModalIndex(null)}
                    className="flex-1 py-3 text-[10px] uppercase tracking-widest border border-[#333] hover:bg-white/5 rounded text-white/60 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 text-[10px] uppercase tracking-widest bg-[#D4AF37] text-black font-bold hover:bg-[#c5a230] rounded transition-colors"
                  >
                    Save Handle
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={() => void handleDeleteAccount()}
        title="Delete Account?"
        description="This permanently erases your user profile documents and deletes your Firebase Authentication account."
        confirmText="Delete Permanently"
        destructive={true}
        countdownSeconds={5}
      />

      <AvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
      />
    </motion.div>
  );
}
