import React from "react";
import { motion } from "motion/react";
import { ArrowRight, ShieldCheck, Compass } from "lucide-react";
import { CMS_DATA } from "../data";

export function ProjectsPage({ onNavigate }: { onNavigate?: (view: string) => void; key?: React.Key }) {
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
          Active Productions
        </div>

        <h2 className="text-3xl sm:text-5xl font-serif font-semibold tracking-tight text-[#EDEAE2] leading-[1.06] mb-4">
          Studio Experiences
        </h2>

        <p className="text-sm sm:text-base leading-relaxed text-[#9C9990] max-w-2xl">
          Every XPR Studio project is built around structured Attack on Titan roleplay, responsive ODM mobility, and active moderation rather than rushed releases.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {CMS_DATA.experiences.map((exp, idx) => (
          <article
            key={exp.id}
            className="bg-[#141618] border border-[#26292D] hover:border-[#373B42] rounded overflow-hidden flex flex-col transition-colors"
          >
            <div className="relative h-56 sm:h-64 overflow-hidden bg-[#0D0E10]">
              <img
                src={exp.image}
                alt={exp.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141618] via-[#141618]/25 to-transparent" />
              <div className="absolute bottom-3.5 left-5 right-5 flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.14em]">
                <span className="text-[#C4A048]">{exp.status}</span>
                <span className="text-[#9C9990] tabular-nums">Sector 0{idx + 1}</span>
              </div>
            </div>

            <div className="p-6 flex flex-col flex-1">
              <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#9C9990] mb-2">
                {exp.tags.join(" · ")}
              </div>
              <h3 className="text-2xl font-serif font-semibold text-[#EDEAE2] mb-2.5">
                {exp.title}
              </h3>
              <p className="text-sm text-[#9C9990] leading-relaxed mb-6 flex-1">
                {exp.desc}
              </p>

              <div className="pt-4 border-t border-[#26292D] flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs font-mono text-[#68665F] flex items-center gap-2">
                  {idx === 0 ? (
                    <ShieldCheck size={14} className="text-[#5E6B50]" />
                  ) : (
                    <Compass size={14} className="text-[#C4A048]" />
                  )}
                  {exp.meta}
                </span>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate(idx === 0 ? "wiki" : "blog")}
                    className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.12em] text-[#C4A048] hover:text-[#D4B25C] transition-colors"
                  >
                    {idx === 0 ? "Read Field Wiki" : "Follow Updates"}
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </motion.div>
  );
}
