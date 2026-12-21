import { useCallback, useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import type { DataGridRef } from "devextreme-react/cjs/data-grid";
import type { CellPreparedEvent } from "devextreme/ui/data_grid";

/** Global stil: `shared/assets/styles/datagrid-immutable-cell.scss` */
export const IMMUTABLE_CELL_DISABLED_CLASS = "immutable-cell--disabled";

export type UseImmutableCellStyleOptions<TRowData = unknown> = {
  /** `Column` ning `dataField` qiymatlari — tanlangan qatorda bu ustunlar “disable” ko‘rinish oladi */
  immutableDataFields: readonly string[];
  /**
   * `classList` ga qo‘shiladigan klass. Default: `IMMUTABLE_CELL_DISABLED_CLASS` (loyiha bo‘yicha umumiy stil).
   */
  disabledCellClassName?: string;
  /**
   * Qator immutable ustunlar uchun mos keladimi (odatda saqlangan qator).
   * Default: `row` obyektida `isNew === true` bo‘lmasa.
   */
  isRowImmutable?: (row: TRowData) => boolean;
};

function defaultIsRowImmutable<TRowData>(row: TRowData): boolean {
  return (
    row != null &&
    typeof row === "object" &&
    !(row as { isNew?: boolean }).isNew
  );
}

/**
 * DevExtreme DataGrid: tanlangan qatorda berilgan `immutableDataFields` katakchalariga
 * `disabledCellClassName` klassini qo‘yadi; tanlov o‘zgaganda `repaintRows` (refresh emas).
 */
export function useImmutableCellStyle<TRowData = unknown, TKey = unknown>(
  gridRef: RefObject<DataGridRef | null>,
  selectedRowKeys: unknown[],
  options: UseImmutableCellStyleOptions<TRowData>,
) {
  const {
    immutableDataFields,
    disabledCellClassName = IMMUTABLE_CELL_DISABLED_CLASS,
    isRowImmutable = defaultIsRowImmutable<TRowData>,
  } = options;

  const fieldSet = useMemo(
    () => new Set(immutableDataFields),
    [immutableDataFields],
  );

  const selectionRepaintSkipRef = useRef(true);

  useEffect(() => {
    if (selectionRepaintSkipRef.current) {
      selectionRepaintSkipRef.current = false;
      return;
    }
    const inst = gridRef.current?.instance();
    if (!inst) return;
    const visible = inst.getVisibleRows();
    const rowIndexes = visible.map((_, i) => i);
    if (rowIndexes.length > 0) inst.repaintRows(rowIndexes);
  }, [selectedRowKeys, gridRef]);

  const onCellPrepared = useCallback(
    (e: CellPreparedEvent<TRowData, TKey>) => {
      if (e.rowType !== "data") return;
      const data = e.data as TRowData | undefined;
      const field = e.column?.dataField as string | undefined;
      const immutable =
        data != null &&
        isRowImmutable(data) &&
        field != null &&
        fieldSet.has(field);
      const sel =
        selectedRowKeys[0] != null ? String(selectedRowKeys[0]) : null;
      const show = immutable && sel != null && sel === String(e.key);
      e.cellElement.classList.toggle(disabledCellClassName, show);
    },
    [
      selectedRowKeys,
      disabledCellClassName,
      fieldSet,
      isRowImmutable,
    ],
  );

  return { onCellPrepared };
}
