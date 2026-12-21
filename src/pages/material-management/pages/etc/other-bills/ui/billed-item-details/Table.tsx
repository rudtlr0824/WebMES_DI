import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DataGrid,
  Column,
  Editing,
  SearchPanel,
} from "devextreme-react/data-grid";
import type {
  ColumnCellTemplateData,
  ColumnEditCellTemplateData,
  EditingStartEvent,
  OptionChangedEvent,
  RowClickEvent,
  RowPreparedEvent,
} from "devextreme/ui/data_grid";
import { useExportAsDocs } from "@/features/export-docs";
import {
  CodeSelectBox,
  PanelHeader,
  SelectPrompt,
  numberColumn,
  toItemOptions,
} from "@/shared";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useItemsList } from "@/entities/item";
import { useRequestDetailQuery, type RequestBatchBody } from "../../api";
import { toQtyText, toRequestItemRow } from "../../model/map";
import type { RequestItemRow } from "../../model/types";
import "./styles.scss";

type ItemChange = { key: string; data: Partial<RequestItemRow> };

/** 저장할 상세 변경 — 문제가 있으면 `invalid` 에 그 행과 칸 */
export type CollectedItems = Pick<
  RequestBatchBody,
  "insertItems" | "updateItems" | "deleteItems"
> & {
  /** 저장 후 남을 품목 수 */
  remaining: number;
  invalid?: { key: string; field: "rqstItmCd" | "rqstItmQty" };
};

export type BilledItemDetailsHandle = {
  addRow: () => void;
  deleteRow: () => void;
  collect: () => CollectedItems;
  /** 편집 중인 값·새 품목·삭제 예약을 버린다 */
  discard: () => void;
  /** 불출된 품목이 있으면 청구서를 지울 수 없다 (명세 8) */
  hasIssuedItems: () => boolean;
  focusCell: (key: string, field: string) => void;
};

type BilledItemDetailsProps = {
  /** 고른 청구서의 그리드 키 — 바뀌면 편집 중이던 내용을 버린다 */
  requestKey: string | null;
  /** 저장된 청구서의 번호 — 새 청구서면 null (품목은 저장할 때 함께 등록) */
  rqstItmNo: string | null;
  /** 요청부서·요청자 이름 — 상세 표에는 마스터 값이 보인다 (명세 4.2) */
  departmentName: string;
  userName: string;
  onDirtyChange?: (dirty: boolean) => void;
  /** 고른 품목을 지울 수 있는지 (불출된 품목은 못 지운다) */
  onSelectionChange?: (deletable: boolean) => void;
};

const LOCKED_HINT = "불출된 품목은 수정·삭제할 수 없습니다.";

/*
 * 그리드에 넘기는 칸 그리기·선택 설정은 렌더마다 새로 만들면 안 된다 — DevExtreme 가
 * 컬럼이 바뀐 줄 알고 표를 다시 그려, 방금 연 입력 칸이 포커스를 잃는다. 수량을
 * 넣고 바로 옆 청구사유 칸을 누르면(수량이 확정되며 다시 렌더) 친 글자가 사라졌다
 */
const SELECTION = { mode: "single" } as const;

const renderLeftCell = ({ value }: ColumnCellTemplateData<RequestItemRow>) => (
  <div className="custom-table-cell left">{value}</div>
);

// 불출된 품목은 고칠 수 없다 (명세 8) — 흐리게 보이고 칸이 열리지 않는다
const blockLockedEditing = (e: EditingStartEvent<RequestItemRow>) => {
  if (e.data && !e.data.editable) e.cancel = true;
};

const markLockedRow = (e: RowPreparedEvent<RequestItemRow>) => {
  if (e.rowType !== "data" || !e.data || e.data.editable) return;
  e.rowElement.classList.add("billed-item-details__row--locked");
  e.rowElement.title = LOCKED_HINT;
};

const renderSeqCell = ({ data }: ColumnCellTemplateData<RequestItemRow>) => (
  <span>{data?.isNew ? "" : data?.rqstItmSeq}</span>
);

