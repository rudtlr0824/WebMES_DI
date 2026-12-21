import { useEffect } from "react";
import { DataGrid, Column } from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import type { SettlementMasterRow } from "../../model/types";
import "./styles.scss";

type SupplierListProps = {
  rows: SettlementMasterRow[];
  loading?: boolean;
  selectedRowKey?: string | null;
  onRowSelect?: (row: SettlementMasterRow) => void;
};

/**
 * 매입처 리스트 (마스터) — `GET /pur/cal/clz/mst/list`.
 * 조회 전용이라 편집이 없다. 행을 고르면 오른쪽 매입내역이 조회된다.
 *
 * 컬럼은 매입처 / 이월 / 매입 3개다.
 * `부가세` 는 뺐다 — 2026-08-27 구매관리 PPT 5쪽 "부가세 컬럼 삭제".
 * (응답에도 해당 값이 없어 늘 빈 칸이었다.)
 * 응답에는 clt_amt(정산금액), rmn_amt(잔액)도 있지만 기존 화면에 없어 두지 않았다
 * (우현 정에게 확인 요청 2026-08-19).
 */
export const SupplierList = ({
  rows,
  loading = false,
  selectedRowKey,
  onRowSelect,
}: SupplierListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  // 들어오면 첫 매입처를 골라 매입내역을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedRowKey), onRowSelect, gridRef);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (loading) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }
    return () => grid.endCustomLoading();
  }, [gridRef, loading]);

  return (
    <div className="settlement-supplier-list panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄 */}
      <PanelHeader title="매입처 리스트" count={rows.length} />
      <div className="settlement-supplier-list__table-wrapper">
        <DataGrid
          className="settlement-supplier-list__table"
          ref={gridRef}
          dataSource={rows}
          keyExpr="id"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          selectedRowKeys={selectedRowKey ? [selectedRowKey] : []}
          selection={{ mode: "single" }}
          onRowClick={(e) => {
            const row = e.data as SettlementMasterRow;
            if (row?.id) onRowSelect?.(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Column
            dataField="customer"
            caption="매입처"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          {/* 금액 — 머리글 가운데 · 값 오른쪽 · 쉼표 (cellRender 는 format 을 건너뛴다) */}
          <Column
            dataField="carriedAmount"
            caption="이월"
            {...numberColumn("amount")}
          />
          <Column
            dataField="currentAmount"
            caption="매입"
            {...numberColumn("amount")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
