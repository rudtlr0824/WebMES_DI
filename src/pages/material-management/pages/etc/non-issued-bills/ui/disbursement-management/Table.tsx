import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DataGrid,
  Column,
  Editing,
  SearchPanel,
  Selection,
} from "devextreme-react/data-grid";
import type {
  CellPreparedEvent,
  EditingStartEvent,
  RowPreparedEvent,
  SavingEvent,
  SelectionChangedEvent,
} from "devextreme/ui/data_grid";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, SelectPrompt, numberColumn } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useIssueDetailQuery } from "../../api";
import { useItemNames } from "../../model/item-names";
import { useItemStock } from "../../model/item-stock";
import { toIssueItemRow } from "../../model/map";
import type { IssueItemRow } from "../../model/types";
import "./styles.scss";

/** 출고는 1 이상의 정수만 받는다 (명세 API ③) — 소수점을 칠 수 없게 한다 */
const ISSUE_QTY_EDITOR = { format: "#,##0", min: 0 };

const renderLeftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

/** 잔량이 없는 품목은 흐리게 — 체크도 수량 입력도 막힌다 */
const markLockedRow = (e: RowPreparedEvent<IssueItemRow, number>) => {
  if (e.rowType !== "data") return;
  e.rowElement.classList.toggle("issue-items__row--locked", e.data.locked);
};

/** 출고수량 칸만, 잠기지 않은 행에서만 고친다 */
const blockLockedEditing = (e: EditingStartEvent<IssueItemRow, number>) => {
  if (e.data?.locked || e.column?.dataField !== "issueQty") e.cancel = true;
};

type DisbursementManagementTableProps = {
  /** 왼쪽에서 고른 청구번호. 없으면 안내 문구만 */
  rqstItmNo: string | null;
  /**
   * 체크한 품목(이번 출고수량 포함) — 리본의 `출고` 가 이 행들을 보낸다.
   * 바뀌지 않는 함수로 넘긴다
   */
  onCheckedChange: (rows: IssueItemRow[]) => void;
};

/**
 * [1616] 오른쪽 — 출고 대상 품목 목록 (`GET /comm/item/out/detail`).
 * 누적출고수량(outQty)은 이미 나간 수량이고, 이번에 내보낼 수량은 `출고수량`
 * 칸(issueQty)에 따로 넣는다 (명세 3-3). 다른 청구서를 고르면 Page 가 key 로
 * 새로 그려 체크와 입력이 지워진다.
 */