/**
 * [1614] 자재청구 의뢰등록 — 청구 품목 내역 (상세). 행추가·수정·행삭제는 화면에만
 * 남기고, `저장` 이 마스터와 함께 `POST /comm/item/request/batch` 한 번으로 보낸다
 * (명세 7.2: 새 행 → insertItems, 고친 기존 행 → updateItems, 지운 기존 행 → deleteItems).
 */
export const BilledItemDetails = forwardRef<
  BilledItemDetailsHandle,
  BilledItemDetailsProps
>(function BilledItemDetails(
  {
    requestKey,
    rqstItmNo,
    departmentName,
    userName,
    onDirtyChange,
    onSelectionChange,
  },
  ref,
) {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [searchVisible, setSearchVisible] = useState(false);
  const [sourceRows, setSourceRows] = useState<RequestItemRow[]>([]);
  const [deletedSeqs, setDeletedSeqs] = useState<number[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [changes, setChanges] = useState<ItemChange[]>([]);
  const changesRef = useRef<ItemChange[]>([]);
  const newCountRef = useRef(0);

  const detailQuery = useRequestDetailQuery(rqstItmNo);
  // 명세 9.1: 단위가 있는 `/cd/item` 으로 고른다 (`/cd/itm-call` 은 단위가 없다)
  const itemsQuery = useItemsList("");

  // 품번 콤보 — 분류 · 규격 · 단위도 컬럼으로 (검수3 #70)
  const itemOptions = useMemo(() => toItemOptions(itemsQuery.data), [itemsQuery.data]);
  const itemByCode = useMemo(
    () => new Map((itemsQuery.data ?? []).map((i) => [i.itmCd, i])),
    [itemsQuery.data],
  );
  // 상세 응답에는 단위코드만 온다 — 이름은 품목 목록에서 찾는다
  const uomNameByCode = useMemo(() => {
    const map = new Map<string, string>();
    (itemsQuery.data ?? []).forEach((i) => {
      if (i.uomCd && i.uomNm) map.set(i.uomCd, i.uomNm);
    });
    return map;
  }, [itemsQuery.data]);

  // 품번을 고르면 품명·규격·단위가 함께 채워진다 (화면 표시용 — 보내지 않는다)
  const setItemCode = useCallback(
    (newData: Partial<RequestItemRow>, value: unknown) => {
      const code = String(value ?? "");
      const item = itemByCode.get(code);
      newData.rqstItmCd = code;
      newData.itmNm = item?.itmNm ?? "";
      newData.itmSzNm = item?.itmSzNm ?? "";
      newData.uomCd = item?.uomCd ?? "";
    },
    [itemByCode],
  );
  const renderItemEditor = useCallback(
    (cell: ColumnEditCellTemplateData<RequestItemRow>) => (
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
  const renderUomCell = useCallback(
    ({ value }: ColumnCellTemplateData<RequestItemRow>) => {
      const code = String(value ?? "");
      return <span>{uomNameByCode.get(code) ?? code}</span>;
    },
    [uomNameByCode],
  );
  const departmentValue = useCallback(() => departmentName, [departmentName]);
  const userValue = useCallback(() => userName, [userName]);

  const setPending = useCallback((next: ItemChange[]) => {
    changesRef.current = next;
    setChanges(next);
  }, []);

  // 그리드 이벤트도 렌더마다 새로 만들지 않는다 (위 SELECTION 설명과 같은 이유)
  const handleRowClick = useCallback((e: RowClickEvent<RequestItemRow>) => {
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
            data: (c.data ?? {}) as Partial<RequestItemRow>,
          })),
      );
    },
    [setPending],
  );

  const resetEdits = () => {
    gridRef.current?.instance()?.cancelEditData();
    setPending([]);
    setDeletedSeqs([]);
    setSelectedKey(null);
  };

  // 청구서가 바뀌거나 서버 목록이 다시 오면 처음 상태로 — 고른 청구서가 그대로면
  // 아직 저장 안 한 새 품목은 남긴다
  const prevKeyRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const serverRows = (rqstItmNo ? (detailQuery.data ?? []) : []).map(
      toRequestItemRow,
    );
    if (requestKey !== prevKeyRef.current) {
      prevKeyRef.current = requestKey;
      resetEdits();
      setSourceRows(serverRows);
      return;
    }
    setSourceRows((prev) => [...serverRows, ...prev.filter((r) => r.isNew)]);
    // resetEdits 는 렌더마다 새로 만들어져 의존성에서 뺀다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey, rqstItmNo, detailQuery.data]);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (detailQuery.isFetching) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, detailQuery.isFetching]);

  const visibleRows = useMemo(
    () =>
      sourceRows.filter((r) => r.isNew || !deletedSeqs.includes(r.rqstItmSeq)),
    [sourceRows, deletedSeqs],
  );

  const isDirty =
    sourceRows.some((r) => r.isNew) ||
    deletedSeqs.length > 0 ||
    changes.length > 0;
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const selectedRow = visibleRows.find((r) => r._localId === selectedKey);
  const deletable = Boolean(selectedRow?.editable);
  useEffect(() => {
    onSelectionChange?.(deletable);
  }, [deletable, onSelectionChange]);

  const { focusRow, onContentReady } = useGridRowFocus<RequestItemRow>(gridRef);
  const editOnSelectRef = useRef<string | undefined>(undefined);

  // 선택은 prop 대신 행이 그려진 뒤 옮긴다 — 청구서 목록과 같은 이유
  useEffect(() => {
    // 추가한 행이면 첫 필수 칸(품번)도 연다
    const edit = editOnSelectRef.current;
    editOnSelectRef.current = undefined;
    if (selectedKey) focusRow(selectedKey, { select: true, edit });
    else gridRef.current?.instance()?.clearSelection();
  }, [selectedKey, focusRow, gridRef]);

  /** 편집 중인 칸 값까지 changes 에 넣고 읽는다 */
  const readChanges = (): ItemChange[] => {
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
            data: (c.data ?? {}) as Partial<RequestItemRow>,
          }))
      : changesRef.current;
  };

  useImperativeHandle(ref, () => ({
    addRow: () => {
      if (!requestKey) return;
      newCountRef.current += 1;
      const localId = `new::${newCountRef.current}`;
      setSourceRows((prev) => [
        ...prev,
        {
          _localId: localId,
          isNew: true,
          rqstItmSeq: 0,
          rqstItmCd: "",
          itmNm: "",
          itmSzNm: "",
          uomCd: "",
          rqstItmQty: null,
          rqstItmRsn: "",
          rqstItmRmk: "",
          rqstOutQty: 0,
          editable: true,
        },
      ]);
      setSelectedKey(localId);
      // 새 행은 맨 아래에 붙는다 — 고르면서 첫 필수 칸(품번)을 연다
      editOnSelectRef.current = "rqstItmCd";
    },
    deleteRow: () => {
      const row = visibleRows.find((r) => r._localId === selectedKey);
      if (!row || !row.editable) return;
      // 화면에서만 지운다 — 기존 품목은 저장할 때 deleteItems 로 보낸다
      if (row.isNew) {
        setSourceRows((prev) =>
          prev.filter((r) => r._localId !== row._localId),
        );
      } else {
        setDeletedSeqs((prev) => [...prev, row.rqstItmSeq]);
      }
      setPending(changesRef.current.filter((c) => c.key !== row._localId));
      setSelectedKey(null);
    },
    collect: () => {
      const pending = readChanges();
      changesRef.current = pending;
      const merged = visibleRows.map((row) => {
        const change = pending.find((c) => c.key === row._localId);
        return change ? { ...row, ...change.data } : row;
      });
      const changedKeys = new Set(pending.map((c) => c.key));
      const toFields = (r: RequestItemRow) => ({
        rqstItmCd: r.rqstItmCd,
        rqstItmQty: toQtyText(r.rqstItmQty),
        rqstItmRsn: r.rqstItmRsn || null,
        rqstItmRmk: r.rqstItmRmk || null,
      });
      const inserts = merged.filter((r) => r.isNew);
      const updates = merged.filter(
        (r) => !r.isNew && r.editable && changedKeys.has(r._localId),
      );
      const invalidRow = [...inserts, ...updates].find(
        (r) => !r.rqstItmCd.trim() || !(Number(r.rqstItmQty) > 0),
      );
      return {
        insertItems: inserts.map(toFields),
        updateItems: updates.map((r) => ({
          rqstItmSeq: r.rqstItmSeq,
          ...toFields(r),
        })),
        deleteItems: deletedSeqs.map((seq) => ({ rqstItmSeq: seq })),
        remaining: merged.length,
        invalid: invalidRow
          ? {
              key: invalidRow._localId,
              field: invalidRow.rqstItmCd.trim() ? "rqstItmQty" : "rqstItmCd",
            }
          : undefined,
      };
    },
    discard: () => {
      resetEdits();
      setSourceRows((prev) => prev.filter((r) => !r.isNew));
    },
    hasIssuedItems: () => sourceRows.some((r) => r.rqstOutQty >= 1),
    focusCell: (key, field) => focusRow(key, { select: false, edit: field }),
  }));

  return (
    <div className="billed-item-details panel">
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄 */}
      <PanelHeader
        title="청구 품목 내역"
        count={visibleRows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      {!requestKey && <SelectPrompt />}
      {requestKey && (
        <div className="table-wrapper">
          <DataGrid
            // 높이를 준다 — 없으면 행 높이만큼만 차지해 가로 스크롤바가 마지막 행 밑에 붙었다 (비어 있을 때만 패널을 채웠다)
            height="100%"
            className={searchVisible ? "grid--search-visible" : ""}
            ref={gridRef}
            keyExpr="_localId"
            dataSource={visibleRows}
            onContentReady={onContentReady}
            showBorders
            showColumnHeaders
            showColumnLines
            showRowLines
            allowColumnResizing
            selection={SELECTION}
            onRowClick={handleRowClick}
            onEditingStart={blockLockedEditing}
            onRowPrepared={markLockedRow}
            onContextMenuPreparing={handleContextMenuPreparing}
            onOptionChanged={handleOptionChanged}
          >
            <SearchPanel
              visible={searchVisible}
              width={220}
              placeholder="검색"
            />
            <Editing
              mode="batch"
              allowAdding={false}
              allowDeleting={false}
              allowUpdating
              startEditAction="click"
            />
            {/* 순번은 DB 상세 순번 — 새 품목은 저장해야 매겨진다 */}
            <Column
              caption="순번"
              dataField="rqstItmSeq"
              alignment="center"
              width={80}
              allowEditing={false}
              cellRender={renderSeqCell}
            />
            <Column
              caption="품번*"
              dataField="rqstItmCd"
              alignment="center"
              minWidth={140}
              setCellValue={setItemCode}
              editCellRender={renderItemEditor}
            />
            <Column
              caption="품명"
              dataField="itmNm"
              alignment="center"
              minWidth={160}
              allowEditing={false}
              cellRender={renderLeftCell}
            />
            <Column
              caption="규격"
              dataField="itmSzNm"
              alignment="center"
              minWidth={140}
              allowEditing={false}
              cellRender={renderLeftCell}
            />
            <Column
              caption="청구수량*"
              dataField="rqstItmQty"
              width={110}
              {...numberColumn("quantity")}
            />
            <Column
              caption="단위"
              dataField="uomCd"
              alignment="center"
              width={80}
              allowEditing={false}
              cellRender={renderUomCell}
            />
            <Column
              caption="청구사유"
              dataField="rqstItmRsn"
              alignment="center"
              minWidth={160}
              cellRender={renderLeftCell}
            />
            {/* 요청부서·요청자는 청구서(마스터) 값이다 — 여기서는 고치지 않는다.
                dataField 가 없는 계산 열은 DevExtreme 이 필터를 끄므로 따로 켠다
                (검수4 #68 "디테일 요청부서, 요청자 컬럼 필터 없음") */}
            <Column
              caption="요청부서"
              alignment="center"
              width={120}
              allowEditing={false}
              allowHeaderFiltering
              calculateCellValue={departmentValue}
            />
            <Column
              caption="요청자"
              alignment="center"
              width={120}
              allowEditing={false}
              allowHeaderFiltering
              calculateCellValue={userValue}
            />
            <Column
              caption="비고"
              dataField="rqstItmRmk"
              alignment="center"
              minWidth={200}
              cellRender={renderLeftCell}
            />
          </DataGrid>
        </div>
      )}
    </div>
  );
});
