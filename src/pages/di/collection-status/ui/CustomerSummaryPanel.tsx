import { useMemo } from "react";
import {
  Column,
  DataGrid,
  Paging,
  Scrolling,
  Sorting,
  Summary,
  TotalItem,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import { formatNumber } from "@/shared/utils";
import type { CustomerMonthlyRow, CustomerTotals } from "../model/rows";
import { useGridLoading } from "./useGridLoading";

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

const TOTAL_COLUMNS: (keyof CustomerTotals)[] = [
  "prevRmnAmt",
  "curSaleAmt",
  "curCltAmt",
  "curDcAmt",
  "rmnAmt",
];

type CustomerSummaryPanelProps = {
  rows: CustomerMonthlyRow[];
  totals: CustomerTotals;
  loading: boolean;
  selectedCoNo: string | null;
  onSelect: (coNo: string) => void;
};

/**
 * 거래처별 월간 채권현황 — 시안 7321:83341 의 표 모양 (머리 32 `거래처별 월간 집계 | 전체 N건`
 * + 인쇄, 왼쪽 20 손잡이 열), 열은 개발명세서 ③ (`/sal/clt/status/co/month/list`):
 * 순번 · 거래처코드 · 거래처명 · 전월잔액 · 당기매출 · 당기수금 · 당기할인 · 잔액.
 * 맨 아래 합계 줄은 고를 수 없다. 줄을 고르면 오른쪽 수주별 채권현황이 그 거래처로 바뀐다.
 */
export const CustomerSummaryPanel = ({
  rows,
  totals,
  loading,
  selectedCoNo,
  onSelect,
}: CustomerSummaryPanelProps) => {
  const gridRef = useGridLoading(loading);
  // 합계는 받은 Decimal 문자열을 더한 값 — 그리드가 숫자로 다시 더하지 않게 글자만 바꾼다
  const totalTexts = useMemo(
    () =>
      Object.fromEntries(
        TOTAL_COLUMNS.map((column) => [column, () => formatNumber(totals[column], "amount")]),
      ) as Record<keyof CustomerTotals, () => string>,
    [totals],
  );

  return (
    <div className="collection-status-panel panel">
      <PanelHeader title="거래처별 월간 집계" count={rows.length} />
      <div className="collection-status-panel__scroll">
        <DataGrid
          ref={gridRef}
          className="collection-status-grid collection-status-grid--total"
          height="100%"
          dataSource={rows}
          keyExpr="coNo"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          focusedRowEnabled
          focusedRowKey={selectedCoNo ?? null}
          onFocusedRowChanged={(e) => {
            const coNo = e.row?.data?.coNo;
            if (coNo && coNo !== selectedCoNo) onSelect(coNo);
          }}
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
          <Column dataField="rn" caption="순번" width={40} alignment="center" />
          <Column dataField="coNo" caption="거래처코드" width={110} alignment="center" />
          <Column
            dataField="coNm"
            caption="거래처명"
            minWidth={100}
            alignment="center"
            cellRender={LeftText}
          />
          <Column dataField="prevRmnAmt" caption="전월잔액" width={90} {...numberColumn("amount")} />
          <Column dataField="curSaleAmt" caption="당기매출" width={90} {...numberColumn("amount")} />
          <Column dataField="curCltAmt" caption="당기수금" width={90} {...numberColumn("amount")} />
          <Column dataField="curDcAmt" caption="당기할인" width={90} {...numberColumn("amount")} />
          <Column dataField="rmnAmt" caption="잔액" width={90} {...numberColumn("amount")} />
          <Summary>
            <TotalItem column="coNm" summaryType="count" customizeText={() => "합계"} />
            {TOTAL_COLUMNS.map((column) => (
              <TotalItem
                key={column}
                column={column}
                summaryType="count"
                customizeText={totalTexts[column]}
              />
            ))}
          </Summary>
        </DataGrid>
      </div>
    </div>
  );
};
