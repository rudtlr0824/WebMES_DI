import { useRef } from "react";
import {
  DataGrid,
  Column,
  Selection,
  type DataGridRef,
} from "devextreme-react/data-grid";
import { useQltJajuWorkList } from "@/entities/qlt-jaju/api/queries";
import { useFilter } from "@/features/filter/model/useFilter";
import { PanelHeader, numberColumn } from "@/shared";
import { useTabState } from "@/shared/hooks/useTabState";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import type { QltJajuWorkItem } from "@/entities/qlt-jaju/model/types";
import "./styles.scss";

type Props = {
  onRowClick?: (row: QltJajuWorkItem) => void;
};

type WorkRow = QltJajuWorkItem & { rowKey: string };

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

/**
 * 진행이력 초물 · 중물 · 종물 — `inspStsA/B/C` 의 `Y` 는 "그 단계를 검사했다"는 뜻이라
 * (합격 · 불합격이 아니다, 2026-10-26 실데이터) 마친 단계에 `완료` 만 보인다
 */
const STAGES = [
  { key: "inspStsA", caption: "초물" },
  { key: "inspStsB", caption: "중물" },
  { key: "inspStsC", caption: "종물" },
] as const;

const stageText = (status: string | null) => (status?.trim() === "Y" ? "완료" : "");

const StageCell = ({ value }: { value: string }) =>
  value ? <span className="work-process-list__stage-done">{value}</span> : null;

/**
 * [1706] 자주검사 — 상단 생산실적 · 재공품 목록 `GET /qlt/jaju/work/list`
 * (경식님 2026-10-23 명세: 검사이력 `jaju-his` 는 상단 용도가 아니다).
 * 날짜는 작업시작일자, `바코드` 는 작업지시번호 포함 검색(barcdVal).
 * 컬럼 순서 (유진선 2026-10-26): 순번 · 공정코드 · 공정명 · 품번 · 품명 · 규격 ·
 * 진행이력(초물 · 중물 · 종물) · 작업자 · 작업시작일자 · 수량 — 시안 6097:52103 처럼
 * 진행이력은 세 칸으로 나눈다.
 * 조회/검사 전용 — 마스터에 추가 기능은 없다 (유진선 2026-07-25).
 */
export const WorkProcessListTable = ({ onRowClick }: Props) => {
  const { values } = useFilter();
  // 다른 메뉴에 갔다 와도 고른 행이 남는다 (검수3 #29)
  const [selectedKeys, setSelectedKeys] = useTabState<string[]>("workRowKeys", []);

  const { data: workList, isFetching } = useQltJajuWorkList({
    fmDt: values.start ?? "",
    toDt: values.end ?? "",
    ...(values.search?.trim() ? { barcdVal: values.search.trim() } : {}),
  });

  // 같은 재공품이 여러 생산실적에 나오므로 작업지시 · 생산실적으로 키를 만든다
  const gridRows: WorkRow[] = (workList ?? []).map((row, index) => ({
    ...row,
    rowKey: `${row.prodOrdNo}|${row.prodOrdSeq}|${row.procLotNo ?? ""}|${row.routItmCd}|${index}`,
  }));

  const handleRowClick = (e: { data: WorkRow }) => {
    setSelectedKeys([e.data.rowKey]);
    onRowClick?.(e.data);
  };

  // 들어오면 첫 재공품을 골라 검사 항목을 바로 보여 준다 (검수3 #69).
  // 탭에 기억한 행이 있으면 그 행을 둔다
  const gridRef = useRef<DataGridRef>(null);
  useAutoSelectFirstRow(
    gridRows,
    selectedKeys.length > 0,
    (row) => {
      setSelectedKeys([row.rowKey]);
      onRowClick?.(row);
    },
    gridRef,
  );

  return (
    <div className="work-process-list panel">
      {/* VER.3 [1706] Figma 6097:52103 — 패널 제목 '재공품 리스트' */}
      <PanelHeader title="재공품 리스트" count={workList?.length ?? 0} />
      <div className="work-process-list__scroll">
        {isFetching && (
          <div className="work-process-list__loading">
            <div className="work-process-list__spinner" />
            <span>데이터를 불러오는 중입니다...</span>
          </div>
        )}
        <DataGrid
          className="work-process-list__grid"
          ref={gridRef}
          dataSource={gridRows}
          keyExpr="rowKey"
          selectedRowKeys={selectedKeys}
          showBorders
          showRowLines
          showColumnLines
          allowColumnResizing
          // 표가 패널 높이를 채우고 스스로 스크롤한다 — 예전에는 바깥 칸이 스크롤해 머리글이
          // 함께 밀려 올라가고, 패널이 낮으면 표 아래 선이 잘렸다 (하산 2026-11-02 PPT, 시안처럼)
          height="100%"
          onRowClick={handleRowClick}
        >
          <Selection mode="single" />
          <Column dataField="rn" caption="순번" alignment="center" width={60} />
          <Column dataField="routCd" caption="공정코드" alignment="center" width={100} />
          <Column dataField="routNm" caption="공정명" alignment="center" />
          <Column dataField="itmCd" caption="품번" alignment="center" />
          <Column dataField="itmNm" caption="품명" alignment="center" cellRender={LeftText} />
          <Column dataField="itmSzNm" caption="규격" alignment="center" cellRender={LeftText} />
          <Column
            caption="진행이력"
            alignment="center"
            cssClass="work-process-list__stage-band"
          >
            {STAGES.map(({ key, caption }) => (
              <Column
                key={key}
                caption={caption}
                alignment="center"
                width={80}
                calculateCellValue={(row: WorkRow) => stageText(row[key])}
                cellRender={StageCell}
              />
            ))}
          </Column>
          <Column dataField="makeUsrNm" caption="작업자" alignment="center" />
          <Column
            dataField="makeDt"
            caption="작업시작일자"
            alignment="center"
            calculateCellValue={(row: WorkRow) => (row.makeDt ?? "").slice(0, 10)}
          />
          <Column dataField="itmQty" caption="수량" width={100} {...numberColumn("quantity")} />
        </DataGrid>
      </div>
    </div>
  );
};
