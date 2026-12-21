import {
  DataGrid,
  Column,
  Editing,
  Paging,
  Scrolling,
  SearchPanel,
} from "devextreme-react/data-grid";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useExportAsDocs } from "@/features/export-docs";
import { CodeSelectBox, ConfirmPopup, PanelHeader, numberColumn } from "@/shared";
import { toItemOptions } from "@/shared/utils/code-options";
import { useComboList } from "@/entities/combo/api";
import {
  usePurOrdDtlDeleteMutation,
  usePurOrdDtlInsertMutation,
  usePurOrdDtlListQuery,
  usePurOrdDtlUpdateMutation,
} from "../../api";
import { mapDtlItemToRow } from "../../model/map";
import type { DetailsTableItem } from "../../model/types";
import "./styles.scss";
import { extractApiErrorMessage } from "@/shared/lib";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";

/**
 * 필수 칸 — 머리글의 * 와 같은 세 칸. 수량은 0 이면 빈 것으로 본다.
 * 시안 [1500] 은 단가 · 품목비고에도 * 가 있었지만 필수가 아니다 (검수3 #73, 11-02)
 */
const REQUIRED_COLUMNS: {
  field: keyof DetailRow;
  caption: string;
  isEmpty: (row: DetailRow) => boolean;
}[] = [
  { field: "productNumber", caption: "품번", isEmpty: (r) => !r.productNumber },
  {
    field: "orderQuantity",
    caption: "발주수량",
    isEmpty: (r) => !(Number(r.orderQuantity) > 0),
  },
  {
    field: "itemDeliveryDate",
    caption: "품목납기일",
    isEmpty: (r) => !String(r.itemDeliveryDate ?? "").trim(),
  },
];

/**
 * [1506] MRP발주등록의 발주 목록 — 노션 명세는 발주수량(순소요량) · 단가 · 금액(자동) ·
 * 납기예정일(오늘) · 비고를 고칠 수 있는 칸으로만 적고, 시안 머리글에 * 가 없다.
 * 비울 수 없는 칸은 서버가 받지 않는 품번(itm_cd 필수)과, 없으면 발주가 되지 않는
 * 발주수량 · 납기예정일만 둔다
 */
const MRP_REQUIRED_COLUMNS: typeof REQUIRED_COLUMNS = REQUIRED_COLUMNS.map(
  (column) =>
    column.field === "itemDeliveryDate"
      ? { ...column, caption: "납기예정일" }
      : column,
);

const missingRequired = (
  row: DetailRow,
  columns: typeof REQUIRED_COLUMNS,
) => columns.find((column) => column.isEmpty(row));

/**
 * 필수 칸 머리글 — 시안 [1500] 발주 물품 내역의 빨간 * (#FF5B5B, 14px).
 * 품번 · 발주수량 · 품목납기일에만 붙인다 (검수3 #73: 단가 · 비고는 필수 아님)
 */
const requiredHeader = (caption: string) => (
  <span className="details-table__required-header">
    {caption}
    <span className="details-table__required-mark" aria-hidden>
      *
    </span>
  </span>
);

/*
 * 칸 그리기 함수는 렌더마다 새로 만들지 않는다 (10-08 기능 테스트).
 * 칸 값을 고치면 editing.changes → 상태 갱신으로 다시 렌더되는데, 그때
 * cellRender / headerCellRender / setCellValue 가 새 함수거나 selection 이 새
 * 객체면 DevExtreme 이
 * 컬럼을 다시 짜면서 방금 누른 다음 칸의 편집기를 닫았다 — 발주수량을 고친
 * 뒤 단가를 누르면 열리지 않고 커서가 사라져 두 번 눌러야 했다.
 */
/** 객체도 렌더마다 새로 만들면 DevExtreme 이 그리드를 통째로 다시 그린다 */
const SINGLE_SELECTION = { mode: "single" } as const;

const productHeader = () => requiredHeader("품번");
const quantityHeader = () => requiredHeader("발주수량");
const dueDateHeader = () => requiredHeader("품목납기일");
const mrpDueDateHeader = () => requiredHeader("납기예정일");

