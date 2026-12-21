import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSyncExternalStore } from "react";
import { type BlockerFunction, useBlocker } from "react-router";
import { ConfirmPopup } from "@/shared/ui";
import {
  getUnsavedChangesSnapshot,
  subscribeUnsavedChanges,
} from "@/shared/hooks/useUnsavedChangesRegistration";

/**
 * Global navigation/reload guard.
 * Mount once at app-layout level.
 */
export function UnsavedChangesGuard() {
  const snapshot = useSyncExternalStore(
    subscribeUnsavedChanges,
    getUnsavedChangesSnapshot,
    getUnsavedChangesSnapshot,
  );
  const allowNextNavigationRef = useRef(false);

  const shouldBlock = useCallback<BlockerFunction>(() => {
    if (allowNextNavigationRef.current) {
      allowNextNavigationRef.current = false;
      return false;
    }
    return snapshot.hasDirty;
  }, [snapshot.hasDirty]);

  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (!snapshot.hasDirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [snapshot.hasDirty]);

  const isOpen = useMemo(() => blocker.state === "blocked", [blocker.state]);

  return (
    <ConfirmPopup
      isOpen={isOpen}
      text={snapshot.message}
      btnCount="double"
      cancelText="취소"
      okText="이동"
      onCancel={() => blocker.reset?.()}
      onConfirm={() => {
        allowNextNavigationRef.current = true;
        blocker.proceed?.();
      }}
    />
  );
}
