import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
  SearchPanel,
} from "devextreme-react/data-grid";
import type { OrderRegistryItem } from "../../model/types";
import { CodeSelectBox, PanelHeader, numberColumn, toItemOptions } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import "./styles.scss";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useDeleteSlDtlMutation,
  useInsertSlDtlMutation,
  useUpdateSlDtlMutation,
} from "../../api";
import { getItemsByGroup } from "../../api/api.service";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";

type DetailRow = OrderRegistryItem & {
  _localId: string;
  isNew?: boolean;
};

export type OrderRegistrationTableHandle = {
  flushPendingChanges: (slRlseNoOverride?: string) => Promise<void>;
  /** 리본 `행추가` — 디테일 리스트에 빈 행을 붙인다 (유진선 2026-08-08) */
  addRow: () => void;
  /** 리본 `행삭제` — 선택된 디테일 행을 지운다 */
  deleteRow: () => void;
  /** `취소` — 저장하지 않은 편집·새 행을 버리고 서버 목록으로 되돌린다 */
  discardChanges: () => void;
};

type OrderRegistrationTableProps = {
  data: OrderRegistryItem[];
  resetKey?: string | null;
  onDirtyChange?: (dirty: boolean) => void;
  /** 리본 `행삭제` 활성화 판단용 — 선택된 행이 있는지 알린다 */
  onSelectionChange?: (hasSelection: boolean) => void;
  /** 선택한 수주의 등록·수정 시각 — 새 수주(아직 없음)면 아래 줄을 그리지 않는다 */
  createdAt?: string;
  updatedAt?: string;
};

function toDetailRows(items: OrderRegistryItem[]): DetailRow[] {
  return items.map((item, i) => ({
    ...item,
    _localId: String(item.slRlseSeq || i + 1),
  }));
}

export const OrderRegistrationTable = forwardRef<
  OrderRegistrationTableHandle,
  OrderRegistrationTableProps
