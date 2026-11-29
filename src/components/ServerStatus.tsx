import React from "react";
import { motion } from "motion/react";
import { Users, Clock, AlertCircle } from "lucide-react";

export function ServerStatus() {
  const experiences = [
    {
      name: "Attack on Titan: The Last Stand",
      status: "integration_pending",
      note: "Awaiting Roblox Open Cloud API",
    },
    {
      name: "Project Alpha",
      status: "in_development",
      note: "In Internal Development",
    },
  ];

  return (
    <section className="py-24 px-12 sm:px-24 border-t border-[#1A1A1A] relative bg-[#0C0C0C]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="text-[10px] font-mono text-[#D4AF37] uppercase tracking-[0.4em] mb-8 flex items-center gap-4"
        >
          <span className="w-8 h-[1px] bg-[#D4AF37]/50"></span>
          Experience Telemetry Status
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6">
          {experiences.map((exp, i) => (
            <motion.div
              key={exp.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-[#111] border border-[#222] p-6 rounded-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-medium text-white/90">{exp.name}</h4>
                <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
              </div>

              <div className="space-y-3 text-xs text-white/50">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Users size={12} /> Active Players
                  </span>
                  <span className="font-mono text-white/60">Telemetry Pending</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#222]">
                  <span className="flex items-center gap-2">
                    <Clock size={12} /> Status
                  </span>
                  <span className="text-yellow-400 font-mono flex items-center gap-1.5">
                    <AlertCircle size={12} /> {exp.note}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
