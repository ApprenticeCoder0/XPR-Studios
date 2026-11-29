import { STUDIO_MEDIA } from "./assets/media";

export const CMS_DATA = {
  socials: {
    discord: "https://discord.gg/v8FycHgHP"
  },
  hero: {
    title: "XPR Studio",
    subtitle: "Welcome to the ultimate Attack on Titan roleplay environment. Create your own story, fight for humanity, and shape the world.",
  },
  stats: [
    { num: "AoT", label: "Flagship Experience" },
    { num: "1", label: "Active Project" },
    { num: "RP", label: "Serious Roleplay" },
    { num: "N:H", label: "Staff Team" },
  ],
  about: {
    title: "Built by players,\nfor players",
    subtitle: "We started as a passionate community for Roblox roleplay — and grew into a studio crafting immersive Attack on Titan experiences.",
    p1: "XPR Studio is an independent Roblox game development group dedicated to creating serious, well-designed roleplay environments. Currently, our main focus is an expansive Attack on Titan roleplay game where users make their own history.",
    p2: "Every mechanic we build undergoes thorough internal testing, active staff oversight, and a governance structure that keeps the community at the center of all decisions. Dedicate your heart!",
    pillars: [
      {
        title: "Careful development",
        desc: "Every ODM gear mechanic and titan interaction is tested and iterated before reaching our servers. No rushed releases.",
        icon: "⚙️",
        color: "text-[#D4AF37]",
        bg: "bg-[#D4AF37]/20",
      },
      {
        title: "Active moderation",
        desc: "Our N:H team enforces rules consistently so the roleplay stays fair and immersive for everyone.",
        icon: "🛡️",
        color: "text-green-500",
        bg: "bg-green-500/20",
      },
      {
        title: "Community first",
        desc: "Feedback is taken seriously — from rule changes to story events, players have a voice.",
        icon: "🤝",
        color: "text-blue-500",
        bg: "bg-blue-500/20",
      },
    ],
  },
  experiences: [
    {
      id: "aot-last-stand",
      title: "Attack on Titan: The Last Stand",
      desc: "An immersive open-world roleplay set within the Walls. Join a regiment, survive titan attacks, uncover mysteries, and forge your own path.",
      tags: ["Anime RP", "Action", "Active"],
      icon: "⚔️",
      image: STUDIO_MEDIA.shiganshinaOutpost,
      status: "Live Production",
      meta: "Permadeath Canon • Regiment Progression",
      bg: "bg-[#0a0a0a]",
      grad: "from-[#D4AF37] to-[#8a7224]",
    },
    {
      id: "project-alpha",
      title: "Project Alpha (In Dev)",
      desc: "Our next upcoming project focusing on a completely different genre. Stay tuned for announcements in our Discord.",
      tags: ["Upcoming", "Secret", "In Dev"],
      icon: "🤫",
      image: STUDIO_MEDIA.expeditionForest,
      status: "In Development",
      meta: "Internal Prototyping • Discord Announcements",
      bg: "bg-[#111]",
      grad: "from-[#444] to-[#222]",
    },
  ],
  rules: [
    {
      num: "01",
      title: "Respect all players",
      desc: "Harassment, hate speech, and targeted toxicity will result in an immediate permanent ban — no warnings.",
    },
    {
      num: "02",
      title: "No exploiting or cheating",
      desc: "Using third-party software, scripts, or glitches to gain an unfair advantage is a bannable offense on first detection.",
    },
    {
      num: "03",
      title: "Stay in character",
      desc: "Metagaming — using out-of-game knowledge to influence in-game decisions — breaks immersion for everyone and is enforced strictly.",
    },
    {
      num: "04",
      title: "Respect permadeath rules",
      desc: "If your character dies in a sanctioned permadeath event (e.g., eaten by a Titan), they are gone. Attempts to circumvent this outcome will be reviewed by staff.",
    },
    {
      num: "05",
      title: "Follow staff instructions",
      desc: "Staff members have final authority during active situations. Arguing during an incident escalates the matter — use the support portal instead.",
    },
    {
      num: "06",
      title: "No impersonation",
      desc: "Impersonating another player, staff member, or XPR Studio personnel — in-game or externally — carries a permanent ban.",
    },
  ],
  team: [
    {
      name: "Player",
      desc: "Every registered community member. Can open support tickets and participate in all experiences.",
      icon: "👤",
      color: "text-white/50",
      tag: "Community",
      tagClass: "bg-[#222] text-white/50",
    },
    {
      name: "Staff",
      desc: "Front-line moderators who handle in-game situations, respond to tickets, and maintain order on the servers.",
      icon: "🛡️",
      color: "text-[#D4AF37]",
      tag: "Moderation",
      tagClass: "bg-[#D4AF37]/20 text-[#D4AF37]",
    },
    {
      name: "Senior Dept.",
      desc: "Experienced staff who mentor new moderators, handle escalated cases, and contribute to policy decisions.",
      icon: "⭐",
      color: "text-green-400",
      tag: "Elevated Access",
      tagClass: "bg-green-900/40 text-green-400",
    },
    {
      name: "Executive Dept.",
      desc: "Senior leadership responsible for strategic direction, cross-department coordination, and major rulings.",
      icon: "💼",
      color: "text-indigo-400",
      tag: "Leadership",
      tagClass: "bg-indigo-900/40 text-indigo-400",
    },
    {
      name: "Head Dept.",
      desc: "The studio founders and highest authority. Final decision-makers on bans, appeals, and team management.",
      icon: "👑",
      color: "text-amber-500",
      tag: "Full Authority",
      tagClass: "bg-amber-500/20 border border-amber-500/30 text-amber-500",
    },
  ],
};
