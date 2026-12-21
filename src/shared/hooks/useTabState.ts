import {
  useCallback,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useLocation } from "react-router";
import { create } from "zustand";

/**
 * 탭별 화면 상태 — 다른 탭에 갔다 와도 고른 값이 남게 한다.
 *
 * 탭을 바꾸면 라우터가 앞 화면을 통째로 내려서(unmount) `useState` 에 있던
 * 값(고른 수주번호, 체크한 행 …)이 모두 사라졌다 (2026-10-16 [1502] 지적).
 * 여기 값은 탭 경로마다 따로 보관하고, 탭을 닫으면 지운다 — 다시 열면 새로
 * 시작한다. 새로고침하면 사라진다(메모리에만 둔다).
 */

/** 탭 경로 표기를 하나로 — 사이드 메뉴의 path 는 앞 `/` 가 없는 것도 있다 */
export const toTabKey = (path: string) =>
  `/${String(path ?? "").replace(/^\/+|\/+$/g, "")}`;

type TabStateStore = {
  /** 탭 경로 → (키 → 값) */
  states: Record<string, Record<string, unknown>>;
};

const useTabStateStore = create<TabStateStore>(() => ({ states: {} }));

/** 저장된 값이 있으면 `{ value }`, 없으면 `undefined` (값 자체가 undefined 인 경우와 구분) */
export function readTabState<T>(
  tab: string,
  key: string,
): { value: T } | undefined {
  const entry = useTabStateStore.getState().states[toTabKey(tab)];
  return entry && key in entry ? { value: entry[key] as T } : undefined;
}

export function writeTabState(tab: string, key: string, value: unknown) {
  const tabKey = toTabKey(tab);
  useTabStateStore.setState((s) => ({
    states: { ...s.states, [tabKey]: { ...s.states[tabKey], [key]: value } },
  }));
}

/** 열려 있는 탭만 남기고 나머지 탭의 상태를 버린다 — 탭을 닫을 때 부른다 */
export function keepTabStates(openPaths: string[]) {
  const keep = new Set(openPaths.map(toTabKey));
  useTabStateStore.setState((s) => ({
    states: Object.fromEntries(
      Object.entries(s.states).filter(([tab]) => keep.has(tab)),
    ),
  }));
}

/**
 * `useState` 와 같이 쓰되, 값이 지금 탭에 묶여 남는다.
 * `key` 는 한 화면 안에서만 겹치지 않으면 된다.
 */
export function useTabState<T>(
  key: string,
  initial: T | (() => T),
): [T, Dispatch<SetStateAction<T>>] {
  const tab = toTabKey(useLocation().pathname);
  const [fallback] = useState(initial);
  const fallbackRef = useRef(fallback);

  const entry = useTabStateStore((s) => s.states[tab]);
  const value = entry && key in entry ? (entry[key] as T) : fallback;

  const setValue = useCallback<Dispatch<SetStateAction<T>>>(
    (next) => {
      const prev = readTabState<T>(tab, key);
      const base = prev ? prev.value : fallbackRef.current;
      const resolved =
        typeof next === "function" ? (next as (p: T) => T)(base) : next;
      writeTabState(tab, key, resolved);
    },
    [tab, key],
  );

  return [value, setValue];
}

/**
 * `useTabState` 와 같되, 탭에는 `remember` 가 참인 값만 남긴다 — 화면에 있는 동안은 모든
 * 값을 그대로 쓴다. 저장 전 새 행처럼 다시 와도 목록에 없을 값을 고르면 탭에는
 * 처음 값(`initial`)을 남겨, 돌아왔을 때 없는 행을 고른 채로 열리지 않게 한다.
 */
export function useTabStateWhen<T>(
  key: string,
  initial: T,
  remember: (value: T) => boolean,
): [T, Dispatch<SetStateAction<T>>] {
  const [stored, setStored] = useTabState<T>(key, initial);
  const [value, setValue] = useState<T>(stored);
  const valueRef = useRef(value);
  valueRef.current = value;
  const initialRef = useRef(initial);
  const rememberRef = useRef(remember);
  rememberRef.current = remember;

  const set = useCallback<Dispatch<SetStateAction<T>>>(
    (next) => {
      const resolved =
        typeof next === "function"
          ? (next as (prev: T) => T)(valueRef.current)
          : next;
      valueRef.current = resolved;
      setValue(resolved);
      setStored(rememberRef.current(resolved) ? resolved : initialRef.current);
    },
    [setStored],
  );

  return [value, set];
}