const leftCell = ({ value }: { value?: unknown }) => (
  <div className="custom-table-cell left">{value as ReactNode}</div>
);

/** 수량·단가를 고치면 금액도 같이 고친다 */
const setQuantity = (
  newData: Partial<DetailRow>,
  value: unknown,
  currentRowData: unknown,
) => {
  newData.orderQuantity = value as number;
  newData.amount =
    Number(value) * ((currentRowData as DetailRow).unitPrice ?? 0);
};
const setUnitPrice = (
  newData: Partial<DetailRow>,
  value: unknown,
  currentRowData: unknown,
) => {
  newData.unitPrice = value as number;
  newData.amount =
    ((currentRowData as DetailRow).orderQuantity ?? 0) * Number(value);
};

type DetailRow = DetailsTableItem & {
  /** 그리드 키 — 저장 전 새 행은 서버 순번이 없어 별도 키가 필요하다 */
  _localId: string;
  isNew?: boolean;
};

export type PurchaseOrderDetailsTableHandle = {
  /** 리본 `저장` — 새 행은 insert, 고친 행은 update 로 흘려보낸다 */
  flushPendingChanges: (purOrdNoOverride?: string) => Promise<void>;
  /** 리본 `행추가` */
  addRow: () => void;
  /** 리본 `행삭제` */
  deleteRow: () => void;
  /**
   * 값을 채운 새 행들을 맨 아래에 붙인다 — [1506] 소요량 목록의 `추가`.
   * 붙인 행 수를 돌려준다 (이미 목록에 있는 품번은 빼고 붙인다)
   */
  addRows: (items: DetailsTableItem[]) => number;
  /**
   * 저장 전에 필수 칸을 본다 — 비었으면 그 칸을 열고 Error 를 던진다.
   * 새 발주는 마스터를 먼저 만들어야 해서, 만들기 전에 행부터 확인한다
   */
  validatePendingChanges: () => void;
};

type PurchaseOrderDetailsTableProps = {
  purOrdNo: string | null;
  purCoCd: string | null;
  /**
   * `order` — [1500] 구매발주등록의 발주 물품 내역 (기본).
   * `mrp` — [1506] MRP발주등록의 발주 목록: 제목 · 머리글 · 필수 칸 · 폭이 시안
   * 6507:67021 을 따른다
   */
  variant?: "order" | "mrp";
  /** 새 행에 붙여 보낼 연계 수주번호 (`sl_ord_no`) — [1506] */
  slOrdNo?: string | null;
  /** 행추가 때 품목납기일 기본값 — 마스터의 납기일 (2-test) */
  defaultItemDeliveryDate?: string;
  onDirtyChange?: (dirty: boolean) => void;
  /** 리본 `행삭제` 활성화 판단용 */
  onSelectionChange?: (hasSelection: boolean) => void;
};

/** 쓰기 응답의 성공 코드 — 실패도 HTTP 200 + rtn_cd/rtn_msg 로 온다 */
const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(
    String(code ?? "")
      .trim()
      .toUpperCase(),
  );

/** 날짜 칸은 편집하면 Date 로 바뀐다 — 서버에는 `YYYY-MM-DD` 로 보낸다 */
const toIsoDate = (value: unknown): string | null => {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10) || null;
};

const toDetailRows = (items: DetailsTableItem[]): DetailRow[] =>
  items.map((item, i) => ({
    ...item,
    _localId: String(item.purOrdSeq || i + 1),
  }));

export const PurchaseOrderDetailsTable = forwardRef<
  PurchaseOrderDetailsTableHandle,
  PurchaseOrderDetailsTableProps
