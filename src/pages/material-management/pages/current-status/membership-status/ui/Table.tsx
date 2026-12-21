import { useEffect } from "react";
import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import type { InaudTmpHistoryRow } from "@/entities/inaud";

type MembershipStatusTableProps = {
  rows: InaudTmpHistoryRow[];
  loading?: boolean;
};

/**
 * 가입고현황 목록 — 컬럼은 [1600] 가입고 내역 팝업과 같은 이름 · 같은 순서
 * (체크박스만 뺐다, 김경식 2026-10-16). 폭은 이 화면에 맞췄다: 머리글 필터가 켜져
 * 있어 두 글자 80 · 네 글자 100 · 다섯 글자 110 이어야 아이콘에 가리지 않고,
 * 가입고번호 · 발주번호/순번은 실제 값(134 · 133px)이 들어가는 140. 합이 목록
 * 폭 안에 들어 가로 스크롤이 없다.
 */
export const MembershipStatusTable = ({
  rows,
  loading = false,
}: MembershipStatusTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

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
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-05: 남은 12개 화면에도 제목이 기본 포함) */}
      <PanelHeader title="가입고현황 목록" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          className="grid--grouping"
          keyExpr="id"
          ref={gridRef}
          // 행이 많아도 패널 밖으로 넘치지 않고 그리드 안에서 스크롤한다
          height="100%"
          dataSource={rows}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          {/* 컬럼 그룹화 (2026-08-04 spec, [1002] 로그인현황과 동일) */}
          <GroupPanel visible />
          <Grouping contextMenuEnabled expandMode="rowClick" />
          <Column
            caption="순번"
            dataField="turn"
            alignment="center"
            width={80}
          />
          <Column
            caption="가입고일자"
            dataField="subscriptionDate"
            alignment="center"
            minWidth={120}
          />
          <Column
            caption="가입고번호"
            dataField="stockNumber"
            alignment="center"
            // `RI261016-0001 / 1` 이 134px — 115 에서 잘렸다
            minWidth={140}
          />
          <Column
            caption="거래처"
            dataField="correspondent"
            alignment="center"
            minWidth={115}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="품번"
            dataField="productNumber"
            alignment="center"
            minWidth={115}
          />
          <Column
            caption="품명"
            dataField="productName"
            alignment="center"
            minWidth={115}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="규격"
            dataField="standard"
            alignment="center"
            minWidth={120}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="단위"
            dataField="unit"
            alignment="center"
            minWidth={80}
          />
          <Column
            caption="발주수량"
            dataField="orderQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="가입고수량"
            dataField="subscriptionQuantity"
            minWidth={110}
            {...numberColumn("quantity")}
          />
          <Column
            caption="잔량"
            dataField="remainingQuantity"
            minWidth={80}
            {...numberColumn("quantity")}
          />
          <Column
            caption="단가"
            dataField="unitPrice"
            minWidth={100}
            {...numberColumn("price")}
          />
          <Column
            caption="금액"
            dataField="amount"
            minWidth={100}
            {...numberColumn("amount")}
          />
          <Column
            caption="창고"
            dataField="storage"
            alignment="center"
            minWidth={100}
          />
          <Column
            caption="발주번호/순번"
            dataField="seqNumber"
            alignment="center"
            // `P261008-0004 / 2` 가 133px — 125 에서 잘렸다
            width={140}
          />
          <Column
            caption="비고"
            dataField="note"
            alignment="center"
            minWidth={80}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
