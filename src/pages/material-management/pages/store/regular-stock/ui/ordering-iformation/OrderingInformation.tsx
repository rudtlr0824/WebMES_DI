import {
  DataGrid,
  Column,
  Editing,
  Selection,
  SearchPanel,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { useEffect, useMemo, useRef, useState } from "react";
import { PanelHeader, SelectPrompt, numberColumn } from "@/shared";
import { useRguDetailListQuery } from "../../api";
import { mapDetailItemToRow } from "../../model/map";
import type { OrderInfoRow } from "../../model/types";
import "./styles.scss";

type OrderingInformationProps = {
  /** 마스터에서 고른 거래처코드. 없으면 안내 문구만 */
  coNo: string | null;
  /** 문서 2026.08.21: 상세는 마스터와 같은 일자로 조회한다 */
  fmDt: string;
  toDt: string;
  /** 체크한 행 — 리본의 `입고` 가 이 행들을 정입고로 올린다 */
  selectedRowKeys: string[];
  onSelectionChange: (keys: string[], rows: OrderInfoRow[]) => void;
};

/**
 * 입고수량·단가 편집기 — 음수를 막고 입력 중에도 쉼표를 보인다.
 * 모듈 상수로 둔다: 렌더마다 새 객체를 넘기면 그리드가 열린 편집기를 닫는다.
 */
const QUANTITY_EDITOR = { ...numberColumn("quantity").editorOptions, min: 0 };
const PRICE_EDITOR = { ...numberColumn("price").editorOptions, min: 0 };

/** 가입고와 같이 입고수량·단가·비고만 고친다 */
type RowEdit = Partial<
  Pick<OrderInfoRow, "quantityReceived" | "unitPrice" | "note">
>;

export const OrderingInformation: React.FC<OrderingInformationProps> = ({
  coNo,
  fmDt,
  toDt,
  selectedRowKeys,
  onSelectionChange,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [searchVisible, setSearchVisible] = useState(false);
  const listQuery = useRguDetailListQuery(coNo, fmDt, toDt);

  /**
   * 행 키 → 고친 값. 목록이 다시 오거나 거래처가 바뀌면 버린다 — 고친 값을
   * 어느 목록에 대한 것인지와 함께 들고 있다가, 목록이 달라지면 쓰지 않는다.
   */
  const [editState, setEditState] = useState<{
    data: unknown;
    coNo: string | null;
    edits: Record<string, RowEdit>;
  }>({ data: undefined, coNo: null, edits: {} });
  const isCurrentEdit =
    editState.data === listQuery.data && editState.coNo === coNo;
  const edits = useMemo(
    () => (isCurrentEdit ? editState.edits : {}),
    [isCurrentEdit, editState.edits],
  );
  const updateEdit = (key: string, next: RowEdit) =>
    setEditState((prev) => {
      const base =
        prev.data === listQuery.data && prev.coNo === coNo ? prev.edits : {};
      return {
        data: listQuery.data,
        coNo,
        edits: { ...base, [key]: { ...base[key], ...next } },
      };
    });
  // 그리드도 자기 편집 상태를 따로 들고 있다 — 같이 비운다
  useEffect(() => {
    gridRef.current?.instance()?.cancelEditData();
  }, [listQuery.data, coNo, gridRef]);

  // 고친 입고수량·단가로 금액도 다시 계산한다
  const rows = useMemo(
    () =>
      (listQuery.data ?? []).map(mapDetailItemToRow).map((row) => {
        const edit = edits[row.id];
        if (!edit) return row;
        const merged = { ...row, ...edit };
        return {
          ...merged,
          amount: Number(merged.quantityReceived) * Number(merged.unitPrice),
        };
      }),
    [listQuery.data, edits],
  );

  // 리본 `입고` 는 체크한 행을 보낸다 — 체크한 뒤에 값을 고쳐도 고친 값이
  // 가도록 행이 바뀔 때마다 체크한 행을 다시 알려 준다
  const onSelectionChangeRef = useRef(onSelectionChange);
  const selectedKeysRef = useRef(selectedRowKeys);
  useEffect(() => {
    onSelectionChangeRef.current = onSelectionChange;
    selectedKeysRef.current = selectedRowKeys;
  });
  useEffect(() => {
    const keys = selectedKeysRef.current;
    if (keys.length === 0) return;
    onSelectionChangeRef.current(
      keys,
      rows.filter((row) => keys.includes(row.id)),
    );
  }, [rows]);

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

  return (
    <div className="order-information panel panel--list">
      {/* VER.3 [1601]: 입고일자·창고·입고 버튼은 리본의 입고 팝업으로 이동 */}
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      {/* 제목은 구 시안 [1601] 3358:27102 · [1600] 과 같은 `발주 정보` */}
      <PanelHeader
        title="발주 정보"
        count={rows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      {!coNo && <SelectPrompt />}
      {coNo && (
        <div className="order-information__grid">
          {/* 높이를 주지 않으면 그리드가 행 높이만큼만 자라 가로 스크롤바가
              데이터 행 위에 겹치고, 가로로 스크롤할 때 화면이 깜빡인다 */}
          <DataGrid
            height="100%"
            className={searchVisible ? "grid--search-visible" : ""}
            ref={gridRef}
            keyExpr={"id"}
            dataSource={rows}
            selectedRowKeys={selectedRowKeys}
            onSelectionChanged={(e) => {
              const keys = e.selectedRowKeys.map(String);
              onSelectionChange(
                keys,
                rows.filter((row) => keys.includes(row.id)),
              );
            }}
            onRowUpdating={(e) => {
              // 값은 edits 로만 들고 간다 — 그리드가 행 객체를 직접 고치지 않게
              e.cancel = true;
              updateEdit(String(e.key), e.newData as RowEdit);
            }}
            onCellPrepared={(e) => {
              if (e.rowType !== "data" || !e.column.dataField) return;
              const edit = edits[String(e.key)];
              e.cellElement.classList.toggle(
                "cell-state--edited",
                Boolean(edit && e.column.dataField in edit),
              );
            }}
            showBorders
            showColumnHeaders
            showColumnLines
            showRowLines
            allowColumnResizing
            onContextMenuPreparing={handleContextMenuPreparing}
          >
            <SearchPanel
              visible={searchVisible}
              width={220}
              placeholder="검색"
            />
            {/* 체크는 체크박스 칸을 눌렀을 때만 — "onClick"(기본) 이면 체크박스를 한 번 누른 뒤로는
                다른 칸을 눌러도 체크가 바뀌었다 (하산 2026-11-10). "always" 는 행 클릭으로
                고르지 않고, 입고수량 · 단가 칸 편집도 행을 체크하지 않는다 (defaults #671 도 건너뛴다) */}
            <Selection mode="multiple" showCheckBoxesMode="always" />
            <Editing mode="cell" allowUpdating startEditAction="click" />
            {/* 폭은 [1600] 품목 가입고(6227:67412)와 같은 규칙 — 체크 60 · 글자 칸 115 ·
                두 글자 머리글 80 · 네 글자 100 · 다섯 글자 110~115 (필터 아이콘에 가리지 않게) ·
                발주번호 140. 패널보다 넓어 가로 스크롤 (시안도 같다) */}
            <Column type="selection" width={60} />
            <Column
              allowEditing={false}
              caption="순번"
              dataField="turn"
              alignment="center"
              width={80}
            />
            <Column
              allowEditing={false}
              caption="발주일자"
              dataField="orderDate"
              alignment="center"
              width={115}
            />
            <Column
              allowEditing={false}
              caption="발주번호"
              dataField="orderNumber"
              alignment="center"
              // `P261008-0004-01` 은 숫자가 비례폭이라 133px ([1500]·[1600] 과 같은 140)
              width={140}
            />
            <Column
              allowEditing={false}
              caption="품번"
              dataField="productNumber"
              alignment="center"
              width={115}
            />
            <Column
              allowEditing={false}
              caption="품명"
              dataField="productName"
              alignment="center"
              width={115}
              cellRender={({ value }) => (
                <div className="custom-table-cell left">{value}</div>
              )}
            />
            <Column
              allowEditing={false}
              caption="규격"
              dataField="standard"
              alignment="center"
              width={115}
              cellRender={({ value }) => (
                <div className="custom-table-cell left">{value}</div>
              )}
            />
            <Column
              allowEditing={false}
              caption="가입고수량"
              dataField="subscriptionQuantity"
              // 다섯 글자 머리글 — 104 에서는 필터 아이콘에 닿는다
              width={110}
              {...numberColumn("quantity")}
            />
            <Column
              allowEditing={false}
              caption="잔량"
              dataField="remainingAmount"
              width={80}
              {...numberColumn("quantity")}
            />
            <Column
              caption="입고수량"
              dataField="quantityReceived"
              width={100}
              {...numberColumn("quantity")}
              editorOptions={QUANTITY_EDITOR}
            />
            <Column
              allowEditing={false}
              caption="단위"
              dataField="unit"
              alignment="center"
              width={80}
            />
            <Column
              caption="단가"
              dataField="unitPrice"
              width={115}
              {...numberColumn("price")}
              editorOptions={PRICE_EDITOR}
            />
            <Column
              allowEditing={false}
              caption="금액"
              dataField="amount"
              width={115}
              {...numberColumn("amount")}
            />
            <Column
              allowEditing={false}
              caption="가입고번호"
              dataField="subscriptionNumber"
              alignment="center"
              width={115}
            />
            <Column
              caption="정입고비고"
              dataField="note"
              alignment="center"
              // 다섯 글자 머리글 — 100 에서는 잘린다 (가입고번호와 같은 115)
              minWidth={115}
              cellRender={({ value }) => (
                <div className="custom-table-cell left">{value}</div>
              )}
            />
          </DataGrid>
        </div>
      )}
    </div>
  );
};
