import { useEffect, useRef } from "react";

type UnsavedEntry = {
  dirty: boolean;
  message?: string;
};

export type UnsavedSnapshot = {
  hasDirty: boolean;
  message: string;
};

const DEFAULT_MESSAGE =
  "저장되지 않은 변경사항이 있습니다. 페이지를 이동하시겠습니까?";

const entries = new Map<string, UnsavedEntry>();
const listeners = new Set<() => void>();

function createEntryId(): string {
  const secureCrypto = globalThis.crypto;
  if (secureCrypto && typeof secureCrypto.randomUUID === "function") {
    return secureCrypto.randomUUID();
  }
  return `unsaved-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeUnsavedChanges(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * useSyncExternalStore requires getSnapshot to return the SAME object reference
 * when the store value is unchanged. New `{}` each call → infinite re-renders.
 */
let cachedSnapshot: UnsavedSnapshot | null = null;

export function getUnsavedChangesSnapshot(): UnsavedSnapshot {
  let hasDirty = false;
  let message = DEFAULT_MESSAGE;
  for (const entry of entries.values()) {
    if (entry.dirty) {
      hasDirty = true;
      message = entry.message || DEFAULT_MESSAGE;
      break;
    }
  }
  if (
    cachedSnapshot &&
    cachedSnapshot.hasDirty === hasDirty &&
    cachedSnapshot.message === message
  ) {
    return cachedSnapshot;
  }
  cachedSnapshot = { hasDirty, message };
  return cachedSnapshot;
}

/**
 * Page/component-level registration for unsaved-change state.
 * Reuse this hook in any table/form that should participate in global guard.
 */
export function useUnsavedChangesRegistration(isDirty: boolean, message?: string) {
  const idRef = useRef<string>(createEntryId());

  useEffect(() => {
    const id = idRef.current;
    entries.set(id, { dirty: isDirty, message });
    emit();
    return () => {
      entries.delete(id);
      emit();
    };
  }, [isDirty, message]);
}
