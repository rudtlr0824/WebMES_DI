import {
  Column,
  DataGrid,
  Paging,
  Scrolling,
  Sorting,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import { STATUS_TONE, type OrderStatusRow } from "../model/rows";
import { useGridLoading } from "./useGridLoading";

/** 수금상태 — 서버 이름(cltStNm) 그대로, 색만 상태 코드(cltSt)로 고른다 */
const StatusCell = ({ data }: { data: OrderStatusRow }) => {
  const tone = STATUS_TONE[data.cltSt];
  return (
    <span className={tone ? `collection-state collection-state--${tone}` : "collection-state"}>
      {data.cltStNm}
    </span>
  );
};

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

type OrderStatusPanelProps = {
  rows: OrderStatusRow[];
  loading: boolean;
  selectedOrderNo: string | null;
  onSelect: (orderNo: string) => void;
};

/**
 * 수주별 채권현황 — 시안 7281:110306 의 표 모양 (머리 32 `수주별 수금현황 | 전체 N건` +
 * 검색 · 인쇄, 왼쪽 20 손잡이 열), 열은 개발명세서 ④ (`/sal/clt/status/list`):
 * 순번 · 수주번호 · 수주일자 · 거래처 · 수주금액 · 전월잔액 · 당기매출 · 당기수금 · 당기할인 ·
 * 잔액 · 수금상태 · 최근수금일 · 수금건수. 수주금액(slAmt)은 최초 수주 전체 금액이고
 * 당기매출(curSaleAmt)은 그 달 출고매출이다. 줄을 고르면 아래 수금이력이 그 수주로 바뀐다.
 */
export const OrderStatusPanel = ({
  rows,
  loading,
  selectedOrderNo,
  onSelect,
}: OrderStatusPanelProps) => {
  const gridRef = useGridLoading(loading);

  return (
    <div className="collection-status-panel panel">
      <PanelHeader title="수주별 수금현황" count={rows.length} onSearch={() => {}} />
      <div className="collection-status-panel__scroll">
        <DataGrid
          ref={gridRef}
          className="collection-status-grid"
          height="100%"
          dataSource={rows}
          keyExpr="slRlseNo"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          focusedRowEnabled
          focusedRowKey={selectedOrderNo ?? null}
          // 줄을 누르거나 키보드로 옮기면 그 수주의 수금이력을 연다 ([1304] 수금 내역과 같다)
          onFocusedRowChanged={(e) => {
            const orderNo = e.row?.data?.slRlseNo;
            if (orderNo && orderNo !== selectedOrderNo) onSelect(orderNo);
          }}
        >
          <Sorting mode="none" />
          <Scrolling mode="standard" showScrollbar="always" useNative />
          <Paging enabled={false} />
          {/* 시안 왼쪽 20 열 — 이 목록은 순서를 옮기지 않아 비어 있다 ([1109] 와 같은 손잡이 열) */}
          <Column
            name="row-handle"
            caption=""
            width={20}
            cssClass="collection-status__row-handle"
            allowResizing={false}
            cellRender={() => null}
          />
          <Column dataField="rn" caption="순번" width={50} alignment="center" />
          <Column dataField="slRlseNo" caption="수주번호" width={120} alignment="center" />
          <Column dataField="slRlseDt" caption="수주일자" width={100} alignment="center" />
          <Column
            dataField="coNm"
            caption="거래처"
            minWidth={120}
            alignment="center"
            cellRender={LeftText}
          />
          <Column dataField="slAmt" caption="수주금액" width={100} {...numberColumn("amount")} />
          <Column dataField="prevRmnAmt" caption="전월잔액" width={100} {...numberColumn("amount")} />
          <Column dataField="curSaleAmt" caption="당기매출" width={100} {...numberColumn("amount")} />
          <Column dataField="curCltAmt" caption="당기수금" width={100} {...numberColumn("amount")} />
          <Column dataField="curDcAmt" caption="당기할인" width={100} {...numberColumn("amount")} />
          <Column dataField="rmnAmt" caption="잔액" width={100} {...numberColumn("amount")} />
          <Column
            dataField="cltStNm"
            caption="수금상태"
            width={80}
            alignment="center"
            cellRender={StatusCell}
          />
          <Column dataField="lastCltDt" caption="최근수금일" width={100} alignment="center" />
          <Column dataField="cltCnt" caption="수금건수" width={70} alignment="center" />
        </DataGrid>
      </div>
    </div>
  );
};