>(
  (
    { data, resetKey, onDirtyChange, onSelectionChange, createdAt, updatedAt },
    ref,
  ) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [sourceRows, setSourceRows] = useState<DetailRow[]>([]);
  const [searchVisible, setSearchVisible] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const prevResetKeyRef = useRef<string | null | undefined>(undefined);
  /** 저장 뒤 목록이 다시 오면 고를 행의 키 (서버가 매긴 순번) */
  const pendingSelectKeyRef = useRef<string | null>(null);
  const editingChangesRef = useRef<
    Array<{ key: string; data: Partial<DetailRow> }>
  >([]);
  const [editingChanges, setEditingChanges] = useState<
    Array<{ key: string; data: Partial<DetailRow> }>
  >([]);

  /*
   * 품번 콤보 (2-test "품번 콤보박스로 진행") — 예전엔 품번 칸을 누르면
   * 품목 선택 팝업이 떴다. 다른 화면과 같은 `코드 / 코드명` 콤보로 고른다.
   * 목록은 그 팝업과 같다: 원자재(M) + 제품(G), 품번이 겹치면 한 번만.
   */
  const { data: items = [], isLoading: itemsLoading } = useQuery({
    queryKey: ["cd-item-catalog"],
    queryFn: async () => {
      const [m, g] = await Promise.all([
        getItemsByGroup("M"),
        getItemsByGroup("G"),
      ]);
      const seen = new Set<string>();
      return [...m, ...g].filter((item) => {
        const k = item.itmCd ?? `${item.itmNm}-${item.itmSzNm}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    },
    staleTime: 5 * 60 * 1000,
  });
  // 품번 콤보 — 분류 · 규격 · 단위도 컬럼으로 (검수3 #70)
  const itemOptions = useMemo(() => toItemOptions(items), [items]);
  const itemByCode = useMemo(
    () => new Map(items.map((i) => [i.itmCd ?? "", i])),
    [items],
  );

  const insertMutation = useInsertSlDtlMutation();
  const updateMutation = useUpdateSlDtlMutation();
  const deleteMutation = useDeleteSlDtlMutation();

  /** 저장하지 않은 편집·새 행을 버리고 서버 목록으로 되돌린다 */
  const discardChanges = useCallback(() => {
    gridRef.current?.instance()?.cancelEditData();
    editingChangesRef.current = [];
    setEditingChanges([]);
    setSourceRows(toDetailRows(data));
    setSelectedRowKeys([]);
  }, [data, gridRef]);

  useEffect(() => {
    const isOrderChange = resetKey !== prevResetKeyRef.current;
    prevResetKeyRef.current = resetKey;

    if (isOrderChange) {
      discardChanges();
      return;
    }

    setSourceRows((prev) => {
      if (prev.some((r) => r.isNew)) return prev;
      return toDetailRows(data);
    });

    // 저장한 행은 다시 받아 온 목록에 들어온 뒤에 고른다 — 목록에 없는 키를
    // 먼저 넘기면 그리드가 선택을 비워 버린다
    const pendingKey = pendingSelectKeyRef.current;
    if (pendingKey && data.some((item) => String(item.slRlseSeq) === pendingKey)) {
      pendingSelectKeyRef.current = null;
      setSelectedRowKeys([pendingKey]);
    }
  }, [data, resetKey, discardChanges]);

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

  // 행추가/행삭제는 리본에 있고 동작은 이 리스트가 안다 — 핸들러를 ref 로
  // 올려 두고 부모가 리본에 연결한다 (유진선 2026-08-08)
  const addRowRef = useRef<() => void>(() => {});
  // 선택은 화면이 prop 으로 쥐고 있어 스크롤·칸 열기만 맡긴다
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);
  const deleteRowRef = useRef<() => void>(() => {});

  useEffect(() => {
    onSelectionChange?.(selectedRowKeys.length > 0);
  }, [selectedRowKeys, onSelectionChange]);

  useEffect(() => {
    gridRef.current?.instance()?.repaint();
  }, [editingChanges, gridRef]);

  useImperativeHandle(
    ref,
    () => ({
      flushPendingChanges: async (slRlseNoOverride?: string) => {
        const slRlseNo = slRlseNoOverride ?? resetKey;
        if (!slRlseNo) return;

        const editedRows = editingChangesRef.current
          .map((change) => {
            const original = sourceRows.find((r) => r._localId === change.key);
            if (!original || original.isNew) return null;
            const merged = { ...original, ...change.data };
            merged.amount = (merged.quantity ?? 0) * (merged.unitPrice ?? 0);
            return merged;
          })
          .filter((r): r is DetailRow => r !== null);

        const newRows = sourceRows
          .filter((r) => r.isNew)
          .map((r) => {
            const change = editingChangesRef.current.find(
              (c) => c.key === r._localId,
            );
            return change ? { ...r, ...change.data } : r;
          });

        // 새 행의 순번은 서버가 매긴다 (백엔드 A1, 2026-10-08). 예전에는 목록의
        // 최대 순번 + 1 을 보냈는데, 수량 0 인 행은 목록에서 빠져 있어 그 순번과
        // 부딪혀 500 이 났다 (S260914-0001 의 3번). 서버가 순번을 차례로 매기도록
        // 한 건씩 보낸다
        const insertedSeqs: number[] = [];
        for (const r of newRows) {
          const res = await insertMutation.mutateAsync({
            sl_rlse_no: slRlseNo,
            sl_itm_cd: r.productNumber || undefined,
            in_req_dt: r.itemExpireDate
              ? String(r.itemExpireDate).split("T")[0]
              : new Date().toISOString().split("T")[0],
            sl_itm_prc_val: Number(r.unitPrice),
            sl_itm_qty: Number(r.quantity),
            sl_itm_rmk: r.note,
          });
          const seq = res?.data?.slRlseSeq;
          if (seq) {
            insertedSeqs.push(seq);
            // 등록이 끝나자마자 목록을 다시 받아 오므로 키를 바로 걸어 둔다
            pendingSelectKeyRef.current = String(seq);
          }
        }

        await Promise.all([
          ...editedRows.map((r) =>
            updateMutation.mutateAsync({
              slRlseNo,
              slRlseSeq: r.slRlseSeq,
              body: {
                sl_itm_cd: r.productNumber,
                in_req_dt: r.itemExpireDate
                  ? String(r.itemExpireDate).split("T")[0]
                  : new Date().toISOString().split("T")[0],
                sl_itm_prc_val: Number(r.unitPrice),
                sl_itm_qty: Number(r.quantity),
                sl_itm_amt: Number(r.quantity) * Number(r.unitPrice),
                sl_itm_rmk: r.note,
              },
            }),
          ),
        ]);

        gridRef.current?.instance()?.cancelEditData();
        editingChangesRef.current = [];
        setEditingChanges([]);
        setSourceRows((prev) => prev.filter((r) => !r.isNew));

        // 마지막으로 등록한 행을 서버가 돌려준 순번으로 찾아 고른다 — 목록을
        // 다시 받아 오면 행 키가 순번(`_localId`)이 되므로 그때 잡힌다
        const lastSeq = insertedSeqs.at(-1);
        if (lastSeq) focusRow(String(lastSeq), { select: false });
      },
      addRow: () => addRowRef.current(),
      deleteRow: () => deleteRowRef.current(),
      discardChanges,
    }),
    [
      discardChanges,
      resetKey,
      sourceRows,
      insertMutation,
      updateMutation,
      deleteMutation,
      gridRef,
      focusRow,
    ],
  );

  const handleDelete = () => {
    const key = selectedRowKeys[0];
    if (!key) return;
    const row = sourceRows.find((r) => r._localId === key);
    if (!row) return;

    if (row.isNew) {
      setSourceRows((prev) => prev.filter((r) => r._localId !== key));
    } else if (resetKey) {
      deleteMutation.mutate({ slRlseNo: resetKey, slRlseSeq: row.slRlseSeq });
    }
    setSelectedRowKeys([]);
  };

  const handleAddBlankRow = () => {
    const localId = `new::${Date.now()}`;
    setSourceRows((prev) => [
      ...prev,
      {
        _localId: localId,
        isNew: true,
        turn: String(prev.length + 1).padStart(2, "0"),
        slRlseSeq: 0,
        productNumber: "",
        productName: "",
        standard: "",
        unit: "",
        quantity: 0,
        unitPrice: 0,
        amount: 0,
        // 품목납기일은 오늘 날짜로 시작한다 (2-test)
        itemExpireDate: new Date().toISOString().split("T")[0],
        note: "",
      },
    ]);
    // 맨 아래에 붙은 새 행을 골라 품번 칸을 연다 (10-07 Q4)
    setSelectedRowKeys([localId]);
    focusRow(localId, { select: false, edit: "productNumber" });
  };

  addRowRef.current = handleAddBlankRow;
  deleteRowRef.current = handleDelete;

  return (
    <div className="order-registry__datagrid">
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄.
          추가/삭제는 디테일 항목이라 리본의 행추가/행삭제로 이동
          (유진선 2026-08-08) */}
      <PanelHeader
        title="수주등록 물품 내역"
        count={sourceRows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      <div className="order-registry__table-wrapper">
        <DataGrid
          // 높이를 준다 — 없으면 행 높이만큼만 차지해 가로 스크롤바가 마지막 행 밑에 붙었다 (비어 있을 때만 패널을 채웠다)
          height="100%"
          className={`order-registry__table ${searchVisible ? "grid--search-visible" : ""}`}
          ref={gridRef}
          dataSource={sourceRows}
          showBorders
          keyExpr="_localId"
          onContentReady={onContentReady}
          showRowLines
          showColumnLines
          allowColumnResizing
          selectedRowKeys={selectedRowKeys}
          selection={{ mode: "single" }}
          onSelectionChanged={(e) =>
            setSelectedRowKeys((e.selectedRowKeys ?? []) as string[])
          }
          // batch 편집이 startEditAction="click" 이라 클릭이 셀 편집으로 먹혀
          // 그리드 선택이 잡히지 않고, 미저장 신규 행은 스토어에 없어
          // selectRows 도 통하지 않는다 — 리본 `행삭제` 대상은 클릭한 행을
          // 그대로 기억해서 정한다
          onRowClick={(e) => {
            if (e.rowType !== "data" || e.key == null) return;
            setSelectedRowKeys([String(e.key)]);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
          // 품번은 저장된 행에서도 고친다 — 수정 API 가 sl_itm_cd 를 받는다 (검수3 #55).
          // 예전에는 새 행에서만 고를 수 있었다
          onCellPrepared={(e) => {
            if (e.rowType !== "data" || !e.data || !e.column.dataField) {
              return;
            }
            const row = e.data as DetailRow;
            const field = e.column.dataField as keyof DetailRow;
            const change = editingChanges.find(
              (item) => item.key === row._localId,
            );
            const hasChangedValue =
              Object.prototype.hasOwnProperty.call(change?.data ?? {}, field) &&
              change?.data[field] !== row[field];
            const edited =
              hasChangedValue ||
              (Boolean(row.isNew) &&
                String(row[field] ?? "").trim() !== "" &&
                field !== "turn");
            e.cellElement.classList.toggle("cell-state--edited", edited);
          }}
          onOptionChanged={(e: { fullName?: string; value?: unknown }) => {
            if (e.fullName !== "editing.changes") return;
            const changes = Array.isArray(e.value) ? e.value : [];
            const nextChanges = (
              changes as Array<{ key: unknown; type: string; data: unknown }>
            )
              .filter((c) => c.type === "update")
              .map((c) => ({
                key: String(c.key),
                data: (c.data ?? {}) as Partial<DetailRow>,
              }));
            editingChangesRef.current = nextChanges;
            setEditingChanges(nextChanges);
          }}
        >
          <SearchPanel visible={searchVisible} width={220} placeholder="검색" />
          <LoadPanel enabled showIndicator showPane />
          <Editing
            mode="batch"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating
            startEditAction="click"
            editRowKey={editRowKey}
            onEditRowKeyChange={setEditRowKey}
          />
          {/* 칸 폭은 모두 비율 — 패널을 줄이고 늘릴 때 모든 칸이 함께 바뀐다. 예전에는
              순번 50 · 단위/수량/단가 100 · 금액 115 가 고정이라, 패널을 줄이면 폭이 없는
              품번 · 품명 · 규격 · 품목납기일 · 비고만 줄어 2px 까지 떨어지고 머리글이
              보이지 않았다 (검수5 2026-11-20 7번). 비율은 1512 화면 기본 패널(875px)에서
              머리글(필터 아이콘 자리 포함 — 두 글자 72 · 품목납기일 103) · 품번 · 9 자리
              금액이 잘리지 않게 잡았다.
              minWidth 는 함께 쓰지 않는다 — 처음 그릴 때 최소폭에 걸린 칸이 px 로
              굳는다 (공지사항 #701) */}
          <Column
            dataField="turn"
            caption="순번"
            alignment="center"
            width="5%"
            allowEditing={false}
          />
          <Column
            dataField="productNumber"
            caption="품번*"
            alignment="center"
            width="12.5%"
            setCellValue={(newData, value) => {
              const code = String(value ?? "");
              const item = itemByCode.get(code);
              newData.productNumber = code;
              newData.productName = item?.itmNm ?? "";
              newData.standard = item?.itmSzNm ?? "";
              newData.unit = item?.uomNm ?? "";
            }}
            editCellRender={(cell) => (
              <CodeSelectBox
                data={itemOptions}
                value={String(cell.value ?? "")}
                onChange={(v) => {
                  cell.setValue(v);
                  cell.component.closeEditCell();
                }}
                closedDisplay="code"
                autoOpen
                loading={itemsLoading}
              />
            )}
          />
          <Column
            dataField="productName"
            caption="품명"
            alignment="center"
            width="12%"
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="standard"
            caption="규격"
            alignment="center"
            width="11.5%"
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="unit"
            caption="단위"
            alignment="center"
            width="8.5%"
            allowEditing={false}
          />
          <Column
            dataField="quantity"
            caption="수량"
            width="8.5%"
            {...numberColumn("quantity")}
            setCellValue={(newData, value, currentRowData) => {
              newData.quantity = value;
              newData.amount =
                value * ((currentRowData as DetailRow).unitPrice ?? 0);
            }}
          />
          <Column
            dataField="unitPrice"
            caption="단가"
            width="8.5%"
            {...numberColumn("price")}
            setCellValue={(newData, value, currentRowData) => {
              newData.unitPrice = value;
              newData.amount =
                ((currentRowData as DetailRow).quantity ?? 0) * value;
            }}
          />
          {/* 9 자리(123,456,789)는 14px tabular-nums 로 84.5px + 좌우 여백 16 —
              1512 화면 기본 패널에서 이만큼 나온다 (10 자리는 96.7px, 2026-10-09) */}
          <Column
            dataField="amount"
            caption="금액"
            width="12%"
            allowEditing={false}
            {...numberColumn("amount")}
          />
          <Column
            dataField="itemExpireDate"
            caption="품목납기일"
            alignment="center"
            width="12%"
          />
          <Column
            dataField="note"
            caption="비고"
            alignment="center"
            width="9.5%"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
      {/* 예전에는 시안의 예시 시각(2025-09-25 …)을 그대로 적어 두어 모든 수주에
          같은 가짜 시각이 보였다 — 목록 API 의 cre_dt / upd_dt 를 쓴다 (2026-10-14) */}
      {(createdAt || updatedAt) && (
        <div className="order-registry__bottom">
          <p className="order-registry__bottom-text">
            등록 시간 : {createdAt || "-"}
          </p>
          <p className="order-registry__bottom-text">
            수정 시간 : {updatedAt || "-"}
          </p>
        </div>
      )}
    </div>
  );
});
