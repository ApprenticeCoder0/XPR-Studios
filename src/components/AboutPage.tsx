import React, { useState } from "react";
import { motion } from "motion/react";
import { Cog, Shield, Handshake, Plus, Minus } from "lucide-react";
import { CMS_DATA } from "../data";

const PILLAR_ICONS = [Cog, Shield, Handshake];

export function AboutPage() {
  const { about, team } = CMS_DATA;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="px-5 sm:px-10 lg:px-12 py-12 sm:py-16 max-w-6xl mx-auto w-full flex flex-col"
    >
      <div className="flex flex-col mb-14">
        <div className="text-xs font-mono text-[#9C9990] uppercase tracking-[0.18em] mb-3">
          Studio Dossier
        </div>

        <h2 className="text-3xl sm:text-5xl font-serif font-semibold tracking-tight leading-[1.06] mb-5 whitespace-pre-line text-[#EDEAE2]">
          {about.title}
        </h2>

        <div className="max-w-3xl space-y-3.5">
          <p className="text-lg sm:text-xl leading-relaxed text-[#EDEAE2]/90 font-serif">
            {about.subtitle}
          </p>
          <p className="text-sm leading-relaxed text-[#9C9990]">{about.p1}</p>
          <p className="text-sm leading-relaxed text-[#9C9990]">{about.p2}</p>
        </div>

        <div className="mt-10 grid md:grid-cols-3 border border-[#26292D] rounded bg-[#141618] divide-y md:divide-y-0 md:divide-x divide-[#26292D]">
          {about.pillars.map((pillar, i) => {
            const Icon = PILLAR_ICONS[i] || Shield;
            return (
              <div key={pillar.title} className="p-6">
                <div className="w-8 h-8 rounded bg-[#1B1E21] border border-[#26292D] flex items-center justify-center text-[#C4A048] mb-3.5">
                  <Icon size={16} />
                </div>
                <h3 className="text-base font-semibold text-[#EDEAE2] mb-1.5">
                  {pillar.title}
                </h3>
                <p className="text-xs text-[#9C9990] leading-relaxed">
                  {pillar.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#26292D] pt-12 mb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-mono text-[#9C9990] uppercase tracking-[0.16em] mb-1.5">
              Governance Hierarchy
            </div>
            <h3 className="text-2xl sm:text-3xl font-serif font-semibold text-[#EDEAE2]">
              Chain of Command
            </h3>
          </div>
          <span className="text-xs font-mono text-[#68665F]">
            N:H Structured Moderation
          </span>
        </div>

        <div className="border border-[#26292D] rounded bg-[#141618] divide-y divide-[#26292D]">
          {team.map((role, idx) => (
            <div
              key={role.name}
              className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-[#C4A048] tabular-nums">
                    0{idx + 1}
                  </span>
                  <h4 className="text-base font-semibold text-[#EDEAE2]">
                    {role.name}
                  </h4>
                </div>
                <p className="text-xs text-[#9C9990] leading-relaxed sm:pl-7">
                  {role.desc}
                </p>
              </div>
              <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#9C9990] shrink-0 sm:text-right">
                {role.tag}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-[#26292D] pt-12">
        <h3 className="text-2xl sm:text-3xl font-serif font-semibold text-[#EDEAE2] mb-6">
          Frequently Asked Questions
        </h3>
        <div className="max-w-3xl divide-y divide-[#26292D] border-t border-b border-[#26292D]">
          <FAQItem
            q="What is XPR Studio?"
            a="XPR Studio is an independent Roblox development collective focused on serious Attack on Titan roleplay experiences, built around regiment progression and structured moderation."
          />
          <FAQItem
            q="Is Attack on Titan: The Last Stand free to play?"
            a="Yes. Access to the core roleplay experience on Roblox is free. Community support, appeals, and wiki resources are available directly through this portal."
          />
          <FAQItem
            q="How does permadeath work?"
            a="During sanctioned expeditions or titan breaches, a character killed in-canon concludes their storyline. If you suspect rule-breaking or a bug caused an unfair death, open a Permadeath ticket in Support."
          />
          <FAQItem
            q="Where can I report a rule-breaker or appeal a ban?"
            a="Sign in and visit Support to submit a ticket, or look up public disciplinary IDs in the Ban Database to initiate an appeal."
          />
        </div>
      </div>
    </motion.div>
  );
}

function FAQItem({ q, a }: { q: string; a: string }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="py-4">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 text-left py-1 min-h-[40px]"
      >
        <h4 className="text-sm font-medium text-[#EDEAE2]">{q}</h4>
        <span className="text-[#C4A048] shrink-0">
          {isOpen ? <Minus size={16} /> : <Plus size={16} />}
        </span>
      </button>
      {isOpen && (
        <p className="text-xs sm:text-sm text-[#9C9990] leading-relaxed pt-2 pb-1">
          {a}
        </p>
      )}
    </div>
  );
}
