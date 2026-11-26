import { useValue } from "@legendapp/state/react";
import { useEffect, useRef } from "react";
import { runGeneration } from "@/lib/client/generation";
import { prefs$, ui$ } from "@/lib/client/store";
import type { GalleryEntry } from "@/lib/spec/gallery";
import { EXAMPLE_PROMPTS } from "@/lib/spec/standard";
import { useDockForm } from "./use-dock-form";
import { useGallery } from "./use-gallery";

const CLOSE_GRACE_MS = 220;

// Bottom-centre bullet that morphs into the composer on hover, focus or ⌘K,
// and folds back when the pointer leaves an empty, unfocused composer.
export const useDock = () => {
  const open = useValue(ui$.dockOpen);
  const mode = useValue(ui$.dockMode);
  const generation = useValue(ui$.generation);
  const activeTab = useValue(prefs$.activeTab);
  const ownerKeys = useValue(prefs$.ownerKeys);
  const { entries } = useGallery();
  const form = useDockForm();
  const prompt = form.watch("prompt") ?? "";
  const hovered = useRef(false);
  const focused = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const editable: GalleryEntry | undefined = ownerKeys[activeTab] ? entries.find((e) => e.id === activeTab) : undefined;
  const effectiveMode = editable ? mode : "new";
  const busy = !!generation && !["rejected", "error"].includes(generation.phase);

  const setOpen = (v: boolean) => ui$.dockOpen.set(v);
  const maybeClose = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      if (!hovered.current && !focused.current && !form.getValues("prompt")?.trim()) setOpen(false);
    }, CLOSE_GRACE_MS);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => textareaRef.current?.focus(), 60);
      }
      if (e.key === "Escape") {
        textareaRef.current?.blur();
        focused.current = false;
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => textareaRef.current?.focus({ preventScroll: true }), 280);
  }, [open]);

  const onSubmit = form.handleSubmit(async ({ prompt: p }) => {
    if (busy) return;
    focused.current = false;
    textareaRef.current?.blur();
    const key = editable ? prefs$.ownerKeys.peek()[editable.id] : undefined;
    form.reset({ prompt: "" });
    await runGeneration(effectiveMode === "edit" && editable && key ? { prompt: p, edit: { id: editable.id, ownerKey: key, spec: editable.spec } } : { prompt: p });
  });

  const { ref: registerRef, ...field } = form.register("prompt");

  return {
    open,
    busy,
    generation,
    mode: effectiveMode,
    canEdit: !!editable,
    editTitle: editable?.spec.title,
    setMode: (m: "new" | "edit") => ui$.dockMode.set(m),
    field: {
      ...field,
      ref: (el: HTMLTextAreaElement | null) => {
        registerRef(el);
        textareaRef.current = el;
      },
      onFocus: () => {
        focused.current = true;
        setOpen(true);
      },
      onBlur: (e: React.FocusEvent<HTMLTextAreaElement>) => {
        void field.onBlur(e);
        focused.current = false;
        maybeClose();
      },
      onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          void onSubmit();
        }
      },
    },
    length: prompt.length,
    error: form.formState.errors.prompt?.message,
    examples: EXAMPLE_PROMPTS,
    applyExample: (p: string) => {
      form.setValue("prompt", p, { shouldValidate: true });
      textareaRef.current?.focus();
    },
    onSubmit,
    onPointerEnter: () => {
      hovered.current = true;
      clearTimeout(closeTimer.current);
      if (!busy) setOpen(true);
    },
    onPointerLeave: () => {
      hovered.current = false;
      maybeClose();
    },
    close: () => {
      focused.current = false;
      form.reset({ prompt: "" });
      setOpen(false);
    },
  };
};
