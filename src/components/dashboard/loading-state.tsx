"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Progress } from "@/components/ui/progress";

const STEPS = [
  "Crawling homepage...",
  "Discovering collections and product pages...",
  "Extracting product catalog and pricing evidence...",
  "Analyzing cart, trust and merchandising patterns...",
  "Running CRO scoring engine...",
  "Generating prioritized recommendations...",
];

export function LoadingState({ active }: { active: boolean }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % STEPS.length);
    }, 1700);
    return () => clearInterval(timer);
  }, [active]);

  const progress = useMemo(() => ((index + 1) / STEPS.length) * 100, [index]);

  if (!active) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-slate-200 bg-white/85 p-5"
    >
      <p className="text-sm font-medium text-slate-800">{STEPS[index]}</p>
      <Progress value={progress} className="mt-3" />
      <div className="mt-3 flex gap-1">
        {STEPS.map((step, i) => (
          <span
            key={step}
            className={`h-1.5 flex-1 rounded-full ${i <= index ? "bg-slate-900" : "bg-slate-200"}`}
          />
        ))}
      </div>
    </motion.div>
  );
}
