import { useEffect, useState } from "react";
import type { Generation } from "@/lib/client/store";
import type { Widget } from "@/lib/spec/schema";

// Expected layout while the model writes: KPI row then charts. Arrived widgets consume slots.
const SLOTS: Widget["size"][] = ["sm", "sm", "sm", "sm", "lg", "sm", "md", "md"];

const STEPS = [
  { key: "guard", label: "Checking request" },
  { key: "writing", label: "Writing spec" },
  { key: "validating", label: "Validating fields" },
  { key: "finishing", label: "Saving" },
] as const;

export const useForge = (generation: Generation | null) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!generation) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [generation]);

  if (!generation) return null;
  const count = generation.widgets.length;
  const ghosts = SLOTS.slice(Math.min(count, SLOTS.length));
  const stage = generation.phase === "guard" ? 0 : generation.phase === "finishing" ? 3 : count > 0 ? 2 : 1;
  const lines = generation.raw.split(/(?<=[,{\[])/).slice(-160);
  return {
    elapsed: ((now - generation.startedAt) / 1000).toFixed(1),
    count,
    ghosts,
    steps: STEPS.map((s, i) => ({ ...s, state: i < stage ? "done" : i === stage ? "active" : "todo" })),
    status: generation.status,
    title: generation.title,
    failed: generation.phase === "rejected" || generation.phase === "error",
    message: generation.message,
    prompt: generation.prompt,
    lines,
  };
};
