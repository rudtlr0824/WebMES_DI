import "./styles.scss";
import DataGrid, {
  Column,
  GroupPanel,
  Grouping,
  Paging,
  Scrolling,
  Selection,
} from "devextreme-react/data-grid";
import { useMemo, useState } from "react";
import { useExportAsDocs } from "@/features/export-docs";
import { useFilter } from "@/features/filter/model/useFilter";
import { useLoginStatusList } from "@/entities/login-status/api";
import type { LoginStatus } from "@/entities/login-status/model";
import { PanelHeader } from "@/shared";
import { filterRowsBySearch } from "@/shared/utils";

type LoginStatusRow = LoginStatus & { rowKey: string };

/** 조회단 `검색` 이 거르는 칸 — 접속 · 종료 일시, 접속자 ID · 이름 */
const SEARCH_FIELDS = ["lginStDt", "lginEndDt", "lginUsrId", "lginUsrNm"] as const;

export const LoginStatusTable = ({ searchText = "" }: { searchText?: string }) => {
  const { values } = useFilter();
  const { data, isFetching } = useLoginStatusList({
    fm_dt: values.start ?? "",
    to_dt: values.end ?? "",
  });

  // 응답에 고유 키가 없어 index 기반 행 키를 부여 (행 선택/엑셀 내보내기용)
  const allRows = useMemo<LoginStatusRow[]>(
    () => (data?.data ?? []).map((row, i) => ({ ...row, rowKey: String(i) })),
    [data],
  );
  const rows = useMemo(
    () => filterRowsBySearch(allRows, searchText, SEARCH_FIELDS),
    [allRows, searchText],
  );

  const [selectedRow, setSelectedRow] = useState<string | null>(null);

  const { gridRef, handleContextMenuPreparing } = useExportAsDocs(selectedRow);

  return (
    <div className="login-status__table-wrapper panel">
      <PanelHeader
        title="로그인 현황"
        count={rows.length}
        // 시안 6304:63882 · 6315:65117 — 제목 `로그인 현황`, 오른쪽에 인쇄 아이콘
      />
      <DataGrid<LoginStatusRow>
        ref={gridRef}
        className="login-status__table grid--grouping"
        dataSource={rows}
        showBorders
        keyExpr="rowKey"
        showRowLines
        allowColumnResizing
        // 컬럼 그룹화: 헤더를 그룹 패널로 드래그하려면 재정렬이 켜져 있어야 한다
        allowColumnReordering
        showColumnLines
        // 조회 중에는 로딩 패널, 결과가 비면 한국어 안내 (기본은 영어 "No data")
        loadPanel={{ enabled: isFetching }}
        noDataText={isFetching ? "" : "데이터가 없습니다."}
        // 행이 많아도 패널 밖으로 넘치지 않고 그리드 안에서 스크롤한다
        height="100%"
        selectedRowKeys={selectedRow ? [selectedRow] : []}
        onRowClick={(e) => setSelectedRow(e.data.rowKey)}
        onContextMenuPreparing={handleContextMenuPreparing}
      >
        <Selection mode="single" />
        {/* 컬럼 그룹화 (2026-08-04 spec, Figma 6304:64243) — 그룹된 컬럼은
            그리드에서 빠지고 패널에 칩으로 표시된다 (DevExtreme 기본 동작) */}
        <GroupPanel visible />
        <Grouping contextMenuEnabled expandMode="rowClick" />
        {/* 페이지네이션 없이 한 목록에서 스크롤 (시스템분류 등과 동일) */}
        <Scrolling
          mode="standard"
          showScrollbar="always"
          useNative={true}
          preloadEnabled
        />
        <Paging enabled={false} />

        <Column dataField="lginStDt" caption="접속 일시" alignment="center" />
        <Column dataField="lginEndDt" caption="종료 일시" alignment="center" />
        {/* 시간은 숫자라 오른쪽 정렬 */}
        <Column dataField="lginMm" caption="총 시간(분)" alignment="right" />
        <Column dataField="lginUsrId" caption="접속자 ID" alignment="center" />
        {/* 접속자 명은 가운데 정렬 — cellRender 가 왼쪽으로 덮어쓰고 있었다 */}
        <Column dataField="lginUsrNm" caption="접속자 명" alignment="center" />
      </DataGrid>
    </div>
  );
};