>((
  {
    purOrdNo,
    purCoCd,
    variant = "order",
    slOrdNo,
    defaultItemDeliveryDate,
    onDirtyChange,
    onSelectionChange,
  },
  ref,
) => {
  const isMrp = variant === "mrp";
  const requiredColumns = isMrp ? MRP_REQUIRED_COLUMNS : REQUIRED_COLUMNS;
  /** [1506] 발주 목록만 시안 폭을 준다 — [1500] 은 남은 폭을 나눠 쓴다 */
  const mrpWidth = (width: number) => (isMrp ? { width } : {});
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [searchVisible, setSearchVisible] = useState(false);
  const [sourceRows, setSourceRows] = useState<DetailRow[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const prevOrderNoRef = useRef<string | null | undefined>(undefined);
  const editingChangesRef = useRef<
    Array<{ key: string; data: Partial<DetailRow> }>
  >([]);
  const [editingChanges, setEditingChanges] = useState<
    Array<{ key: string; data: Partial<DetailRow> }>
  >([]);

  const listQuery = usePurOrdDtlListQuery(
    purOrdNo && purCoCd ? { pur_ord_no: purOrdNo, pur_co_cd: purCoCd } : null,
  );
  const itemsQuery = useComboList();
  const insertMutation = usePurOrdDtlInsertMutation();
  const updateMutation = usePurOrdDtlUpdateMutation();
  const deleteMutation = usePurOrdDtlDeleteMutation();

  // 품번 콤보 — 분류 · 규격도 컬럼으로 (검수3 #70)
  const itemOptions = useMemo(
    () => toItemOptions(itemsQuery.data),
    [itemsQuery.data],
  );
  const itemsLoading = itemsQuery.isFetching;

  // 품번 칸 — 목록이 바뀔 때만 새로 만든다 (위 렌더 함수와 같은 이유)
  const setProductNumber = useCallback(
    (newData: Partial<DetailRow>, value: unknown) => {
      const picked = itemOptions.find((o) => o.value === value);
      newData.productNumber = value as string;
      newData.productName = picked?.name ?? "";
    },
    [itemOptions],
  );
  const renderProductEditor = useCallback(
    ({
      value,
      setValue,
    }: {
      value?: unknown;
      setValue: (next: unknown) => void;
    }) => (
      <CodeSelectBox
        data={itemOptions}
        value={String(value ?? "")}
        onChange={(next) => setValue(next)}
        loading={itemsLoading}
        closedDisplay="code"
        autoOpen
      />
    ),
    [itemOptions, itemsLoading],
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

  // 서버 목록 → 화면 행. 발주를 바꾸면 편집 중이던 내용은 버린다
  useEffect(() => {
    const rows = (listQuery.data ?? []).map(mapDtlItemToRow);
    const isOrderChange = purOrdNo !== prevOrderNoRef.current;
    prevOrderNoRef.current = purOrdNo;

    if (isOrderChange) {
      gridRef.current?.instance()?.cancelEditData();
      editingChangesRef.current = [];
      setEditingChanges([]);
      setSourceRows(toDetailRows(rows));
      setSelectedRowKeys([]);
      return;
    }
    // 저장 전 새 행이 남아 있으면 서버 목록으로 덮어쓰지 않는다
    setSourceRows((prev) =>
      prev.some((r) => r.isNew) ? prev : toDetailRows(rows),
    );
  }, [listQuery.data, purOrdNo, gridRef]);

  const isDirty =
    sourceRows.some((row) => row.isNew) ||
    editingChanges.some((change) => {
      const original = sourceRows.find((row) => row._localId === change.key);
      if (!original) return true;
      return Object.entries(change.data).some(
        ([field, value]) => original[field as keyof DetailRow] !== value,
      );
    });

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    onSelectionChange?.(selectedRowKeys.length > 0);
  }, [selectedRowKeys, onSelectionChange]);

  // 선택은 화면이 prop 으로 쥐고 있어 스크롤·칸 열기만 맡긴다
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);

  const handleAddBlankRow = () => {
    const localId = `new::${sourceRows.length}::${sourceRows.filter((r) => r.isNew).length}`;
    setSourceRows((prev) => [
      ...prev,
      {
        _localId: localId,
        isNew: true,
        turn: String(prev.length + 1),
        purOrdSeq: 0,
        productNumber: "",
        productName: "",
        standard: "",
        orderQuantity: 0,
        unit: "",
        unitPrice: 0,
        amount: 0,
        itemDeliveryDate: defaultItemDeliveryDate ?? "",
        itemRemarks: "",
      },
    ]);
    // 맨 아래에 붙은 새 행을 골라 품번 칸을 연다 (10-07 Q4)
    setSelectedRowKeys([localId]);
    focusRow(localId, { select: false, edit: "productNumber" });
  };

  const handleAddRows = (items: DetailsTableItem[]): number => {
    // 고치는 중인 품번까지 본다 — 같은 품번을 두 줄로 발주하지 않는다
    const listed = new Set(
      sourceRows.map((row) => {
        const change = editingChangesRef.current.find(
          (c) => c.key === row._localId,
        );
        return change?.data.productNumber ?? row.productNumber;
      }),
    );
    const fresh = items.filter(
      (item) => item.productNumber && !listed.has(item.productNumber),
    );
    if (fresh.length === 0) return 0;

    const newCount = sourceRows.filter((r) => r.isNew).length;
    const added: DetailRow[] = fresh.map((item, i) => ({
      ...item,
      _localId: `new::${sourceRows.length + i}::${newCount + i}`,
      isNew: true,
      turn: String(sourceRows.length + i + 1),
      purOrdSeq: 0,
    }));
    setSourceRows((prev) => [...prev, ...added]);
    // 붙인 첫 행을 보여 준다 — 목록이 길면 맨 아래라 보이지 않았다
    setSelectedRowKeys([added[0]._localId]);
    focusRow(added[0]._localId, { select: false });
    return added.length;
  };

  /** 새 행 · 고친 행 — 고친 값을 합치고 금액은 수량 × 단가로 다시 셈한다 */
  const collectPendingRows = () => {
    const merged = (row: DetailRow): DetailRow => {
      const change = editingChangesRef.current.find(
        (c) => c.key === row._localId,
      );
      const next = change ? { ...row, ...change.data } : row;
      return {
        ...next,
        amount: (next.orderQuantity ?? 0) * (next.unitPrice ?? 0),
      };
    };

    const newRows = sourceRows.filter((r) => r.isNew).map(merged);
    const editedRows = editingChangesRef.current
      .map((change) =>
        sourceRows.find((r) => r._localId === change.key && !r.isNew),
      )
      .filter((r): r is DetailRow => Boolean(r))
      .map(merged);

    // 머리글에 * 가 붙은 칸은 비울 수 없다 — 시안 [1500] 의 필수 칸.
    // 품번은 서버도 받지 않는다 (itm_cd 필수). 10-08 기능 테스트: 품목비고 ·
    // 수량이 비어도 저장돼 * 표시와 맞지 않았다. 고친 기존 행도 본다
    for (const row of [...newRows, ...editedRows]) {
      const missing = missingRequired(row, requiredColumns);
      if (missing) {
        focusRow(row._localId, { select: false, edit: missing.field });
        throw new Error(`[${missing.caption}]을(를) 입력해 주세요.`);
      }
    }
    return { newRows, editedRows };
  };

  /** 저장된 행을 지우기 전에 묻는다 — 서버에서 바로 지워져 되돌릴 수 없다 */
  const [pendingDelete, setPendingDelete] = useState<DetailRow | null>(null);

  const handleDeleteRow = () => {
    const key = selectedRowKeys[0];
    if (!key) return;
    const row = sourceRows.find((r) => r._localId === key);
    if (!row) return;

    if (row.isNew) {
      // 저장 전 행이라 서버에 없다 — 묻지 않고 화면에서만 뺀다
      setSourceRows((prev) => prev.filter((r) => r._localId !== key));
      setSelectedRowKeys([]);
      return;
    }
    // 10-08 기능 테스트: 확인도 결과 안내도 없이 서버에서 바로 지워졌다
    setPendingDelete(row);
  };

  const confirmDeleteRow = () => {
    const row = pendingDelete;
    if (!row || !purOrdNo) {
      setPendingDelete(null);
      return;
    }
    deleteMutation.mutate(
      { purOrdNo, purOrdSeq: row.purOrdSeq },
      {
        onSuccess: (result) => {
          if (isSuccessCode(result.rtn_cd)) {
            toast.success(result.rtn_msg || "삭제되었습니다.");
            setSelectedRowKeys([]);
            return;
          }
          toast.error(result.rtn_msg || "행 삭제에 실패했습니다.");
        },
        onError: (error) =>
          toast.error(extractApiErrorMessage(error, "행 삭제에 실패했습니다.")),
        onSettled: () => setPendingDelete(null),
      },
    );
  };

  useImperativeHandle(
    ref,
    () => ({
      flushPendingChanges: async (purOrdNoOverride?: string) => {
        const orderNo = purOrdNoOverride ?? purOrdNo;
        if (!orderNo) return;

        const { newRows, editedRows } = collectPendingRows();

        const results = await Promise.all([
          ...newRows.map((r) =>
            insertMutation.mutateAsync({
              pur_ord_no: orderNo,
              itm_cd: r.productNumber,
              pur_qty: Number(r.orderQuantity) || 0,
              co_ut_prc: Number(r.unitPrice) || 0,
              pur_amt: Number(r.amount) || 0,
              due_dt: toIsoDate(r.itemDeliveryDate),
              pur_itm_rmk: r.itemRemarks || null,
              ...(slOrdNo ? { sl_ord_no: slOrdNo } : null),
            }),
          ),
          ...editedRows.map((r) =>
            updateMutation.mutateAsync({
              purOrdNo: orderNo,
              purOrdSeq: r.purOrdSeq,
              body: {
                itm_cd: r.productNumber,
                pur_qty: Number(r.orderQuantity) || 0,
                co_ut_prc: Number(r.unitPrice) || 0,
                pur_amt: Number(r.amount) || 0,
                due_dt: toIsoDate(r.itemDeliveryDate),
                pur_itm_rmk: r.itemRemarks || null,
              },
            }),
          ),
        ]);

        // 서버는 실패도 HTTP 200 + rtn_cd/rtn_msg 로 알려 준다
        const failed = results.find((r) => !isSuccessCode(r.rtn_cd));
        if (failed) {
          throw new Error(failed.rtn_msg || "물품 내역 저장에 실패했습니다.");
        }

        gridRef.current?.instance()?.cancelEditData();
        editingChangesRef.current = [];
        setEditingChanges([]);
        setSourceRows((prev) => prev.filter((r) => !r.isNew));
      },
      addRow: handleAddBlankRow,
      deleteRow: handleDeleteRow,
      addRows: handleAddRows,
      validatePendingChanges: () => {
        collectPendingRows();
      },
    }),
    // handleAddBlankRow / handleDeleteRow 는 매 렌더 새로 만들어지지만
    // 최신 sourceRows·선택 상태를 봐야 해서 의존성에 그대로 둔다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      purOrdNo,
      slOrdNo,
      sourceRows,
      selectedRowKeys,
      insertMutation,
      updateMutation,
    ],
  );

  return (
    <div className="purchase-order-details__datagrid">
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        title={isMrp ? "발주 목록" : "발주 물품 내역"}
        count={sourceRows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      <div className="login-status__table-wrapper details-table__wrapper">
        <DataGrid
          className={`login-status__table ${searchVisible ? "grid--search-visible" : ""}`}
          height="100%"
          ref={gridRef}
          dataSource={sourceRows}
          showBorders
          keyExpr="_localId"
          onContentReady={onContentReady}
          showRowLines
          showColumnLines
          allowColumnResizing
          selectedRowKeys={selectedRowKeys}
          selection={SINGLE_SELECTION}
          onSelectionChanged={(e) =>
            setSelectedRowKeys((e.selectedRowKeys ?? []) as string[])
          }
          // batch 편집이 클릭을 셀 편집으로 먹어 그리드 선택이 잡히지 않고,
          // 저장 전 새 행은 스토어에 없어 selectRows 도 통하지 않는다 —
          // 리본 `행삭제` 대상은 클릭한 행을 그대로 기억해서 정한다 (#196)
          onRowClick={(e) => {
            if (e.rowType !== "data" || e.key == null) return;
            setSelectedRowKeys([String(e.key)]);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
          onOptionChanged={(e: { fullName?: string; value?: unknown }) => {
            if (e.fullName !== "editing.changes") return;
            const changes = Array.isArray(e.value) ? e.value : [];
            const next = (
              changes as Array<{ key: unknown; type: string; data: unknown }>
            )
              .filter((c) => c.type === "update")
              .map((c) => ({
                key: String(c.key),
                data: (c.data ?? {}) as Partial<DetailRow>,
              }));
            editingChangesRef.current = next;
            setEditingChanges(next);
          }}
        >
          {/* 페이저 없이 스크롤 — 마스터 목록과 같은 구성 */}
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          <SearchPanel visible={searchVisible} width={220} placeholder="검색" />
          <Editing
            mode="batch"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating
            startEditAction="click"
            editRowKey={editRowKey}
            onEditRowKeyChange={setEditRowKey}
          />
          {/* 폭 (시안 [1500] 2803:60618): 순번 50 · 단위 80 고정, 나머지 8 개는 남은 폭을
              똑같이 나눈다 (시안 126.3).
              [1506] 발주 목록 (6507:67021): 순번 60 · 품번 120 · 품명 120 · 나머지 132,
              비고는 남은 폭 (최소 200) — 모든 칸에 폭을 주면 DevExtreme 가 표를 폭
              합계로 줄여 패널 중간에서 끊긴다. 품번만 140 — 120 으로는
              `650-PRD-PRS-013`(119 + 여백 16)이 잘렸다 */}
          <Column
            dataField="turn"
            caption="순번"
            alignment="center"
            width={isMrp ? 60 : 50}
            allowEditing={false}
          />
          <Column
            dataField="productNumber"
            caption="품번"
            headerCellRender={productHeader}
            alignment="center"
            setCellValue={setProductNumber}
            editCellRender={renderProductEditor}
            {...mrpWidth(140)}
          />
          <Column
            dataField="productName"
            caption="품명"
            alignment="left"
            allowEditing={false}
            cellRender={leftCell}
            {...mrpWidth(120)}
          />
          <Column
            dataField="standard"
            caption="규격"
            alignment="left"
            allowEditing={false}
            cellRender={leftCell}
            {...mrpWidth(132)}
          />
          <Column
            dataField="orderQuantity"
            caption="발주수량"
            headerCellRender={quantityHeader}
            {...numberColumn("quantity")}
            setCellValue={setQuantity}
            {...mrpWidth(132)}
          />
          <Column
            dataField="unit"
            caption="단위"
            alignment="center"
            width={isMrp ? 132 : 80}
            allowEditing={false}
          />
          <Column
            dataField="unitPrice"
            caption="단가"
            {...numberColumn("price")}
            setCellValue={setUnitPrice}
            {...mrpWidth(132)}
          />
          {/* 금액은 수량×단가라 직접 고치지 않는다. 최소 폭은 10 자리
              (1,234,567,890 = 96.7px)가 잘리지 않게 — 수주등록과 같다 */}
          <Column
            dataField="amount"
            caption="금액"
            {...numberColumn("amount")}
            minWidth={115}
            allowEditing={false}
            {...mrpWidth(132)}
          />
          <Column
            dataField="itemDeliveryDate"
            caption={isMrp ? "납기예정일" : "품목납기일"}
            headerCellRender={isMrp ? mrpDueDateHeader : dueDateHeader}
            alignment="center"
            dataType="date"
            format="yyyy-MM-dd"
            {...mrpWidth(132)}
          />
          <Column
            dataField="itemRemarks"
            caption={isMrp ? "비고" : "품목비고"}
            {...(isMrp ? { minWidth: 200 } : {})}
            alignment="left"
            cellRender={leftCell}
          />
        </DataGrid>
      </div>
      {pendingDelete && (
        <ConfirmPopup
          isOpen
          btnCount="double"
          text={`순번 ${pendingDelete.turn} · 품번 ${pendingDelete.productNumber} 를 삭제하시겠습니까?`}
          okText="삭제"
          cancelText="취소"
          confirmDisabled={deleteMutation.isPending}
          cancelDisabled={deleteMutation.isPending}
          onConfirm={confirmDeleteRow}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
});