export const DisbursementManagementTable = ({
  rqstItmNo,
  onCheckedChange,
}: DisbursementManagementTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [searchVisible, setSearchVisible] = useState(false);
  const detailQuery = useIssueDetailQuery(rqstItmNo);
  const itemNames = useItemNames();
  const itemStock = useItemStock(Boolean(rqstItmNo));

  /** 청구상세 순번 → 고친 출고수량 */
  const [edits, setEdits] = useState<Record<number, number | null>>({});
  const [checkedKeys, setCheckedKeys] = useState<number[]>([]);

  // 출고가 끝나 목록이 다시 오면 체크와 입력을 비운다 (명세 6 — 성공 시 초기화)
  const [editsFor, setEditsFor] = useState(detailQuery.data);
  if (editsFor !== detailQuery.data) {
    setEditsFor(detailQuery.data);
    setEdits({});
    setCheckedKeys([]);
  }
  // 그리드도 자기 편집·선택 상태를 따로 들고 있어 같이 비운다
  useEffect(() => {
    const grid = gridRef.current?.instance();
    grid?.cancelEditData();
    grid?.clearSelection();
  }, [detailQuery.data, gridRef]);

  // 행은 응답이 바뀔 때만 새로 만든다 — 고칠 때마다 새로 만들면 그리드가
  // 다시 그려져 열린 편집기가 닫힌다 ([1600] 가입고와 같은 처리)
  // 잔량이 없는(청구수량만큼 다 출고한) 품목은 출고 대상이 아니라 보이지 않는다 —
  // 출고 뒤에도 목록에 남아 있었다 (검수3 PPT 11쪽 · #103)
  const rows = useMemo(
    () =>
      (detailQuery.data ?? [])
        .map((item) => toIssueItemRow(item, itemNames, itemStock))
        .filter((row) => row.remainQty === null || row.remainQty > 0),
    [detailQuery.data, itemNames, itemStock],
  );

  useEffect(() => {
    onCheckedChange(
      rows
        .filter((row) => checkedKeys.includes(row.id) && !row.locked)
        .map((row) =>
          row.id in edits ? { ...row, issueQty: edits[row.id] } : row,
        ),
    );
  }, [rows, edits, checkedKeys, onCheckedChange]);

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

  // 5xx 는 apiClient 가 이미 알린다
  useEffect(() => {
    const error = detailQuery.error;
    if (!error) return;
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status && status >= 500) return;
    toast.error(
      extractApiErrorMessage(error, "출고 대상 품목을 불러오지 못했습니다."),
    );
  }, [detailQuery.error]);

  /** 잔량이 없는 품목은 체크되지 않게 한다 — 전체 선택으로 들어와도 뺀다 */
  const handleSelectionChanged = useCallback(
    (e: SelectionChangedEvent<IssueItemRow, number>) => {
      const locked = e.selectedRowsData
        .filter((row) => row.locked)
        .map((row) => row.id);
      if (locked.length > 0) {
        void e.component.deselectRows(locked);
        return;
      }
      setCheckedKeys(e.selectedRowKeys);
    },
    [],
  );

  // 고친 값은 edits 에도 적는다 — 출고 전송과 고친 칸 표시가 이것을 본다.
  // 저장 자체는 그리드가 하게 둔다 (e.cancel 로 막으면 같은 변경을 계속 다시
  // 저장하려다 편집이 처음 칸으로 돌아갔다 — [1600] 가입고에서 겪은 일)
  const handleSaving = useCallback((e: SavingEvent<IssueItemRow, number>) => {
    const updates = e.changes.filter((c) => c.type === "update");
    if (updates.length === 0) return;
    setEdits((prev) => {
      const next = { ...prev };
      updates.forEach((c) => {
        const data = c.data as Partial<IssueItemRow>;
        if ("issueQty" in data) next[c.key as number] = data.issueQty ?? null;
      });
      return next;
    });
  }, []);

  const handleCellPrepared = useCallback(
    (e: CellPreparedEvent<IssueItemRow, number>) => {
      if (e.rowType !== "data") return;
      // 잠긴 행의 체크박스는 눌리지 않게 흐리게 둔다
      if (e.column.type === "selection") {
        e.cellElement.classList.toggle(
          "issue-items__check--disabled",
          e.data.locked,
        );
        return;
      }
      if (e.column.dataField === "issueQty") {
        e.cellElement.classList.toggle(
          "cell-state--edited",
          (e.key as number) in edits,
        );
      }
    },
    [edits],
  );

  return (
    <div className="disbursement-management panel panel--list">
      {/* VER.3 [1616]: 출고일자·출고창고·출고 버튼은 리본의 출고 팝업으로 이동 */}
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        title="출고 대상 품목 목록"
        count={rows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      {!rqstItmNo && <SelectPrompt />}
      {rqstItmNo && (
        <div className="table-wrapper issue-items">
          <DataGrid
            className={searchVisible ? "grid--search-visible" : ""}
            height="100%"
            keyExpr="id"
            ref={gridRef}
            dataSource={rows}
            onSelectionChanged={handleSelectionChanged}
            onEditingStart={blockLockedEditing}
            onSaving={handleSaving}
            onRowPrepared={markLockedRow}
            onCellPrepared={handleCellPrepared}
            showBorders
            showColumnHeaders
            showColumnLines
            showRowLines
            allowColumnResizing
            onContextMenuPreparing={handleContextMenuPreparing}
          >
            <SearchPanel visible={searchVisible} width={220} placeholder="검색" />
            {/* 체크는 체크박스로만 — `onClick`(기본값)이면 다른 칸을 눌러도 그 행만 남기고
                체크가 풀렸다 (검수3 #50). 다른 화면들과 같은 `always` */}
            <Selection mode="multiple" showCheckBoxesMode="always" />
            <Editing mode="cell" allowUpdating startEditAction="click" />
            {/* 시안 7470:80631 — 체크 40 · 순번 50, 품명 · 규격 · 청구사유 · 비고는 남는 폭을
                나눈다. 출고상태는 명세 3-3 에만 있어 맨 뒤에 붙인다. 폭은 1920 에서 목록 폭
                1130 안에 들어가도록 글자를 재서 정했다 (`PRD-PRS-002` · `누적출고수량` 63,
                두 글자 머리글은 필터 아이콘과 함께 80 이어야 잘리지 않는다).
                수량 · 상태 칸은 머리글 필터를 끈다 — 아이콘 자리(양쪽 16) 때문에 잘린다
                ([1615] 와 같은 처리) */}
            <Column type="selection" width={40} />
            <Column
              caption="순번"
              dataField="turn"
              alignment="center"
              width={50}
              allowEditing={false}
            />
            <Column
              caption="분류"
              dataField="category"
              alignment="center"
              width={80}
              allowEditing={false}
            />
            <Column
              caption="품번"
              dataField="itemCode"
              alignment="center"
              width={110}
              allowEditing={false}
            />
            <Column
              caption="품명"
              dataField="itemName"
              alignment="center"
              minWidth={96}
              allowEditing={false}
              cellRender={renderLeftCell}
            />
            <Column
              caption="규격"
              dataField="spec"
              alignment="center"
              minWidth={112}
              allowEditing={false}
              cellRender={renderLeftCell}
            />
            <Column
              caption="청구수량"
              dataField="requestQty"
              width={70}
              allowEditing={false}
              allowHeaderFiltering={false}
              {...numberColumn("quantity")}
            />
            <Column
              caption="누적출고수량"
              dataField="issuedQty"
              width={84}
              allowEditing={false}
              allowHeaderFiltering={false}
              {...numberColumn("quantity")}
            />
            <Column
              caption="잔량"
              dataField="remainQty"
              width={70}
              allowEditing={false}
              allowHeaderFiltering={false}
              {...numberColumn("quantity")}
            />
            {/* 검수3: 출고수량을 넣기 전에 재고를 볼 수 있게 한다 (시안에는 없는 칸) */}
            <Column
              caption="현재고"
              dataField="stockQty"
              width={70}
              allowEditing={false}
              allowHeaderFiltering={false}
              {...numberColumn("quantity")}
            />
            <Column
              caption="출고수량"
              dataField="issueQty"
              width={70}
              allowHeaderFiltering={false}
              {...numberColumn("quantity")}
              editorOptions={ISSUE_QTY_EDITOR}
            />
            <Column
              caption="단위"
              dataField="unit"
              alignment="center"
              width={80}
              allowEditing={false}
            />
            <Column
              caption="청구사유"
              dataField="reason"
              alignment="center"
              minWidth={98}
              allowEditing={false}
              cellRender={renderLeftCell}
            />
            <Column
              caption="비고"
              dataField="remark"
              alignment="center"
              minWidth={98}
              allowEditing={false}
              cellRender={renderLeftCell}
            />
            <Column
              caption="출고상태"
              dataField="status"
              alignment="center"
              width={70}
              allowEditing={false}
              allowHeaderFiltering={false}
            />
          </DataGrid>
        </div>
      )}
    </div>
  );
};
