import { useEffect, useMemo } from "react";
import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { PanelHeader } from "@/shared";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useComboList } from "@/entities/combo/api";
import { useDwgItmMstList } from "@/entities/dwg";

/** 위 품목 목록 한 줄 */
export type ItemRow = {
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
  /** 구분 — 품목분류 코드(L-001) · 이름 */
  groupCd: string;
  groupNm: string;
};

type ItemListProps = {
  /** 조회단 `구분` — 품목분류 코드(L-001). 비우면 전체 */
  groupCd?: string;
  /** 리본 `검색` 칸 — 구분 · 품번 · 품명 · 규격에 들어 있는 글자로 거른다. 비우면 전체 */
  searchText?: string;
  selectedKey?: string | null;
  onSelect?: (row: ItemRow) => void;
};

const renderLeftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);
const SINGLE_SELECTION = { mode: "single" } as const;

/**
 * [1802] 품목도면관리 위 목록 — `GET /dwg/itm/mst/list` (경식님 2026-10-23 노션 답변).
 * 품목을 고르면 아래에 그 품목의 제품도면 · 작업표준서 이력이 나온다.
 *
 * 구분은 이 API 로 거르지 않는다 — 2026-11-05 확인: `itm_grp_clss_cd` 를 주면 75초 뒤 500
 * (한 번은 503), 응답의 `gbn` · `n1st_itm_grp_nm` 은 모두 비어 있다. 그래서 목록은 한 번에
 * 받고, 구분은 품목 콤보(`GET /cd/itm-call`)의 품목분류로 채워 화면에서 거른다.
 */
export const ItemList = ({
  groupCd = "",
  searchText = "",
  selectedKey = null,
  onSelect,
}: ItemListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useDwgItmMstList("");
  const comboQuery = useComboList();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isFetching]);

  const groupByItem = useMemo(
    () => new Map((comboQuery.data ?? []).map((c) => [c.itmCd, c])),
    [comboQuery.data],
  );

  const allRows = useMemo<ItemRow[]>(
    () =>
      (listQuery.data ?? [])
        .filter((item) => item.itm_cd)
        .map((item) => {
          const itmCd = item.itm_cd ?? "";
          const combo = groupByItem.get(itmCd);
          return {
            itmCd,
            itmNm: item.itm_nm ?? combo?.itmNm ?? "",
            itmSzNm: item.itm_sz_nm ?? combo?.itmSzNm ?? "",
            groupCd: combo?.itmGrpClssCd ?? "",
            groupNm: item.gbn ?? combo?.clssDesc ?? "",
          };
        }),
    [listQuery.data, groupByItem],
  );

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return allRows
      .filter((row) => !groupCd || row.groupCd === groupCd)
      .filter(
        (row) =>
          !term ||
          [row.groupNm, row.itmCd, row.itmNm, row.itmSzNm]
            .join(" ")
            .toLowerCase()
            .includes(term),
      );
  }, [allRows, groupCd, searchText]);
  const selectedRowKeys = useMemo(
    () => (selectedKey ? [selectedKey] : []),
    [selectedKey],
  );
  // 들어오면 첫 품목을 골라 제품도면 · 작업표준서 이력을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedKey), onSelect, gridRef);

  return (
    <div className="item-list panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄.
          제목은 시안 [1802] 6100:54440 `문서목록` */}
      <PanelHeader title="문서목록" count={rows.length} />
      <div className="item-list__scroll">
        <DataGrid
          className="item-list__grid"
          height="100%"
          ref={gridRef}
          dataSource={rows}
          keyExpr="itmCd"
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          selection={SINGLE_SELECTION}
          selectedRowKeys={selectedRowKeys}
          onRowClick={(e) => {
            const row = e.data as ItemRow | undefined;
            if (e.rowType === "data" && row) onSelect?.(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Scrolling
            mode="standard"
            showScrollbar="always"
            useNative={true}
            preloadEnabled
          />
          <Paging enabled={false} />
          {/* 칸 폭 — 시안 6100:54451: 순번 80 · 구분 300 · 나머지는 나눠 쓴다.
              시안은 구분이 맨 앞이지만 순번을 앞에 둔다 (2026-09-08 cd92b2b2) */}
          <Column
            caption="순번"
            alignment="center"
            width={80}
            cellRender={renderTurnCell}
          />
          <Column caption="구분" dataField="groupNm" alignment="center" width={300} />
          <Column caption="품번" dataField="itmCd" alignment="center" />
          <Column
            caption="품명"
            dataField="itmNm"
            alignment="center"
            cellRender={renderLeftCell}
          />
          <Column
            caption="규격"
            dataField="itmSzNm"
            alignment="center"
            cellRender={renderLeftCell}
          />
        </DataGrid>
      </div>
    </div>
  );
};

/** 순번은 거른 뒤 화면 순서 */
const renderTurnCell = ({ rowIndex }: { rowIndex: number }) => <span>{rowIndex + 1}</span>;
