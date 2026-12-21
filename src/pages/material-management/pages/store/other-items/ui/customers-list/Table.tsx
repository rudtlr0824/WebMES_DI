import {
  DataGrid,
  Column,
  Editing,
  Selection,
} from "devextreme-react/data-grid";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import dayjs from "dayjs";
import { toast } from "sonner";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { CodeSelectBox, PanelHeader } from "@/shared";
import { toCodeOptions } from "@/shared/utils/code-options";
import { useFilter } from "@/features/filter";
import { useAuthStore } from "@/entities/auth";
import {
  useDeleteInaudMastMutation,
  useFetchInaudDtlList,
  useInaudMastListQuery,
  useInsertInaudMastMutation,
  useUpdateInaudMastMutation,
} from "@/entities/inaud";
import { useCoCallListQuery } from "../../api";
import { mapMastItemToRow } from "../../model/map";
import type { CustomerListRow } from "../../model/types";
import "./styles.scss";

/** 검색어는 화면에서 거른다 — API 의 `coCd` 는 코드라 자유 입력과 맞지 않는다 */
function rowMatchesSearch(row: CustomerListRow, term: string): boolean {
  if (!term) return true;
  return [row.stockNumber, row.correspondent, row.author, row.receivingRemarks]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

export type CustomersListHandle = {
  /** 리본 `추가` — 마스터도 디테일과 같이 행추가 방식 (유진선 2026-08-18) */
  addRow: () => void;
  /** 리본 `삭제` — 고른 마스터 행을 지운다 */
  deleteRow: () => void;
  /** 리본 `저장` — 새 행은 insert, 고친 행은 update */
  save: () => Promise<void>;
};

type CustomersListProps = {
  onRowSelect?: (row: CustomerListRow | null) => void;
  selectedRowKey?: string | null;
  searchText?: string;
  onDirtyChange?: (dirty: boolean) => void;
};

export const CustomersList = forwardRef<
  CustomersListHandle,
  CustomersListProps
>(function CustomersList(
  { onRowSelect, selectedRowKey, searchText = "", onDirtyChange },
  ref,
) {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [sourceRows, setSourceRows] = useState<CustomerListRow[]>([]);
  const [editRowKey, setEditRowKey] = useState<string | null>(null);
  const editingChangesRef = useRef<
    Array<{ key: string; data: Partial<CustomerListRow> }>
  >([]);
  const [editingChanges, setEditingChanges] = useState<
    Array<{ key: string; data: Partial<CustomerListRow> }>
  >([]);

  const filterValues = useFilter((s) => s.values);
  // `입고 일자` 범위만 서버로 보낸다. ioCd="I" — 이 화면은 품목 기타입고
  const params = useMemo(
    () => ({
      fmDt: String(filterValues.start ?? ""),
      toDt: String(filterValues.end ?? ""),
      ioCd: "I" as const,
    }),
    [filterValues.start, filterValues.end],
  );
  const listQuery = useInaudMastListQuery(params);
  const customersQuery = useCoCallListQuery();
  const insertMutation = useInsertInaudMastMutation();
  const updateMutation = useUpdateInaudMastMutation();
  const deleteMutation = useDeleteInaudMastMutation();
  const fetchDtlList = useFetchInaudDtlList();

  // 추가한 행의 작성자는 로그인한 사용자다 (2-test). 이름은 로그인 응답의
  // `user.usrN1stNm` 이다 — 서버가 저장하는 작성자명(rqstEmpeNm)과 같은 값.
  // 예전에는 이 값이 비어 와서 GET /sys/user/{id} 로 다시 물었다 (#360);
  // 2026-10-09 백엔드가 채워 보내 그 조회를 뺐다 (B5). 이름이 없으면 ID 를 쓴다
  const authorName =
    useAuthStore((s) => s.user?.usrN1stNm?.trim() || s.user?.usrId) ?? "";
  // 작성자는 요청자 ID(rqstEmpeId)로 저장된다 — 목록의 작성자명(rqstEmpeNm)이 이 값으로
  // 조회되는데 등록 때 보내지 않아 비어 나왔다 (검수3 #87 · #90). 실적등록과 같은 로그인 ID
  const authorId = useAuthStore((s) => s.user?.usrId) ?? "";

  const customerOptions = useMemo(
    () => toCodeOptions(customersQuery.data, { code: "coNo", name: "coNm" }),
    [customersQuery.data],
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

  const searchTerm = useMemo(
    () => searchText.trim().toLowerCase(),
    [searchText],
  );

  // 서버 목록 → 화면 행. 저장 전 새 행이 있으면 덮어쓰지 않는다
  useEffect(() => {
    const rows = (listQuery.data ?? []).map(mapMastItemToRow);
    setSourceRows((prev) => (prev.some((r) => r.isNew) ? prev : rows));
  }, [listQuery.data]);

  const rows = useMemo(
    () => sourceRows.filter((r) => r.isNew || rowMatchesSearch(r, searchTerm)),
    [sourceRows, searchTerm],
  );
  // 들어오면 첫 입고 건을 골라 품목 내역을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedRowKey), onRowSelect, gridRef);

  // 등록·수정한 입고 건까지 스크롤한다 (2026-10-02 회의: 행이 많으면 저장한
  // 행을 찾을 수 없었다). 선택은 화면이 prop 으로 쥐고 있어 스크롤·강조만 한다.
  const { focusRow, onContentReady } =
    useGridRowFocus<CustomerListRow>(gridRef);
  useEffect(() => {
    if (selectedRowKey) focusRow(selectedRowKey, { select: false });
  }, [selectedRowKey, listQuery.data, focusRow]);

  /** 방금 등록한 건의 번호 — 재조회된 목록에 나타나면 그 행을 연다 */
  const pendingSelectRef = useRef<string | null>(null);
  useEffect(() => {
    const id = pendingSelectRef.current;
    if (!id) return;
    const row = sourceRows.find((r) => r.id === id);
    if (!row) return;
    pendingSelectRef.current = null;
    onRowSelect?.(row);
  }, [sourceRows, onRowSelect]);

  const isDirty = sourceRows.some((r) => r.isNew) || editingChanges.length > 0;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const mergedRow = (row: CustomerListRow): CustomerListRow => {
    const change = editingChangesRef.current.find((c) => c.key === row.id);
    return change ? { ...row, ...change.data } : row;
  };

  const handleAddRow = () => {
    const id = `new::${sourceRows.length}::${sourceRows.filter((r) => r.isNew).length}`;
    setSourceRows((prev) => [
      ...prev,
      {
        id,
        isNew: true,
        receiptDate: dayjs().format("YYYY-MM-DD"),
        stockNumber: "",
        correspondentCd: "",
        correspondent: "",
        author: authorName,
        receivingRemarks: "",
      },
    ]);
    // 새 행에는 아직 수불번호가 없어 상세를 조회할 수 없다
    onRowSelect?.(null);
    // 새 행은 맨 아래에 붙는다 (10-07 Q5) — 그 행까지 내려가 첫 입력 칸을
    // 연다 (Q4)
    focusRow(id, { select: false, edit: true });
  };

  const handleDeleteRow = async () => {
    const key = selectedRowKey;
    if (!key) return;
    const row = sourceRows.find((r) => r.id === key);
    if (!row) return;

    if (row.isNew) {
      setSourceRows((prev) => prev.filter((r) => r.id !== key));
      editingChangesRef.current = editingChangesRef.current.filter(
        (c) => c.key !== key,
      );
      setEditingChanges(editingChangesRef.current);
    } else {
      const insrlNo = row.stockNumber || row.id;
      // 디테일에 내역이 있으면 마스터를 지우지 않는다 (2-test)
      const details = await fetchDtlList(insrlNo);
      if (details.length > 0) {
        toast.warning("입고내역이 있습니다");
        return;
      }
      deleteMutation.mutate({ insrlNo });
    }
    onRowSelect?.(null);
  };

  const handleSave = async () => {
    const grid = gridRef.current?.instance();
    // 편집 중인 셀 값을 changes 에 반영시킨다. saveEditData 는 changes 를 비워
    // 수정분을 읽을 수 없게 만든다 (저장했다고 나오면서 요청이 안 나갔었음)
    grid?.closeEditCell();
    const raw = (grid?.option("editing.changes") ?? []) as Array<{
      key: unknown;
      type: string;
      data: unknown;
    }>;
    const pending = raw.length
      ? raw
          .filter((c) => c.type === "update")
          .map((c) => ({
            key: String(c.key),
            data: (c.data ?? {}) as Partial<CustomerListRow>,
          }))
      : editingChangesRef.current;
    editingChangesRef.current = pending;

    const newRows = sourceRows.filter((r) => r.isNew).map(mergedRow);
    const editedRows = pending
      .map((c) => sourceRows.find((r) => r.id === c.key))
      .filter((r): r is CustomerListRow => Boolean(r) && !r!.isNew)
      .map(mergedRow);

    if (newRows.length === 0 && editedRows.length === 0) return;

    const invalid = [...newRows, ...editedRows].find((r) => !r.receiptDate);
    if (invalid) {
      toast.warning("입고일자는 필수 항목입니다");
      return;
    }

    const results = await Promise.all([
      ...newRows.map((r) =>
        insertMutation.mutateAsync({
          inaudDt: String(r.receiptDate).slice(0, 10),
          ioCd: "I",
          coCd: r.correspondentCd || undefined,
          inaudRmk: r.receivingRemarks || undefined,
          rqstEmpeId: authorId || undefined,
        }),
      ),
      ...editedRows.map((r) =>
        updateMutation.mutateAsync({
          insrlNo: r.stockNumber || r.id,
          inaudDt: String(r.receiptDate).slice(0, 10),
          ioCd: "I",
          coCd: r.correspondentCd || undefined,
          inaudRmk: r.receivingRemarks || undefined,
        }),
      ),
    ]);

    // 새로 등록한 건은 서버가 번호를 매긴다 — 재조회 뒤 그 행을 열어 준다
    const createdNo = (
      results.slice(0, newRows.length) as Array<
        { insrlNo?: string } | undefined
      >
    )
      .map((r) => r?.insrlNo)
      .filter((no): no is string => Boolean(no))
      .pop();
    if (createdNo) pendingSelectRef.current = createdNo;

    gridRef.current?.instance()?.cancelEditData();
    editingChangesRef.current = [];
    setEditingChanges([]);
    setSourceRows((prev) => prev.filter((r) => !r.isNew));
  };

  useImperativeHandle(ref, () => ({
    addRow: handleAddRow,
    deleteRow: handleDeleteRow,
    save: handleSave,
  }));

  return (
    <div className="customers-list panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
            (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader title="입고 거래처 목록" count={rows.length} />
      <DataGrid
        className="customers-list__grid"
        height="100%"
        ref={gridRef}
        keyExpr={"id"}
        onContentReady={onContentReady}
        dataSource={rows}
        showBorders
        showColumnHeaders
        showColumnLines
        showRowLines
        allowColumnResizing
        selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
        // batch 편집이 클릭을 셀 편집으로 먹어 그리드 선택이 잡히지 않는다 —
        // 선택 대상은 클릭한 행을 그대로 기억해서 정한다 (#196).
        // onRowClick 은 고치는 칸을 누르면 오지 않아 onCellClick 으로 받는다 — 예전에는
        // 편집은 누른 행에서 열리는데 선택과 품목 내역은 앞의 행에 남았다 (2026-12-03 점검)
        onCellClick={(e) => {
          const row = e.data as CustomerListRow | undefined;
          if (e.rowType === "data" && row?.id) onRowSelect?.(row);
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
              data: (c.data ?? {}) as Partial<CustomerListRow>,
            }));
          editingChangesRef.current = next;
          setEditingChanges(next);
        }}
      >
        <Selection mode="single" />
        <Editing
          mode="batch"
          allowAdding={false}
          allowDeleting={false}
          allowUpdating
          startEditAction="click"
          editRowKey={editRowKey}
          onEditRowKeyChange={setEditRowKey}
        />
        {/* 2026.08.21 문서: 마스터단 입고일자 컬럼 제거 — 값은 새 행의
            기본값(오늘)으로 그대로 유지되어 inaudDt 로 저장된다 */}
        {/* 입고번호는 저장할 때 서버가 발번한다 */}
        <Column
          caption="입고번호"
          dataField="stockNumber"
          alignment="center"
          minWidth={115}
          allowEditing={false}
        />
        <Column
          caption="거래처*"
          dataField="correspondent"
          alignment="center"
          minWidth={125}
          setCellValue={(newData, value) => {
            const picked = customerOptions.find((o) => o.value === value);
            newData.correspondentCd = String(value ?? "");
            newData.correspondent = picked?.name ?? "";
          }}
          editCellRender={({ data, setValue }) => (
            <CodeSelectBox
              data={customerOptions}
              value={(data as CustomerListRow)?.correspondentCd ?? ""}
              onChange={(next) => setValue(next)}
              loading={customersQuery.isFetching}
              autoOpen
            />
          )}
          cellRender={({ value }) => (
            <div className="custom-table-cell left">{value}</div>
          )}
        />
        <Column
          caption="작성자"
          dataField="author"
          alignment="center"
          minWidth={85}
          allowEditing={false}
        />
        <Column
          caption="입고비고*"
          dataField="receivingRemarks"
          alignment="center"
          minWidth={120}
          cellRender={({ value }) => (
            <div className="custom-table-cell left">{value}</div>
          )}
        />
      </DataGrid>
    </div>
  );
});
