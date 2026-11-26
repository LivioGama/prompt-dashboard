import { useCallback, useEffect, useRef, useState } from "react";

type Thumb = { top: number; left: number; height: number; visible: boolean };

const HIDE_AFTER_MS = 1000;
const MIN_THUMB = 28;

const scrollerOf = (target: EventTarget | null): Element | null =>
  target === document || target === document.documentElement || target === document.body ? document.scrollingElement : target instanceof Element ? target : null;

const geometry = (el: Element) => {
  const isDoc = el === document.scrollingElement;
  const rect = isDoc ? { top: 0, right: window.innerWidth } : el.getBoundingClientRect();
  const { scrollHeight, clientHeight, scrollTop } = el;
  if (scrollHeight <= clientHeight + 1) return null;
  const height = Math.max(MIN_THUMB, (clientHeight * clientHeight) / scrollHeight);
  const ratio = scrollTop / (scrollHeight - clientHeight);
  return { top: rect.top + ratio * (clientHeight - height), left: rect.right - 9, height, travel: clientHeight - height, range: scrollHeight - clientHeight };
};

// One overlay thumb for every scroller on the page: zero layout space, no track,
// visible ~1 s after a scroll, kept while hovered or dragged, draggable.
export const useOverlayScrollbar = () => {
  const [thumb, setThumb] = useState<Thumb>({ top: 0, left: 0, height: 0, visible: false });
  const target = useRef<Element | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const hovered = useRef(false);
  const drag = useRef<{ startY: number; startTop: number } | null>(null);

  const scheduleHide = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (!hovered.current && !drag.current) setThumb((t) => ({ ...t, visible: false }));
    }, HIDE_AFTER_MS);
  }, []);

  const sync = useCallback(() => {
    const g = target.current && geometry(target.current);
    if (!g) return;
    setThumb({ top: g.top, left: g.left, height: g.height, visible: true });
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    const onScroll = (e: Event) => {
      target.current = scrollerOf(e.target);
      sync();
    };
    const onMove = (e: PointerEvent) => {
      const el = target.current;
      const g = el && geometry(el);
      if (!drag.current || !el || !g) return;
      el.scrollTop = drag.current.startTop + ((e.clientY - drag.current.startY) * g.range) / g.travel;
    };
    const onUp = () => {
      drag.current = null;
      scheduleHide();
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.clearTimeout(timer.current);
    };
  }, [sync, scheduleHide]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!target.current) return;
    e.preventDefault();
    drag.current = { startY: e.clientY, startTop: target.current.scrollTop };
  };
  const onPointerEnter = () => {
    hovered.current = true;
    window.clearTimeout(timer.current);
  };
  const onPointerLeave = () => {
    hovered.current = false;
    scheduleHide();
  };

  return { thumb, onPointerDown, onPointerEnter, onPointerLeave };
};
