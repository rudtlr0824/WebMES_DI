import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { DataGrid, Column, Editing } from "devextreme-react/data-grid";
import type {
  ColumnCellTemplateData,
  ColumnEditCellTemplateData,
  OptionChangedEvent,
  RowClickEvent,
} from "devextreme/ui/data_grid";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useExportAsDocs } from "@/features/export-docs";
import {
  CodeSelectBox,
  PanelHeader,
  numberColumn,
  toItemOptions,
  type CodeOption,
} from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useItemsList } from "@/entities/item";
import { useProdPlnListQuery } from "../api";
import { toPlannedOrderRow, toYmd } from "../model/map";
import type { PlannedOrderRow } from "../model/types";
import { useTabStateWhen } from "@/shared/hooks/useTabState";

type RowChange = { key: string; data: Partial<PlannedOrderRow> };

/** 저장할 행 — 문제가 있으면 `invalid` 에 그 행과 칸 */
export type CollectedOrders = {
  creates: PlannedOrderRow[];
  updates: PlannedOrderRow[];
  invalid?: { key: string; field: keyof PlannedOrderRow; caption: string };
};

export type PlannedProductionHandle = {
  addRow: (defaults: { prodPlnDt: string; wrkManCd: string }) => void;
  /** 고른 행 (고치는 중인 값 포함) */
  getSelected: () => PlannedOrderRow | null;
  /** 저장 안 한 새 행을 화면에서 뺀다 */
  removeNewRow: (key: string) => void;
  collect: () => CollectedOrders;
  /** 저장이 끝난 행은 화면 편집에서 뺀다 — 다시 저장해도 두 번 등록되지 않게 */
  settle: (savedKeys: string[]) => void;
  discard: () => void;
  focusCell: (key: string, field: string) => void;
};

type PlannedProductionTableProps = {
  /** 기준일자 — 둘 다 있어야 조회한다 */
  fmDt: string;
  toDt: string;
  enabled: boolean;
  /** 조회단 `검색` — 저장된 행을 화면에서 거른다. 새 행은 늘 보인다 */
  searchText: string;
  /** 담당자 콤보 — 사용자 ID → 이름 */
  workerOptions: CodeOption[];
  workerNames: Map<string, string>;
  onDirtyChange: (dirty: boolean) => void;
  onSelectionChange: (key: string | null) => void;
};

/** 필수 칸 — 등록·수정 API 가 요구한다 (비고만 선택) */
const REQUIRED: Array<{
  field: keyof PlannedOrderRow;
  caption: string;
  isEmpty: (row: PlannedOrderRow) => boolean;
}> = [
  { field: "prodPlnDt", caption: "지시일자", isEmpty: (r) => !r.prodPlnDt },
  { field: "itmCd", caption: "품번", isEmpty: (r) => !r.itmCd.trim() },
  {
    field: "lotDivQty",
    caption: "작업수량",
    isEmpty: (r) => !(Number(r.lotDivQty) > 0),
  },
  { field: "wrkManCd", caption: "담당자", isEmpty: (r) => !r.wrkManCd },
];

/*
 * 그리드에 넘기는 칸 그리기·편집기 설정은 렌더마다 새로 만들지 않는다 — DevExtreme 가
 * 컬럼이 바뀐 줄 알고 표를 다시 그려, 방금 연 입력 칸이 포커스를 잃는다
 * ([1614] 자재청구 의뢰등록에서 겪은 일).
 */
const SELECTION = { mode: "single" } as const;
const DATE_EDITOR = {
  displayFormat: "yyyy-MM-dd",
  dateSerializationFormat: "yyyy-MM-dd",
  useMaskBehavior: true,
};
/**
 * 입력하는 즉시 그리드에 넣는다 (`input`) — 기본(`change`)은 Enter 를 치거나 칸을 나가야
 * 값이 들어가, 저장된 행을 고치는 동안에는 `저장` 이 꺼져 있었다 (검수3 #59
 * EnableImmediatePosting)
 */
const IMMEDIATE = { valueChangeEvent: "input" } as const;
/** 작업수량은 0 보다 커야 한다 */
const QUANTITY_EDITOR = {
  ...numberColumn("quantity").editorOptions,
  min: 0,
  ...IMMEDIATE,
};
const TEXT_EDITOR = IMMEDIATE;

const renderLeftCell = ({ value }: ColumnCellTemplateData<PlannedOrderRow>) => (
  <div className="custom-table-cell left">{value}</div>
);

