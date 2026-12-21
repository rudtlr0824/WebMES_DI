import "./styles.scss";
import { useEffect, useRef } from "react";
import { DataGrid, Column } from "devextreme-react/data-grid";
import type { DataGridRef } from "devextreme-react/data-grid";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { PanelHeader } from "@/shared";
import { useCreateBusinessPartnerStore } from "@/features/business-partner/create/model/store";
import { useUpdateBusinessPartnerStore } from "@/features/business-partner/update/model";
import type { BusinessPartner } from "@/features/business-partner/update/model";
import type { BusinessPartnerListProps } from "../../model/types";

export const BusinessPartnerList: React.FC<BusinessPartnerListProps> = ({
  companies,
  isLoading,
}) => {
  const { isCreateBusinessPartnerOpen, setIsCreateBusinessPartnerOpen } =
    useCreateBusinessPartnerStore();
  const { setSelectedBusinessPartner, selectedBusinessPartner } =
    useUpdateBusinessPartnerStore();

  // 선택된 거래처(행 클릭·저장 직후)가 바뀌면 그 행까지 스크롤한다 —
  // 저장 뒤 재조회로 목록이 다시 그려져도 같은 행을 보여 준다
  const gridRef = useRef<DataGridRef>(null);
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);
  useEffect(() => {
    if (selectedBusinessPartner) focusRow(selectedBusinessPartner.code);
  }, [selectedBusinessPartner, focusRow]);
  // 들어오면 첫 거래처를 골라 상세를 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(
    companies,
    Boolean(selectedBusinessPartner) || isCreateBusinessPartnerOpen,
    setSelectedBusinessPartner,
    gridRef,
  );

  return (
    <div className="business-partner__table-wrapper panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader
        title="거래처 목록"
        count={isLoading ? "…" : companies.length}
      />
      <div
        className="business-partner__table-scroll"
        style={{ position: "relative" }}
      >
        {isLoading && (
          <div className="business-partner__loading-overlay">불러오는 중…</div>
        )}
        <DataGrid
          className="business-partner__table"
          height="100%"
          ref={gridRef}
          onContentReady={onContentReady}
          dataSource={companies}
          showBorders
          keyExpr="code"
          showRowLines
          noDataText={isLoading ? "불러오는 중…" : "데이터가 없습니다."}
          selectedRowKeys={
            selectedBusinessPartner ? [selectedBusinessPartner.code] : []
          }
          showColumnLines
          allowColumnResizing
          selection={{ mode: "single" }}
          onRowClick={(e) => {
            setIsCreateBusinessPartnerOpen(false);
            setSelectedBusinessPartner(e.data as BusinessPartner);
          }}
          onRowPrepared={(e) => {
            if (e.rowType !== "data") return;
            // toggle — add 만 하면 사용으로 되돌린 행에 흐린 색이 남는다
            e.rowElement?.classList.toggle(
              "row-disabled",
              (e.data as BusinessPartner)?.usageStatus === "미사용",
            );
          }}
        >
          {/* 구버전 시안(3347:47951): 코드 150, 이름이 나머지. 이름은 VER.3 처럼 붙여 쓴다 */}
          <Column
            dataField="businessPartnerCode"
            caption="거래처코드"
            alignment="center"
            width={150}
            fixed
            fixedPosition="left"
          />
          <Column
            dataField="businessPartnerName"
            caption="거래처명"
            alignment="center"
            cellRender={({ value }) => (
              <div className="business-partner__cell-left">{value ?? ""}</div>
            )}
          />
        </DataGrid>
      </div>
    </div>
  );
};
