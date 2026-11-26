"use client";

import { useOverlayScrollbar } from "@/hooks/use-overlay-scrollbar";

export const OverlayScrollbar = () => {
  const { thumb, onPointerDown, onPointerEnter, onPointerLeave } = useOverlayScrollbar();
  return (
    <div
      aria-hidden
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className="fixed z-50 w-1.5 cursor-grab rounded-full bg-white/20 transition-opacity duration-300 hover:bg-white/35 active:cursor-grabbing"
      style={{ top: thumb.top, left: thumb.left, height: thumb.height, opacity: thumb.visible ? 1 : 0, pointerEvents: thumb.visible ? "auto" : "none" }}
    />
  );
};
