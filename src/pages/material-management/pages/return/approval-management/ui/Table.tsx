import { useEffect } from "react";
import { DataGrid, Column, Paging, Scrolling } from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { ReturnStatusBadge } from "@/entities/sales-return";
import type { ApprovalRow } from "../model/map";

type ApprovalManagementTableProps = {
  rows: ApprovalRow[];
  isFetching?: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

const StatusCell = ({ data }: { data: ApprovalRow }) => (
  <ReturnStatusBadge status={data.rtnSt} name={data.rtnStNm} />
);

/**
 * 반품 승인관리 목록 — `GET /inaud/sal/return/approval/list` (반품 상세 한 건 = 한 줄).
 * 시안 7347:45304: 손잡이 20 · 순번 · 반품번호 · 원출고번호 · 거래처 · 품번 · 품명 · 규격 ·
 * 반품일자 · 수량 · 단가 · 금액 · 입고창고 · 승인담당자 · 반품상태 · 반품사유 · 비고.
 * 줄을 고르면(키보드로 옮겨도) 그 반품의 상태에 따라 입고승인 · 승인해제가 켜진다.
 */
export const ApprovalManagementTable = ({
  rows,
  isFetching = false,
  selectedId,
  onSelect,
}: ApprovalManagementTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, isFetching]);

  return (
    <div className="panel">
      {/* 리스트 헤더 — 시안 제목 `반품 등록 내역` | 전체 N건 + 인쇄 ([1303] 과 같다) */}
      <PanelHeader title="반품 등록 내역" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          className="approval-management__grid"
          height="100%"
          keyExpr="id"
          ref={gridRef}
          dataSource={rows}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          focusedRowEnabled
          focusedRowKey={selectedId ?? undefined}
          // 고른 줄이 목록에서 빠지면(검색 · 재조회) 표가 다른 줄로 옮겨 가지 않게 포커스를 비운다
          // — 승인할 줄이 저절로 바뀌면 안 된다 (노션 5-10)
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
          {/* 폭 — 시안은 순번 50 · 수량 · 단가 · 금액 · 반품상태 100 · 반품사유 · 비고 150 에
              나머지 아홉 칸을 116 으로 나눴다. 반품번호는 `QC261022-0001` 이 116 에 잘려 130,
              거래처 · 품명 · 규격은 남는 폭을 받는다 */}
          <Column
            name="row-handle"
            caption=""
            width={20}
            cssClass="approval-management__row-handle"
            allowResizing={false}
            cellRender={() => null}
          />
          <Column caption="순번" dataField="rn" alignment="center" width={50} />
          <Column caption="반품번호" dataField="rtnNo" alignment="center" width={130} />
          <Column caption="원출고번호" dataField="orgInsrlNo" alignment="center" width={116} />
          <Column caption="거래처" dataField="coNm" alignment="center" minWidth={116} cellRender={LeftText} />
          <Column caption="품번" dataField="itmCd" alignment="center" width={116} />
          <Column caption="품명" dataField="itmNm" alignment="center" minWidth={116} cellRender={LeftText} />
          <Column caption="규격" dataField="itmSzNm" alignment="center" minWidth={116} cellRender={LeftText} />
          <Column caption="반품일자" dataField="rtnDt" alignment="center" width={116} />
          <Column caption="수량" dataField="rtnQty" width={100} {...numberColumn("quantity")} />
          <Column caption="단가" dataField="rtnPrc" width={100} {...numberColumn("price")} />
          <Column caption="금액" dataField="rtnAmt" width={100} {...numberColumn("amount")} />
          <Column caption="입고창고" dataField="rtnLoc" alignment="center" width={116} />
          <Column caption="승인담당자" dataField="aprvUsr" alignment="center" width={116} />
          <Column
            caption="반품상태"
            dataField="rtnStNm"
            alignment="center"
            width={100}
            cssClass="approval-management__state"
            cellRender={StatusCell}
          />
          <Column caption="반품사유" dataField="rtnRsn" alignment="center" width={150} cellRender={LeftText} />
          <Column caption="비고" dataField="rtnRmk" alignment="center" width={150} cellRender={LeftText} />
        </DataGrid>
      </div>
    </div>
  );
};
