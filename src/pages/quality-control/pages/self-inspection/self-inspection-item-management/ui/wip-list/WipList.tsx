import { DataGrid, Column } from "devextreme-react/data-grid";
import { PanelHeader } from "@/shared/ui";
import type { WipRow } from "../../model/types";

export type WipListProps = {
  rows: WipRow[];
  selectedItmCd: string | null;
  onSelectWip: (row: WipRow) => void;
  isLoading?: boolean;
};

export const WipList: React.FC<WipListProps> = ({
  rows,
  selectedItmCd,
  onSelectWip,
  isLoading = false,
}) => {
  return (
    <div className="self-inspection__wip-wrapper">
      {/* VER.3 [1707] Figma 6098:50999 — 32px 한 줄 헤더: 제목 | 전체 N건 */}
      <PanelHeader
        title="재공품 리스트"
        count={rows.length}
        className="self-inspection__table-header"
      />
      <div className="self-inspection__wip-scroll">
        <DataGrid
          className="self-inspection__wip-grid"
          dataSource={rows}
          showBorders
          keyExpr="itmCd"
          showRowLines
          showColumnLines
          allowColumnResizing
          // 표가 패널 높이를 채우고 스스로 스크롤한다 — 예전(auto)에는 바깥 칸이 스크롤해
          // 머리글이 행과 함께 밀려 올라갔다 (하산 2026-11-02 PPT, 시안 6098:50999 처럼)
          height="100%"
          selectedRowKeys={selectedItmCd ? [selectedItmCd] : []}
          selection={{ mode: "single" }}
          onRowClick={(e) => onSelectWip(e.data as WipRow)}
          noDataText={isLoading ? " " : "조회된 데이터가 없습니다."}
          loadPanel={{
            enabled: isLoading,
            showPane: true,
            text: "불러오는 중...",
          }}
        >
          <Column dataField="itmCd" caption="재공품번" alignment="center" />
          <Column
            dataField="itmNm"
            caption="품명"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="itmSzNm"
            caption="규격"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
