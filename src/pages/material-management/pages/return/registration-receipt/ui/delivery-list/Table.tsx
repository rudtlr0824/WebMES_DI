import { useEffect } from "react";
import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import type { ShipmentRow } from "../../model/lines";
import "./styles.scss";

type DeliveryListProps = {
  rows: ShipmentRow[];
  isFetching?: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

/**
 * 출고 목록 — `GET /inaud/sal/return/igs/list` (반품할 수 있는 판매출고, 출고번호 + 순번 한 줄).
 * 시안 7347:44756: 손잡이 20 · 수불번호 · 거래처 · 수주번호 · 품번 · 품명 · 규격 · 출고일자 ·
 * 출고수량 · 기반품수량 · 반품가능수량 · 출고단가 · 금액 · 비고.
 * 줄을 고르면(키보드로 옮겨도) 아래에 그 출고의 반품이 나온다.
 */
export const DeliveryList = ({
  rows,
  isFetching = false,
  selectedId,
  onSelect,
}: DeliveryListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  // 들어오면 첫 출고를 골라 반품 내역을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedId), (row) => onSelect(row.id));

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, isFetching]);

  return (
    <div className="delivery-list panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄 (유진선 2026-08-07) */}
      <PanelHeader title="출고 목록" count={rows.length} />
      <DataGrid
        className="delivery-list__grid"
        ref={gridRef}
        keyExpr="id"
        dataSource={rows}
        height="100%"
        showBorders
        showColumnHeaders
        showColumnLines
        showRowLines
        allowColumnResizing
        focusedRowEnabled
        focusedRowKey={selectedId ?? undefined}
        // 고른 출고가 목록에서 빠지면(검색) 표가 다른 출고로 옮겨 가지 않게 포커스를 비운다
        // — 예전에는 다음 줄로 옮겨 가 아래 반품 내역이 저절로 다른 출고로 바뀌었다
        focusedRowIndex={selectedId ? undefined : -1}
        // 클릭 · 키보드로 옮길 때만 받는다 (코드로 바뀐 포커스는 이 이벤트가 없다)
        onFocusedRowChanging={(e) => {
          const id = e.rows[e.newRowIndex]?.data?.id;
          if (id && id !== selectedId) onSelect(id);
        }}
        onContextMenuPreparing={handleContextMenuPreparing}
      >
        <Scrolling mode="standard" showScrollbar="always" useNative />
        <Paging enabled={false} />
        {/* 폭 — 시안은 앞 일곱 칸 136.6 · 수량 셋 100 · 단가 · 금액 120 · 비고 300.
            `반품가능수량`(여섯 글자) · `기반품수량` 은 헤더 필터 자리까지 100 에 들어가지
            않아 120 · 110 으로 둔다 */}
        <Column
          name="row-handle"
          caption=""
          width={20}
          cssClass="registration-receipt__row-handle"
          allowResizing={false}
          cellRender={() => null}
        />
        <Column caption="수불번호" dataField="insrlNo" alignment="center" minWidth={120} />
        <Column caption="거래처" dataField="coNm" alignment="center" minWidth={120} cellRender={LeftText} />
        <Column caption="수주번호" dataField="slRlseNo" alignment="center" minWidth={120} />
        <Column caption="품번" dataField="itmCd" alignment="center" minWidth={110} />
        <Column caption="품명" dataField="itmNm" alignment="center" minWidth={120} cellRender={LeftText} />
        <Column caption="규격" dataField="itmSzNm" alignment="center" minWidth={120} cellRender={LeftText} />
        <Column caption="출고일자" dataField="inaudDt" alignment="center" minWidth={100} />
        <Column caption="출고수량" dataField="outQty" width={100} {...numberColumn("quantity")} />
        {/* 시안 머리글은 `기본반품수량` — 노션 명세의 `기반품수량`(이미 신청한 반품)으로 쓴다 */}
        <Column caption="기반품수량" dataField="rtnQty" width={110} {...numberColumn("quantity")} />
        <Column caption="반품가능수량" dataField="rtnAvailQty" width={120} {...numberColumn("quantity")} />
        <Column caption="출고단가" dataField="outPrc" width={120} {...numberColumn("price")} />
        <Column caption="금액" dataField="outAmt" width={120} {...numberColumn("amount")} />
        {/* 비고 — 출고 목록 API 에 대응하는 값이 없어 비어 있다 */}
        <Column caption="비고" alignment="center" width={300} cellRender={() => null} />
      </DataGrid>
    </div>
  );
};
