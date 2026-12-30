import { useEffect, useRef } from "react";
import type { DataGridRef } from "devextreme-react/data-grid";

/** 표마다 따로 `로딩 중...` 을 띄운다 — 조회 중인 표만 가린다 */
export const useGridLoading = (loading: boolean) => {
  const gridRef = useRef<DataGridRef>(null);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (loading) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
      // 빈 결과는 로딩 중에 그려져 `데이터가 없습니다` 가 숨은 채 남는다 — 로딩을 끈 뒤 다시 그린다
      grid.repaint();
    }
    return () => grid.endCustomLoading();
  }, [loading]);

  return gridRef;
};
