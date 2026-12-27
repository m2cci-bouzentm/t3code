import type { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { create } from "zustand";

export interface ThreadColorThread {
  readonly environmentId: EnvironmentId;
  readonly id: ThreadId;
  readonly projectId: ProjectId;
}

export interface ThreadColorTarget {
  readonly thread: ThreadColorThread;
  readonly position: { readonly x: number; readonly y: number };
}

/** The thread whose color picker is open, set by any thread menu. */
export const useThreadColorPickerStore = create<{
  readonly target: ThreadColorTarget | null;
  readonly open: (target: ThreadColorTarget) => void;
  readonly close: () => void;
}>((set) => ({
  target: null,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
}));
