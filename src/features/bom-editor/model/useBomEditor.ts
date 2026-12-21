import { useMemo, useState, type SetStateAction } from "react";
import type { BomRow } from "./types";
import { createEmptyBomRow } from "../lib/createEmptyRow";
import { mapMaterialFields } from "../lib/mapMaterial";
import { moveRow } from "../lib/reorder";

interface MaterialLookupItem {
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
}

interface UseBomEditorParams {
  serverRows?: BomRow[];
  selectedItemCode?: string;
  materialLookup?: MaterialLookupItem[];
}

interface DraftRowsState {
  sourceRows?: BomRow[];
  rows: BomRow[];
}

const EMPTY_BOM_ROWS: BomRow[] = [];

const isBomRowValid = (row: BomRow) => {
  return Boolean(row.mtrl_itm_cd && row.use_qty > 0 && row.rout_cd);
};

const getActiveRows = (
  draftRows: DraftRowsState | null,
  serverRows?: BomRow[],
) => {
  if (draftRows && draftRows.sourceRows === serverRows) {
    return draftRows.rows;
  }

  return serverRows ?? EMPTY_BOM_ROWS;
};

export const useBomEditor = ({
  serverRows,
  selectedItemCode,
  materialLookup = [],
}: UseBomEditorParams) => {
  const [draftRows, setDraftRows] = useState<DraftRowsState | null>(null);
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);

  const rows = getActiveRows(draftRows, serverRows);

  const setRows = (update: SetStateAction<BomRow[]>) => {
    setDraftRows((current) => {
      const currentRows = getActiveRows(current, serverRows);
      const nextRows =
        typeof update === "function" ? update(currentRows) : update;

      return {
        sourceRows: serverRows,
        rows: nextRows,
      };
    });
  };

  /**
   * 제품을 골랐으면 새 행은 몇 줄이든 더할 수 있다. 예전에는 "앞의 새 행을 다 채워야"
   * 다음 행을 더할 수 있었는데, 칸에 넣은 값은 그리드(batch) 안에만 있고 여기 rows 에는
   * 저장 전까지 오지 않아 새 행이 늘 비어 보였다 — 그래서 한 줄을 더하면 `행추가` 가
   * 꺼진 채로 남았다 (하산 2026-11-18 수정사항 10쪽). 빈 칸은 저장할 때 검사한다
   */
  const canAddRow = !!selectedItemCode;

  /** 맨 아래에 새 행을 더하고 그 행의 키를 돌려준다 (더할 수 없으면 null) */
  const addRow = (): string | null => {
    if (!canAddRow) return null;

    const newRow = createEmptyBomRow(rows.length + 1);
    setRows((prev) => [...prev, { ...newRow, rn: prev.length + 1 }]);
    return newRow.rowKey;
  };

  const deleteRow = () => {
    if (selectedRowKey == null) return;

    setRows((prev) => {
      const filtered = prev.filter((row) => row.rowKey !== selectedRowKey);
      return filtered.map((row, index) => ({ ...row, rn: index + 1 }));
    });

    setSelectedRowKey(null);
  };

  const updateCell = (rowKey: string, field: keyof BomRow, value: unknown) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.rowKey !== rowKey) return row;

        const updatedRow: BomRow = {
          ...row,
          [field]: value,
          rowStatus: row.rowStatus === "created" ? "created" : "updated",
        };

        // 자재품번 tanlanganda avtomatik to'ldirish
        if (field === "mtrl_itm_cd") {
          const mapped = mapMaterialFields(value as string, materialLookup);
          updatedRow.mtrl_itm_nm = mapped.mtrl_itm_nm;
          updatedRow.itm_sz_nm = mapped.itm_sz_nm;
        }

        return updatedRow;
      }),
    );
  };

  // VER.3 D-1: 행 drag&drop 순서 변경
  const reorderRow = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    if (fromIndex < 0 || fromIndex >= rows.length) return;
    if (toIndex < 0 || toIndex >= rows.length) return;
    setRows(moveRow(rows, fromIndex, toIndex));
  };

  const hasPendingChanges = useMemo(() => {
    return rows.some((row) => row.rowStatus);
  }, [rows]);

  const invalidCreatedRows = useMemo(() => {
    return rows.filter(
      (row) => row.rowStatus === "created" && !isBomRowValid(row),
    );
  }, [rows]);

  const createPayload = useMemo(() => {
    return rows
      .filter((row) => row.rowStatus === "created" && isBomRowValid(row))
      .map((row) => ({
        itm_cd: selectedItemCode ?? "",
        mtrl_itm_cd: row.mtrl_itm_cd,
        use_qty: row.use_qty,
        rout_cd: row.rout_cd,
      }));
  }, [rows, selectedItemCode]);

  return {
    rows,
    selectedRowKey,
    setSelectedRowKey,
    addRow,
    deleteRow,
    reorderRow,
    updateCell,
    hasPendingChanges,
    canAddRow,
    invalidCreatedRows,
    createPayload,
  };
};
