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
import { useTmpDetailListQuery } from "../../api";
import { mapDetailItemToRow } from "../../model/map";
import type { OrderInfoRow } from "../../model/types";
import "./styles.scss";

type OrderingInformationProps = {
  /** 마스터에서 고른 거래처코드. 없으면 안내 문구만 */
  coNo: string | null;
  /** 문서 2026.08.21: 상세는 마스터와 같은 일자로 조회한다 */
  fmDt: string;
  toDt: string;
  /** 체크한 행 — 리본의 `입고` 가 이 행들을 등록한다 */
  selectedRowKeys: string[];
  onSelectionChange: (keys: string[], rows: OrderInfoRow[]) => void;
};

/**
 * 입고수량·단가 편집기 — 음수를 막고 입력 중에도 쉼표를 보인다.
 * 모듈 상수로 둔다: 렌더마다 새 객체를 넘기면 그리드가 열린 편집기를 닫는다.
 */
const QUANTITY_EDITOR = { ...numberColumn("quantity").editorOptions, min: 0 };
const PRICE_EDITOR = { ...numberColumn("price").editorOptions, min: 0 };

/** 2-test "수정되어야할 값 - 입고수량, 단가, 비고" — 이 셋만 고친다 */
type RowEdit = Partial<Pick<OrderInfoRow, "quantityReceived" | "unitPrice" | "note">>;

