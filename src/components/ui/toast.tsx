"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { create } from "zustand";
import { useAppStore } from "@/lib/store";

interface Toast {
  id: number;
  message: string;
  action?: { label: string; onClick: () => void };
}

interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, "id">, durationMs?: number) => void;
  dismiss: (id: number) => void;
}

let counter = 0;

export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  push: (t, durationMs = 6000) => {
    const id = ++counter;
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] });
    setTimeout(() => get().dismiss(id), durationMs);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const toast = (message: string, action?: Toast["action"]) => useToasts.getState().push({ message, action });

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  const systemStill = useReducedMotion();
  const settingStill = useAppStore((s) => s.settings.reducedMotion);
  const still = systemStill || settingStill;
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: still ? 0 : 0.15 }}
            className="pointer-events-auto flex items-center gap-2 rounded-xl border border-line-strong bg-elevated py-1.5 pr-1.5 pl-4 text-sm text-fg shadow-lg shadow-black/20"
          >
            <span>{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="h-9 shrink-0 rounded-lg px-3 font-semibold text-accent hover:bg-accent/10"
                onClick={() => {
                  t.action!.onClick();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" aria-label="Dismiss" className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:text-fg" onClick={() => dismiss(t.id)}>
              <X className="size-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
