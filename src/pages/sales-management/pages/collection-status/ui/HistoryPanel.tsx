import {
  Column,
  DataGrid,
  Paging,
  Scrolling,
  Sorting,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import type { HistoryRow, OrderStatusRow } from "../model/rows";
import { useGridLoading } from "./useGridLoading";

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

/** 할인율 — `2.5%` (0 도 보인다) */
const formatRate = (value: number | Date) => `${Number(value)}%`;

type HistoryPanelProps = {
  order: OrderStatusRow | null;
  rows: HistoryRow[];
  loading: boolean;
};

/**
 * 수금이력 — 시안 7281:110371 의 표 모양 (머리 32 `수금이력 | 전체 N건 | 수주번호 | 거래처` +
 * 검색 · 인쇄, 왼쪽 20 손잡이 열), 열은 개발명세서 ⑤ (`/sal/clt/status/history/{slRlseNo}`):
 * 순번 · 수금번호 · 수금일자 · 수금방법 · 입금정보 · 계좌정보 · 수금담당자 · 할인율 ·
 * 실제 수금액 · 할인액 · 채권감소액 · 차손처리 · 수금 비고 · 마스터 비고.
 * 금액은 고른 수주에 넣은 몫(cltAmt · cltDcAmt)이고 수금번호 전체 금액(mst*)이 아니다.
 */
export const HistoryPanel = ({ order, rows, loading }: HistoryPanelProps) => {
  const gridRef = useGridLoading(loading);

  return (
    <div className="collection-status-panel panel">
      <PanelHeader
        title="수금이력"
        count={rows.length}
        meta={order ? [order.slRlseNo, order.coNm] : undefined}
        onSearch={() => {}}
      />
      <div className="collection-status-panel__scroll">
        <DataGrid
          ref={gridRef}
          className="collection-status-grid"
          height="100%"
          dataSource={rows}
          keyExpr="rn"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
        >
          <Sorting mode="none" />
          <Scrolling mode="standard" showScrollbar="always" useNative />
          <Paging enabled={false} />
          <Column
            name="row-handle"
            caption=""
            width={20}
            cssClass="collection-status__row-handle"
            allowResizing={false}
            cellRender={() => null}
          />
          <Column dataField="rn" caption="순번" width={50} alignment="center" />
          <Column dataField="cltBilNo" caption="수금번호" width={120} alignment="center" />
          <Column dataField="cltBilDt" caption="수금일자" width={100} alignment="center" />
          <Column dataField="method" caption="수금방법" width={80} alignment="center" />
          <Column dataField="deposit" caption="입금정보" width={80} alignment="center" />
          <Column
            dataField="bankAcctNm"
            caption="계좌정보"
            width={150}
            alignment="center"
            cellRender={LeftText}
          />
          <Column dataField="cltUsrNm" caption="수금담당자" width={80} alignment="center" />
          <Column
            dataField="cltDcRt"
            caption="할인율"
            width={60}
            dataType="number"
            alignment="center"
            cssClass="number-column"
            format={formatRate}
          />
          <Column dataField="cltAmt" caption="실제 수금액" width={100} {...numberColumn("amount")} />
          <Column dataField="cltDcAmt" caption="할인액" width={100} {...numberColumn("amount")} />
          <Column dataField="settleAmt" caption="채권감소액" width={100} {...numberColumn("amount")} />
          <Column dataField="lossFlg" caption="차손처리" width={70} alignment="center" />
          <Column
            dataField="cltRmk"
            caption="수금 비고"
            minWidth={150}
            alignment="center"
            cellRender={LeftText}
          />
          <Column
            dataField="bilRmk"
            caption="마스터 비고"
            minWidth={150}
            alignment="center"
            cellRender={LeftText}
          />
        </DataGrid>
      </div>
    </div>
  );
};