export const OrderingInformation: React.FC<OrderingInformationProps> = ({
  coNo,
  fmDt,
  toDt,
  selectedRowKeys,
  onSelectionChange,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [searchVisible, setSearchVisible] = useState(false);
  const listQuery = useTmpDetailListQuery(coNo, fmDt, toDt);

  /** 행 키 → 고친 값. 목록이 다시 오거나 거래처가 바뀌면 버린다 */
  const [edits, setEdits] = useState<Record<string, RowEdit>>({});
  useEffect(() => {
    setEdits({});
    // 그리드도 자기 편집 상태를 따로 들고 있다 — 같이 비우지 않으면 가입고 뒤
    // 새 목록이 와도 고쳤던 단가·비고가 그대로 보였다
    gridRef.current?.instance()?.cancelEditData();
  }, [listQuery.data, coNo, gridRef]);

  // 행은 응답이 바뀔 때만 새로 만든다. 고친 값은 그리드가 이 복사본에 직접
  // 적는다 — 고칠 때마다 행을 새로 만들면 그리드가 목록을 다시 그려, 다른 칸을
  // 누르며 열린 편집기가 사라졌다 (입고수량 다음 단가가 안 고쳐짐)
  const rows = useMemo(
    () => (listQuery.data ?? []).map(mapDetailItemToRow),
    [listQuery.data],
  );

  // 리본 `입고` 는 체크한 행을 보낸다 — 체크한 뒤에 값을 고쳐도 고친 값이
  // 가도록 값을 고칠 때마다 체크한 행을 다시 알려 준다
  const onSelectionChangeRef = useRef(onSelectionChange);
  onSelectionChangeRef.current = onSelectionChange;
  const selectedKeysRef = useRef(selectedRowKeys);
  selectedKeysRef.current = selectedRowKeys;
  useEffect(() => {
    const keys = selectedKeysRef.current;
    if (keys.length === 0) return;
    // 그리드가 행에 값을 적는 시점과 상관없이 고친 값이 가도록 edits 를 덮어 보낸다
    onSelectionChangeRef.current(
      keys,
      rows
        .filter((row) => keys.includes(row.id))
        .map((row) => ({ ...row, ...edits[row.id] })),
    );
  }, [rows, edits]);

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
    <div className="order-subscription-info panel panel--list">
      {/* VER.3 [1600]: 입고일자·창고·입고 버튼은 리본의 입고 팝업으로 이동
            (Figma 6227:67970) */}
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      {/* 제목은 시안 [1600] 6227:67412 그대로 `발주 정보` (2026-10-16 결정) */}
      <PanelHeader
        title="발주 정보"
        count={rows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      {!coNo && <SelectPrompt />}
      {coNo && (
        <div className="order-subscription-info__grid">
        {/* 높이를 주지 않으면 그리드가 행 높이만큼만 자라 가로 스크롤바가
            데이터 행 위에 겹치고, 가로로 스크롤할 때 화면이 깜빡인다 */}
        <DataGrid
          height="100%"
          className={searchVisible ? "grid--search-visible" : ""}
          keyExpr={"id"}
          ref={gridRef}
          dataSource={rows}
          selectedRowKeys={selectedRowKeys}
          onSelectionChanged={(e) => {
            const keys = e.selectedRowKeys.map(String);
            onSelectionChange(
              keys,
              rows
                .filter((row) => keys.includes(row.id))
                .map((row) => ({ ...row, ...edits[row.id] })),
            );
          }}
          onSaving={(e) => {
            // 고친 값은 edits 에도 적어 둔다 — 고친 칸 표시와 입고 전송,
            // 가입고 뒤 초기화가 edits 를 기준으로 한다.
            // 저장 자체는 그리드가 하게 둔다(행은 매번 새로 만든 복사본이라 원본
            // 응답은 안 바뀐다). 예전처럼 e.cancel 로 막으면 그리드가 그 변경을
            // "저장 안 됨"으로 계속 들고 있어, 다른 칸을 누를 때마다 같은 변경을
            // 다시 저장하려다 편집이 처음 칸으로 돌아갔다 — 첫 칸만 고쳐졌다
            const updates = e.changes.filter((c) => c.type === "update");
            if (updates.length === 0) return;
            setEdits((prev) => {
              const next = { ...prev };
              updates.forEach((c) => {
                const key = String(c.key);
                next[key] = { ...next[key], ...(c.data as RowEdit) };
              });
              return next;
            });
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
          <SearchPanel visible={searchVisible} width={220} placeholder="검색" />
          {/* 체크는 체크박스 칸을 눌렀을 때만 — "onClick"(기본) 이면 체크박스를 한 번 누른 뒤로는
              다른 칸을 눌러도 체크가 바뀌었다 (하산 2026-11-10). "always" 는 행 클릭으로
              고르지 않고, 입고수량 · 단가 칸 편집도 행을 체크하지 않는다 (defaults #671 도 건너뛴다) */}
          <Selection mode="multiple" showCheckBoxesMode="always" />
          <Editing mode="cell" allowUpdating startEditAction="click" />
          {/* 폭 — 시안 6227:67412: 체크 60 · 순번 60 · 글자 칸 115.4 · 단위/발주수량/잔량 60 ·
              비고 100 (시안도 패널보다 넓어 가로 스크롤). 두 글자 머리글은 필터 아이콘
              때문에 80, 네 글자는 100 이어야 잘리지 않는다. 입고수량·단가는 시안에 없고
              2-test 요구로 더한 편집 칸이다 */}
          <Column type="selection" width={60} />
          <Column
            caption="순번"
            dataField="turn"
            allowEditing={false}
            alignment="center"
            width={80}
          />
          <Column
            caption="발주일자"
            dataField="orderDate"
            allowEditing={false}
            alignment="center"
            width={115}
          />
          <Column
            caption="발주번호"
            dataField="orderNumber"
            allowEditing={false}
            alignment="center"
            // `P261008-0004-01` 은 숫자가 비례폭이라 133px — 115 에서 잘린다 ([1501] 과 같은 140)
            width={140}
          />
          <Column
            caption="품번"
            dataField="productNumber"
            allowEditing={false}
            alignment="center"
            width={115}
          />
          <Column
            caption="품명"
            dataField="productName"
            allowEditing={false}
            alignment="center"
            width={115}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="규격"
            dataField="standard"
            allowEditing={false}
            alignment="center"
            width={115}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="단위"
            dataField="unit"
            allowEditing={false}
            alignment="center"
            width={80}
          />
          <Column
            caption="검사유/무"
            dataField="inpection"
            allowEditing={false}
            alignment="center"
            width={115}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="발주수량"
            dataField="orderQuantity"
            allowEditing={false}
            width={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="잔량"
            dataField="remainingAmount"
            allowEditing={false}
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
            caption="단가"
            dataField="unitPrice"
            width={115}
            {...numberColumn("price")}
            editorOptions={PRICE_EDITOR}
          />
          {/* 금액은 고친 입고수량 × 단가로 그때그때 계산한다 */}
          <Column
            caption="금액"
            dataField="amount"
            calculateCellValue={(row: OrderInfoRow) =>
              Number(row.quantityReceived) * Number(row.unitPrice)
            }
            allowEditing={false}
            width={115}
            {...numberColumn("amount")}
          />
          <Column
            caption="비고"
            dataField="note"
            alignment="center"
            minWidth={100}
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
