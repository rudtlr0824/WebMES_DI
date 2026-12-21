import {
  DataGrid,
  Column,
  LoadPanel,
  Selection,
} from "devextreme-react/data-grid";
import { useEffect, useMemo, useState } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { useMrpListQuery } from "../../api";
import { mapMrpItemToRow } from "../../model/map";
import type { RequirementRow } from "../../model/types";

type MaterialRequirementProps = {
  lotDivNo: string | null;
  lotDivSeq: number | null;
  /** 상단으로 올릴 대상 — 체크한 행들을 페이지가 들고 있는다 */
  onSelectionChange?: (rows: RequirementRow[]) => void;
  /** 리스트 헤더의 `추가` — 체크한 자품목을 상단에 올린다 (시안 6547:67471).
      리본 `추가` 는 빈 행을 넣는다 (2-test) */
  onAdd?: () => void;
};

/**
 * 하단 — 작업지시별 BOM 소요량 전개.
 * 문서 2026.08.21: 조회된 것을 위로 추가하기 위한 목록일 뿐 수정 불가.
 * VER.3 [1603] (Figma 6547:67465): 제목이 `자재 소요량 전개` 이고,
 * 행을 체크박스로 고르며 리스트 헤더에 `추가` 버튼이 붙는다.
 */
export const MaterialRequirement: React.FC<MaterialRequirementProps> = ({
  lotDivNo,
  lotDivSeq,
  onSelectionChange,
  onAdd,
}) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);

  const listQuery = useMrpListQuery(lotDivNo, lotDivSeq);
  const rows = useMemo(
    () => (listQuery.data ?? []).map(mapMrpItemToRow),
    [listQuery.data],
  );

  useEffect(() => {
    setSelectedRowKeys([]);
    onSelectionChange?.([]);
  }, [lotDivNo, lotDivSeq, onSelectionChange]);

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
    <div className="material-requirement panel">
      <PanelHeader
        title="자재 소요량 전개"
        count={rows.length}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다
        // (PanelHeader 가 searchByText 로 처리 — 그리드 위 검색 줄은 없다)
        onSearch={() => {}}
      >
        <button
          type="button"
          className="material-requirement__add-btn"
          onClick={onAdd}
          disabled={!lotDivNo}
        >
          추가
        </button>
      </PanelHeader>
      {/* 위 목록과 같은 이유로 표를 감추지 않는다 — 이 목록도 마스터 행이 아니라
          조회단 `작업지시` 를 따른다 (시안 6547:67485) */}
      <div className="table-wrapper">
        <DataGrid
          height="100%"
          ref={gridRef}
          keyExpr={"itmCd"}
          dataSource={rows}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          selectedRowKeys={selectedRowKeys}
          onSelectionChanged={(e) => {
            setSelectedRowKeys(e.selectedRowKeys.map(String));
            onSelectionChange?.(e.selectedRowsData as RequirementRow[]);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <LoadPanel enabled showIndicator showPane />
          {/* 시안 6547:67486 — 첫 칸은 전체선택 체크박스 (60, 기본값은 70) */}
          <Selection mode="multiple" showCheckBoxesMode="always" />
          <Column type="selection" width={60} />
          <Column
            caption="품번"
            dataField="productNumber"
            alignment="center"
            minWidth={110}
          />
          <Column
            caption="품명"
            dataField="productName"
            alignment="center"
            minWidth={130}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="규격"
            dataField="standard"
            alignment="center"
            minWidth={100}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            caption="대분류"
            dataField="firstGroup"
            alignment="center"
            minWidth={110}
          />
          <Column
            caption="품목군"
            dataField="materialName"
            alignment="center"
            minWidth={110}
          />
          <Column
            caption="재고량"
            dataField="stockQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
          <Column
            caption="총소요량"
            dataField="requiredQuantity"
            minWidth={100}
            {...numberColumn("quantity")}
          />
        </DataGrid>
      </div>
    </div>
  );
};
