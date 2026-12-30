import {
  Column,
  DataGrid,
  Editing,
  Paging,
  Scrolling,
  Selection,
  Sorting,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import type { AllocationRow } from "../model/draft";

type AllocationPanelProps = {
  rows: AllocationRow[];
  checked: string[];
  onCheckedChange: (keys: string[]) => void;
  onRowChange: (orderNo: string, patch: Partial<Pick<AllocationRow, "amount" | "remark">>) => void;
};

const SeqCell = ({ rowIndex }: { rowIndex: number }) => <>{rowIndex + 1}</>;

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

/**
 * 수주별 수금내역 — 시안 7281:74768: 머리 32 (`수주별 수금내역 | 전체 N건` + 검색 · 인쇄).
 * 7281:108233 (유진선 2026-10-21 "할인액 항목 추가"): ☐ 40 · 순번 50 · 수주번호 120 ·
 * 작업매출 · 기수금액 · 미수잔액 · 수금액 · 할인액 100 · 비고.
 * 수금액 · 비고만 고친다. 기수금액 · 미수잔액은 서버 값 (신규: 수주 목록의 누적 ·
 * 미수잔액, 수정: 이 수금을 포함한 누적 · 현재 미수잔액 — 노션 8-3),
 * 할인액은 ROUND(수금액 × 할인율 / 100, 3) 이라 회색 글자로 보기만 한다.
 */
export const AllocationPanel = ({
  rows,
  checked,
  onCheckedChange,
  onRowChange,
}: AllocationPanelProps) => (
  <div className="collection-allocation panel">
    <PanelHeader title="수주별 수금내역" count={rows.length} onSearch={() => {}} />
    <div className="collection-allocation__scroll">
      <DataGrid
        className="collection-grid"
        height="100%"
        dataSource={rows}
        keyExpr="slRlseNo"
        showBorders
        showRowLines
        showColumnLines
        allowColumnResizing
        selectedRowKeys={checked}
        onSelectionChanged={(e) => onCheckedChange(e.selectedRowKeys as string[])}
        onRowUpdating={(e) => {
          const patch: Partial<Pick<AllocationRow, "amount" | "remark">> = {};
          if ("amount" in e.newData) {
            // 소수 셋째 자리까지 (노션 8-1) — 음수는 0
            const amount = Math.round((Number(e.newData.amount) || 0) * 1000) / 1000;
            patch.amount = Math.max(amount, 0);
          }
          if ("remark" in e.newData) patch.remark = e.newData.remark ?? "";
          onRowChange(e.key as string, patch);
        }}
      >
        <Editing mode="cell" allowUpdating />
        <Selection mode="multiple" showCheckBoxesMode="always" />
        <Sorting mode="none" />
        <Scrolling mode="standard" showScrollbar="always" useNative />
        <Paging enabled={false} />
        <Column type="selection" width={40} />
        <Column caption="순번" width={50} alignment="center" allowEditing={false} cellRender={SeqCell} />
        <Column dataField="slRlseNo" caption="수주번호" width={153} alignment="center" allowEditing={false} />
        <Column dataField="orderAmount" caption="작업매출" width={100} allowEditing={false} {...numberColumn("amount")} />
        <Column dataField="collected" caption="기수금액" width={100} allowEditing={false} {...numberColumn("amount")} />
        <Column dataField="balance" caption="미수잔액" width={100} allowEditing={false} {...numberColumn("amount")} />
        <Column dataField="amount" caption="수금액" width={100} {...numberColumn("amount")} />
        <Column
          dataField="discount"
          caption="할인액"
          width={100}
          allowEditing={false}
          {...numberColumn("amount")}
          cssClass="number-column collection-grid__discount"
        />
        <Column dataField="remark" caption="비고" minWidth={98} alignment="center" cellRender={LeftText} />
      </DataGrid>
    </div>
  </div>
);
