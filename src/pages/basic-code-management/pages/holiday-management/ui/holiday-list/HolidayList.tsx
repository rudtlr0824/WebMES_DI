import "./styles.scss";
import {
  DataGrid,
  Column,
  Editing,
  Selection,
  type DataGridRef,
} from "devextreme-react/data-grid";
import type { Holiday } from "../../model/types";
import { PanelHeader } from "@/shared";

type Props = {
  holidays: Holiday[];
  selectedDate: string | null;
  onSelect: (date: string) => void;
  onRemarkChange: (date: string, remark: string) => void;
  /** D-4: 서버 스냅샷 (date→remark) — 신규/수정 셀을 노랗게 표시하는 기준 */
  originalRemarks: Map<string, string>;
  /** 저장 직전에 열려 있는 셀 편집을 커밋하기 위해 부모가 잡는 참조 */
  gridRef?: React.Ref<DataGridRef<Holiday, string>>;
  /** 고른 휴무일까지 스크롤 (`useGridRowFocus`) */
  onContentReady?: () => void;
};

export const HolidayList: React.FC<Props> = ({
  holidays,
  selectedDate,
  onSelect,
  onRemarkChange,
  originalRemarks,
  gridRef,
  onContentReady,
}) => {
  return (
    <section className="holiday-list panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader title="휴무일" count={holidays.length} />
      <div className="holiday-list__grid-wrap">
        <DataGrid<Holiday, string>
          ref={gridRef}
          className="holiday-list__grid"
          dataSource={holidays}
          keyExpr="date"
          onContentReady={onContentReady}
          showBorders
          allowColumnResizing
          showRowLines
          showColumnLines
          height="100%"
          paging={{ enabled: false }}
          selectedRowKeys={selectedDate ? [selectedDate] : []}
          onRowClick={(e) => {
            if (e.data?.date) onSelect(e.data.date);
          }}
          onRowUpdating={(e) => {
            const next = { ...e.oldData, ...e.newData } as Holiday;
            onRemarkChange(next.date, next.remark ?? "");
          }}
          onCellPrepared={(e) => {
            // D-4: 신규(미저장) 휴무일 행 전체와 수정된 비고 셀을 노랗게
            if (e.rowType !== "data" || !e.data) return;
            const row = e.data as Holiday;
            const isNew = !originalRemarks.has(row.date);
            const remarkEdited =
              !isNew && originalRemarks.get(row.date) !== (row.remark ?? "");
            const edited =
              e.column.dataField === "remark" ? isNew || remarkEdited : isNew;
            e.cellElement.classList.toggle("cell-state--edited", edited);
          }}
        >
          <Selection mode="single" />
          <Editing
            mode="cell"
            allowUpdating
            allowAdding={false}
            allowDeleting={false}
            useIcons={false}
            startEditAction="dblClick"
          />
          <Column
            dataField="date"
            caption="휴무일"
            alignment="center"
            // 시안 [1108] 6128:58893 — 휴무일 160, 비고가 나머지
            width={160}
            allowEditing={false}
          />
          <Column
            dataField="remark"
            caption="비고"
            alignment="center"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>
    </section>
  );
};
