// "Read aloud" switch, remembered on this device only. On by default; a teacher
// running a silent classroom can turn it off once on each device.
import { useSyncExternalStore } from "react";

const KEY = "fix-the-ship:read-aloud";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return globalThis.localStorage?.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

let current = read();

export function readAloudOn(): boolean {
  return current;
}

export function setReadAloud(on: boolean) {
  current = on;
  try {
    globalThis.localStorage?.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage blocked: still works for this visit */
  }
  listeners.forEach((l) => l());
}

export function useReadAloudSetting(): boolean {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
    () => true,
  );
}
