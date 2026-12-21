import { useEffect, useState } from "react";
import {
  DataGrid,
  Column,
  SearchPanel,
  Selection,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import type { SettlementDetailRow } from "../../model/types";
import "./styles.scss";

type PurchaseDetailProps = {
  rows: SettlementDetailRow[];
  loading?: boolean;
  selectedRowKeys: string[];
  onSelectionChange: (keys: string[]) => void;
};

/**
 * 매입내역 (디테일) — `GET /pur/cal/clz/dtl/{co_no}`.
 * 체크박스로 고른 행이 리본의 `마감`·`마감취소` 대상이 된다
 * (2026-08-26 배포로 둘 다 `POST /pur/cal/clz/close` 하나로 처리한다).
 *
 * 마감된 행은 흐리게 그린다 — 노션 설명의 "마감 > 비활성화".
 * 마감여부(`clz_flg`)가 이제 디테일 응답에 있어 행 단위로 판단한다.
 */
export const PurchaseDetail = ({
  rows,
  loading = false,
  selectedRowKeys,
  onSelectionChange,
}: PurchaseDetailProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [searchVisible, setSearchVisible] = useState(false);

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
    <div className="settlement-purchase-detail panel">
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄 */}
      <PanelHeader
        title="매입내역"
        count={rows.length}
        onSearch={() => setSearchVisible((prev) => !prev)}
        searchActive={searchVisible}
      />
      <div className="settlement-purchase-detail__table-wrapper">
        <DataGrid
          className="settlement-purchase-detail__table"
          ref={gridRef}
          dataSource={rows}
          keyExpr="id"
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          selectedRowKeys={selectedRowKeys}
          onSelectionChanged={(e) =>
            onSelectionChange(e.selectedRowKeys as string[])
          }
          onRowPrepared={(e) => {
            if (e.rowType !== "data") return;
            const row = e.data as SettlementDetailRow;
            e.rowElement.classList.toggle(
              "settlement-row--closed",
              row.isClosed,
            );
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <SearchPanel visible={searchVisible} width={220} />
          {/* 체크박스 — 마감·마감취소 대상 선택 (시안 60) */}
          <Selection mode="multiple" showCheckBoxesMode="always" />
          <Column type="selection" width={60} />
          {/* 시안(6425:91220)은 체크 60 · 입고일자~금액 109.2 · 비고 200 의
              6컬럼이다. 입고번호·마감일자를 더 두므로(2026-10-15 결정) 가로
              스크롤 없이 들어가도록 네 글자 머리글만 고정하고 나머지는 나눈다.
              입고일자 — 2026-08-26 배포 응답에서 `inaud_dt` 가 빠졌다.
              시안에는 컬럼이 있어 자리는 두고 값은 비워 둔다 */}
          <Column
            dataField="inspectionDate"
            caption="입고일자"
            alignment="center"
            width={100}
          />
          <Column
            dataField="receiptNumber"
            caption="입고번호"
            alignment="center"
            width={110}
          />
          <Column
            dataField="productNumber"
            caption="품번"
            alignment="center"
          />
          <Column
            dataField="productName"
            caption="품명"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          {/* 규격 — 2026-08-26 배포로 `itm_sz_nm` 이 응답에 들어왔다 */}
          <Column
            dataField="standard"
            caption="규격"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="amount"
            caption="금액"
            {...numberColumn("amount")}
          />
          <Column
            dataField="note"
            caption="비고"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="closedDate"
            caption="마감일자"
            alignment="center"
            width={100}
          />
        </DataGrid>
      </div>
    </div>
  );
};
