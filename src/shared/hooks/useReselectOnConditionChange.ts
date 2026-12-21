import { useEffect, useEffectEvent, useRef } from "react";

type ReselectOptions<TRow> = {
  /** 조회 조건을 한 줄로 이은 값 — 이 값이 바뀔 때만 본다 */
  conditionKey: string;
  /** 목록을 받아 오는 중 — 다 받은 목록으로 본다 */
  isFetching: boolean;
  rows: readonly TRow[];
  /** 지금 고른 행이 있는가 */
  hasSelection: boolean;
  /** 그 행이 지금 고른 행인가 */
  isSelected: (row: TRow) => boolean;
  /** 작성 · 수정 중인가 — 그때는 고른 행을 바꾸지 않는다 (쓰던 내용이 사라진다) */
  isBlocked?: () => boolean;
  onSelect: (row: TRow) => void;
  /** 목록이 비었다 — 앞에서 고른 행의 상세가 남지 않게 비운다 */
  onClear: () => void;
};

/**
 * 조회 조건(검색어 · 기간 · 구분)을 바꿨는데 고른 행이 새 목록에 없으면 첫 행을 고른다.
 * 목록이 비면 선택을 비운다. 고른 행이 없을 때(빈 목록에서 다시 조회 등)도 첫 행을 고른다.
 *
 * `useAutoSelectFirstRow` 는 메뉴에 들어올 때 한 번만 고른다 — 그 뒤 검색으로 고른 행이
 * 목록에서 빠져도 오른쪽 상세에는 그 행이 그대로 남았다 (구매발주등록 #674 와 같은 문제).
 *
 * 조건이 바뀔 때만 본다 — 저장 뒤 재조회로 고른 행이 조건 밖이 되어도 그대로 둔다.
 */
export function useReselectOnConditionChange<TRow>({
  conditionKey,
  isFetching,
  rows,
  hasSelection,
  isSelected,
  isBlocked,
  onSelect,
  onClear,
}: ReselectOptions<TRow>) {
  const checkedKeyRef = useRef(conditionKey);

  const reselect = useEffectEvent(() => {
    if (isBlocked?.()) return;
    if (hasSelection && rows.some(isSelected)) return;
    const first = rows[0];
    if (first !== undefined) onSelect(first);
    else if (hasSelection) onClear();
  });

  useEffect(() => {
    if (checkedKeyRef.current === conditionKey || isFetching) return;
    checkedKeyRef.current = conditionKey;
    reselect();
  }, [conditionKey, isFetching]);
}