/** 순번은 화면 순서 — API 에 순번 칸이 없다 */
const renderTurnCell = ({ rowIndex }: ColumnCellTemplateData<PlannedOrderRow>) => (
  <span>{rowIndex + 1}</span>
);

/** 조회단 `검색` — 보이는 글자 어디에든 들어 있으면 남긴다 */
function rowMatchesSearch(
  row: PlannedOrderRow,
  term: string,
  workerNames: Map<string, string>,
): boolean {
  if (!term) return true;
  return [
    row.lotDivNo,
    row.prodPlnDt,
    row.itmCd,
    row.itmNm,
    row.itmSzNm,
    row.uomNm,
    workerNames.get(row.wrkManCd) ?? row.wrkManCd,
    row.mmRmk,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

/**
 * [1400] 계획생산 작업지시 목록. 추가한 행·고친 칸은 화면에만 남기고 리본 `저장`
 * 에서 새 행은 `POST /man/prod/pln/create`, 고친 행은 `PUT /man/prod/pln/update`
 * 로 보낸다. 삭제는 Page 가 확인 뒤 바로 `DELETE` 한다.
 */
export const PlannedProductionTable = forwardRef<
  PlannedProductionHandle,
  PlannedProductionTableProps
>(function PlannedProductionTable(
  {
    fmDt,
    toDt,
    enabled,
    searchText,
    workerOptions,
    workerNames,
    onDirtyChange,
    onSelectionChange,
  },
  ref,
) {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useProdPlnListQuery({ fm_dt: fmDt, to_dt: toDt }, enabled);
  const itemsQuery = useItemsList("");

  const [newRows, setNewRows] = useState<PlannedOrderRow[]>([]);
  const [changes, setChanges] = useState<RowChange[]>([]);
  const changesRef = useRef<RowChange[]>([]);
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 선택이 풀렸다 (하산 2026-11-10).
  // 저장 전 새 행(new::)은 돌아오면 없으므로 남기지 않는다. 행이 그려지면 아래 효과가
  // 그 행을 다시 고른다
  const [selectedKey, setSelectedKey] = useTabStateWhen<string | null>(
    "selectedKey",
    null,
    (key) => !key?.startsWith("new::"),
  );
  const newCountRef = useRef(0);

  const serverRows = useMemo(
    () => (listQuery.data ?? []).map(toPlannedOrderRow),
    [listQuery.data],
  );
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return [
      ...serverRows.filter((row) => rowMatchesSearch(row, term, workerNames)),
      ...newRows,
    ];
  }, [serverRows, newRows, searchText, workerNames]);

  // 목록에 분류 · 규격 · 단위도 따로 보인다 — 같은 품명의 품목을 가를 수 있게 (검수3 #70)
  const itemOptions = useMemo(
    () => toItemOptions(itemsQuery.data),
    [itemsQuery.data],
  );
  const itemByCode = useMemo(
    () => new Map((itemsQuery.data ?? []).map((i) => [i.itmCd, i])),
    [itemsQuery.data],
  );

  // 품번을 고르면 품명·규격·단위가 함께 채워진다 (화면 표시용 — 보내지 않는다)
  const setItemCode = useCallback(
    (newData: Partial<PlannedOrderRow>, value: unknown) => {
      const code = String(value ?? "");
      const item = itemByCode.get(code);
      newData.itmCd = code;
      newData.itmNm = item?.itmNm ?? "";
      newData.itmSzNm = item?.itmSzNm ?? "";
      newData.uomNm = item?.uomNm ?? "";
    },
    [itemByCode],
  );
  const renderItemEditor = useCallback(
    (cell: ColumnEditCellTemplateData<PlannedOrderRow>) => (
      <CodeSelectBox
        data={itemOptions}
        value={String(cell.value ?? "")}
        onChange={(v) => {
          cell.setValue(v);
          cell.component.closeEditCell();
        }}
        closedDisplay="code"
        autoOpen
        loading={itemsQuery.isLoading}
      />
    ),
    [itemOptions, itemsQuery.isLoading],
  );

  // 담당자 — 화면에는 이름, 저장에는 ID ([1401] 주문생산과 같다)
  const workerDisplay = useCallback(
    (row: PlannedOrderRow) => workerNames.get(row.wrkManCd) ?? row.wrkManCd,
    [workerNames],
  );
  const renderWorkerEditor = useCallback(
    (cell: ColumnEditCellTemplateData<PlannedOrderRow>) => (
      <CodeSelectBox
        data={workerOptions}
        value={String(cell.value ?? "")}
        onChange={(v) => {
          cell.setValue(v);
          cell.component.closeEditCell();
        }}
        autoOpen
      />
    ),
    [workerOptions],
  );

  const setPending = useCallback((next: RowChange[]) => {
    changesRef.current = next;
    setChanges(next);
  }, []);

  const handleRowClick = useCallback((e: RowClickEvent<PlannedOrderRow>) => {
    if (e.rowType !== "data" || e.key == null) return;
    setSelectedKey(String(e.key));
  }, []);

  const handleOptionChanged = useCallback(
    (e: OptionChangedEvent) => {
      if (e.fullName !== "editing.changes") return;
      const list = Array.isArray(e.value) ? e.value : [];
      setPending(
        (list as Array<{ key: unknown; type: string; data: unknown }>)
          .filter((c) => c.type === "update")
          .map((c) => ({
            key: String(c.key),
            data: (c.data ?? {}) as Partial<PlannedOrderRow>,
          })),
      );
    },
    [setPending],
  );

  const isDirty = newRows.length > 0 || changes.length > 0;
  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  // 고른 행이 목록에서 빠지면(삭제·기간 변경) 선택도 지운다
  const selectedExists = selectedKey != null && rows.some((r) => r._localId === selectedKey);
  const visibleSelectedKey = selectedExists ? selectedKey : null;
  useEffect(
    () => onSelectionChange(visibleSelectedKey),
    [visibleSelectedKey, onSelectionChange],
  );

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isFetching]);

  // 5xx 는 apiClient 가 이미 알린다 — 400·422 만 여기서
  useEffect(() => {
    const error = listQuery.error;
    if (!error) return;
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status && status >= 500) return;
    toast.error(
      extractApiErrorMessage(error, "작업지시 목록을 불러오지 못했습니다."),
    );
  }, [listQuery.error]);

  const { focusRow, onContentReady } = useGridRowFocus<PlannedOrderRow>(gridRef);
  const editOnSelectRef = useRef<string | undefined>(undefined);

  // 선택은 prop 대신 행이 그려진 뒤 옮긴다 — 새 행은 selectedRowKeys 로 고르면
  // 그려지기 전이라 먹지 않는다
  useEffect(() => {
    const edit = editOnSelectRef.current;
    editOnSelectRef.current = undefined;
    if (visibleSelectedKey) focusRow(visibleSelectedKey, { select: true, edit });
    else gridRef.current?.instance()?.clearSelection();
  }, [visibleSelectedKey, focusRow, gridRef]);

  /** 편집 중인 칸 값까지 changes 에 넣고 읽는다 */
  const readChanges = (): RowChange[] => {
    const grid = gridRef.current?.instance();
    grid?.closeEditCell();
    const raw = (grid?.option("editing.changes") ?? []) as Array<{
      key: unknown;
      type: string;
      data: unknown;
    }>;
    return raw.length
      ? raw
          .filter((c) => c.type === "update")
          .map((c) => ({
            key: String(c.key),
            data: (c.data ?? {}) as Partial<PlannedOrderRow>,
          }))
      : changesRef.current;
  };

  const merge = (row: PlannedOrderRow, pending: RowChange[]): PlannedOrderRow => {
    const change = pending.find((c) => c.key === row._localId);
    if (!change) return row;
    const merged = { ...row, ...change.data };
    return { ...merged, prodPlnDt: toYmd(merged.prodPlnDt) };
  };

  /** 편집 상태에서 일부 행만 뺀다 — 그리드 편집 목록도 같이 */
  const dropChanges = (keys: string[]) => {
    const grid = gridRef.current?.instance();
    const raw = (grid?.option("editing.changes") ?? []) as Array<{ key: unknown }>;
    grid?.option(
      "editing.changes",
      raw.filter((c) => !keys.includes(String(c.key))),
    );
    setPending(changesRef.current.filter((c) => !keys.includes(c.key)));
  };

  useImperativeHandle(ref, () => ({
    addRow: ({ prodPlnDt, wrkManCd }) => {
      newCountRef.current += 1;
      const key = `new::${newCountRef.current}`;
      setNewRows((prev) => [
        ...prev,
        {
          _localId: key,
          isNew: true,
          lotDivNo: "",
          lotDivSeq: null,
          prodPlnDt,
          itmCd: "",
          itmNm: "",
          itmSzNm: "",
          lotDivQty: null,
          uomNm: "",
          wrkManCd,
          mmRmk: "",
        },
      ]);
      // 새 행은 맨 아래에 붙는다 — 고르면서 첫 필수 칸(품번)을 연다
      editOnSelectRef.current = "itmCd";
      setSelectedKey(key);
    },
    getSelected: () => {
      const row = rows.find((r) => r._localId === visibleSelectedKey);
      return row ? merge(row, readChanges()) : null;
    },
    removeNewRow: (key) => {
      dropChanges([key]);
      setNewRows((prev) => prev.filter((r) => r._localId !== key));
      setSelectedKey(null);
    },
    collect: () => {
      const pending = readChanges();
      changesRef.current = pending;
      const changedKeys = new Set(pending.map((c) => c.key));
      const creates = newRows.map((r) => merge(r, pending));
      const updates = serverRows
        .filter((r) => changedKeys.has(r._localId))
        .map((r) => merge(r, pending));
      for (const row of [...creates, ...updates]) {
        const missing = REQUIRED.find((rule) => rule.isEmpty(row));
        if (missing) {
          return {
            creates,
            updates,
            invalid: {
              key: row._localId,
              field: missing.field,
              caption: missing.caption,
            },
          };
        }
      }
      return { creates, updates };
    },
    settle: (savedKeys) => {
      dropChanges(savedKeys);
      setNewRows((prev) => prev.filter((r) => !savedKeys.includes(r._localId)));
    },
    discard: () => {
      gridRef.current?.instance()?.cancelEditData();
      setPending([]);
      setNewRows([]);
      setSelectedKey(null);
    },
    focusCell: (key, field) => focusRow(key, { select: true, edit: field }),
  }));

  return (
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader title="작업지시 목록" count={rows.length} />
      <div className="table-wrapper planned-production__grid">
        <DataGrid<PlannedOrderRow>
          ref={gridRef}
          height="100%"
          keyExpr="_localId"
          dataSource={rows}
          onContentReady={onContentReady}
          selection={SELECTION}
          onRowClick={handleRowClick}
          // 품번도 저장된 행에서 고친다 — `*` 칸은 모두 고칠 수 있어야 한다 (검수3 #60).
          // 예전에는 새 행에서만 골랐다
          onOptionChanged={handleOptionChanged}
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Editing
            mode="batch"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating
            startEditAction="click"
          />
          {/* 폭 (시안 [1400] 3820:49141): 순번 50 · 작업수량/단위/담당자 100 · 비고 300 고정,
              작업지시번호 · 품번 · 품명 · 규격은 남은 폭을 나눈다. 지시일자는 시안에 없지만
              등록·수정 API 가 날짜를 요구해 작업지시번호 옆에 둔다 ([1401] 주문생산과 같은 자리).
              `*` 는 필수 칸 */}
          <Column
            caption="순번"
            alignment="center"
            width={50}
            allowEditing={false}
            cellRender={renderTurnCell}
          />
          <Column
            dataField="lotDivNo"
            caption="작업지시번호"
            alignment="center"
            minWidth={130}
            allowEditing={false}
          />
          <Column
            dataField="prodPlnDt"
            caption="지시일자*"
            alignment="center"
            width={120}
            dataType="date"
            format="yyyy-MM-dd"
            editorOptions={DATE_EDITOR}
          />
          <Column
            dataField="itmCd"
            caption="품번*"
            alignment="center"
            minWidth={130}
            setCellValue={setItemCode}
            editCellRender={renderItemEditor}
          />
          <Column
            dataField="itmNm"
            caption="품명"
            alignment="center"
            minWidth={120}
            allowEditing={false}
            cellRender={renderLeftCell}
          />
          <Column
            dataField="itmSzNm"
            caption="규격"
            alignment="center"
            minWidth={120}
            allowEditing={false}
            cellRender={renderLeftCell}
          />
          <Column
            dataField="lotDivQty"
            caption="작업수량*"
            width={100}
            {...numberColumn("quantity")}
            editorOptions={QUANTITY_EDITOR}
          />
          <Column
            dataField="uomNm"
            caption="단위"
            alignment="center"
            width={100}
            allowEditing={false}
          />
          <Column
            dataField="wrkManCd"
            caption="담당자*"
            alignment="center"
            width={100}
            calculateDisplayValue={workerDisplay}
            editCellRender={renderWorkerEditor}
          />
          <Column
            dataField="mmRmk"
            caption="비고"
            alignment="center"
            width={300}
            cellRender={renderLeftCell}
            editorOptions={TEXT_EDITOR}
          />
        </DataGrid>
      </div>
    </div>
  );
});
