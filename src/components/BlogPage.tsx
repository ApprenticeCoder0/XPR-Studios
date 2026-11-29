import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Calendar, User, ArrowRight, X } from "lucide-react";
import { STUDIO_MEDIA } from "../assets/media";

interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  body: string[];
  author: string;
  date: string;
  category: string;
  image: string;
  featured: boolean;
}

const BLOG_POSTS: BlogPost[] = [
  {
    id: "shiganshina-2-4",
    title: "Update 2.4: The Walls Fall — Shiganshina District",
    excerpt:
      "Inspect the rebuilt Shiganshina perimeter, refined ODM grapple momentum, and updated Titan breach alert protocols.",
    body: [
      "Shiganshina District has been rebuilt from the ground up with tighter street geometry for ODM anchor lines, garrison rooftop cannons, and clear sightlines toward the outer gate.",
      "Omni-Directional Mobility gear now distinguishes short emergency bursts from long-range wall ascents, rewarding disciplined gas management during sustained expeditions.",
      "Staff patrol tools and ticket response workflows have also been linked to the XPR Studio Support portal for faster review of permadeath and combat reports.",
    ],
    author: "XPR_Dev",
    date: "July 01, 2026",
    category: "Game Update",
    image: STUDIO_MEDIA.shiganshinaOutpost,
    featured: true,
  },
  {
    id: "regiment-spotlight",
    title: "Community Spotlight: Coordinated Expedition Signals",
    excerpt:
      "Highlighting Scout Regiment formation discipline and green/red flare relays during last month's perimeter push.",
    body: [
      "Last month's regiment trial tested long-distance communication without voice reliance. Squad leads used color-coded flare dispatches to re-route supply wagons around abnormal sightings.",
      "Thank you to every cadet, garrison officer, and N:H moderator who kept scenes grounded in character from muster to retreat.",
    ],
    author: "CommunityTeam",
    date: "June 28, 2026",
    category: "Community",
    image: STUDIO_MEDIA.heroWallCitadel,
    featured: false,
  },
  {
    id: "titan-ai-notes",
    title: "Engineering Notes: Pure Titan Pathing & Sightlines",
    excerpt:
      "How our engineering team refined Pure Titan obstacle avoidance around Giant Forest trunks and masonry ramparts.",
    body: [
      "Early pathfinding struggled when Titans chased ODM users weaving between tall Giant Forest timber. We separated line-of-sight acquisition from vertical anchor sweeps.",
      "The result feels calmer at distance and far more dangerous when a squad loses elevation near open cobblestone.",
    ],
    author: "TechLead",
    date: "June 15, 2026",
    category: "Dev Dispatch",
    image: STUDIO_MEDIA.expeditionForest,
    featured: false,
  },
];

export function BlogPage() {
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const featured = BLOG_POSTS.find((p) => p.featured);
  const others = BLOG_POSTS.filter((p) => !p.featured);

  useEffect(() => {
    if (!selectedPost) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedPost(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedPost]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="px-5 sm:px-10 lg:px-12 py-12 sm:py-16 max-w-6xl mx-auto w-full flex flex-col"
    >
      <div className="flex flex-col mb-10 border-b border-[#26292D] pb-8">
        <div className="text-xs font-mono text-[#9C9990] uppercase tracking-[0.18em] mb-3">
          Field Dispatches
        </div>
        <h2 className="text-3xl sm:text-5xl font-serif font-semibold tracking-tight leading-[1.06] text-[#EDEAE2]">
          Developer & Regiment Log
        </h2>
      </div>

      {featured && (
        <button
          type="button"
          onClick={() => setSelectedPost(featured)}
          className="text-left group relative rounded overflow-hidden min-h-[360px] sm:min-h-[420px] mb-8 flex flex-col justify-end p-6 sm:p-10 border border-[#26292D] hover:border-[#373B42] transition-colors bg-[#141618]"
        >
          <img
            src={featured.image}
            alt={featured.title}
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0E10] via-[#0D0E10]/70 to-transparent" />

          <div className="relative z-10 max-w-3xl">
            <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C4A048] mb-2.5">
              {featured.category} · Featured Dispatch
            </div>
            <h3 className="text-3xl sm:text-4xl font-serif font-semibold text-[#EDEAE2] mb-2.5 group-hover:text-[#D4B25C] transition-colors">
              {featured.title}
            </h3>
            <p className="text-[#EDEAE2]/85 mb-5 text-sm leading-relaxed max-w-2xl">
              {featured.excerpt}
            </p>
            <div className="flex flex-wrap items-center gap-6 text-[11px] uppercase tracking-[0.12em] text-[#9C9990] font-mono w-full">
              <span className="flex items-center gap-2">
                <User size={13} /> {featured.author}
              </span>
              <span className="flex items-center gap-2">
                <Calendar size={13} /> {featured.date}
              </span>
              <span className="text-[#C4A048] inline-flex items-center gap-1.5 sm:ml-auto">
                Read Dispatch <ArrowRight size={13} />
              </span>
            </div>
          </div>
        </button>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {others.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => setSelectedPost(post)}
            className="text-left group border border-[#26292D] bg-[#141618] hover:border-[#373B42] rounded overflow-hidden transition-colors flex flex-col"
          >
            <div className="h-48 w-full overflow-hidden relative bg-[#0D0E10]">
              <img
                src={post.image}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-col flex-1 w-full">
              <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#C4A048] mb-2">
                {post.category}
              </div>
              <h3 className="text-2xl font-serif font-semibold text-[#EDEAE2] group-hover:text-white mb-2.5">
                {post.title}
              </h3>
              <p className="text-sm text-[#9C9990] leading-relaxed mb-5 flex-1">
                {post.excerpt}
              </p>

              <div className="flex items-center justify-between pt-4 border-t border-[#26292D] text-[11px] uppercase tracking-[0.12em] text-[#68665F] font-mono w-full">
                <span>{post.date}</span>
                <span className="text-[#C4A048] inline-flex items-center gap-1.5">
                  Open <ArrowRight size={13} />
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {selectedPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/75"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="dispatch-modal-title"
              initial={{ scale: 0.98, y: 8 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.98, y: 8 }}
              className="w-full max-w-2xl bg-[#141618] border border-[#373B42] rounded overflow-hidden shadow-2xl max-h-[88vh] flex flex-col"
            >
              <div className="relative h-52 shrink-0 bg-[#0D0E10]">
                <img
                  src={selectedPost.image}
                  alt={selectedPost.title}
                  className="w-full h-full object-cover opacity-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141618] to-transparent" />
                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  aria-label="Close dispatch"
                  className="absolute top-4 right-4 p-2 rounded bg-[#0D0E10]/90 border border-[#26292D] text-[#EDEAE2] hover:border-[#C4A048]"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar space-y-4">
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#C4A048]">
                  {selectedPost.category} · {selectedPost.date} · {selectedPost.author}
                </div>
                <h3 id="dispatch-modal-title" className="text-2xl sm:text-3xl font-serif font-semibold text-[#EDEAE2]">
                  {selectedPost.title}
                </h3>
                <div className="space-y-4 pt-2 text-sm text-[#EDEAE2]/85 leading-relaxed">
                  {selectedPost.body.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
