"use client";

import dynamic from "next/dynamic";

// Client-only: saved dashboards live in localStorage, so SSR would only flash the wrong state.
export const PlaygroundLoader = dynamic(() => import("./playground").then((m) => m.Playground), {
  ssr: false,
  loading: () => <div className="min-h-dvh" />,
});
