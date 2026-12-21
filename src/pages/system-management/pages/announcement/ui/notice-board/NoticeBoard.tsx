import "./styles.scss";
import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { PanelHeader } from "@/shared";
import { useNoticeBoard } from "@/features/announcement/board";
import { useExportAsDocs } from "@/features/export-docs";
import { useNoticeList } from "@/entities/notice/api/queries";
import { useFilter } from "@/features/filter/model/useFilter";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useEffect, useMemo } from "react";

type NoticeBoardProps = {
  /** 리본 `검색` 칸 — 제목 · 날짜에 들어 있는 글자로 거른다. 비우면 전체 */
  searchText?: string;
};

export const NoticeBoard = ({ searchText = "" }: NoticeBoardProps) => {
  const { ntcCd, title, useCreateStore, useUpdateStore } = useNoticeBoard();
  const { isCreateNoticeOpen, setIsCreateNoticeOpen } = useCreateStore();
  const { setSelectedNotice, selectedNotice } = useUpdateStore();
  const { gridRef, handleContextMenuPreparing } =
    useExportAsDocs(selectedNotice);
  const { values: filterValues } = useFilter();

  const listParams = {
    fm_dt: filterValues.start ?? undefined,
    to_dt: filterValues.end ?? undefined,
    ntcCd,
  };
  const { data: allNotices = [] } = useNoticeList(listParams);
  const noticeData = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    if (!term) return allNotices;
    return allNotices.filter((row) =>
      [row.titDesc, row.creDt].some((value) => (value ?? "").toLowerCase().includes(term)),
    );
  }, [allNotices, searchText]);

  // 선택된 공지(행 클릭·저장 직후)가 바뀌면 그 행까지 스크롤한다 —
  // 수정 저장 뒤 재조회로 목록이 다시 그려져도 같은 행을 보여 준다
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);
  useEffect(() => {
    if (selectedNotice?.ntcNo != null) focusRow(selectedNotice.ntcNo);
  }, [selectedNotice, focusRow]);
  // 들어오면 첫 글을 골라 내용을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(
    noticeData,
    selectedNotice != null || isCreateNoticeOpen,
    setSelectedNotice,
    gridRef,
  );

  return (
    <div className="notice-grid">
      <div className="notice__table-wrapper panel">
        {/* 마스터 리스트라 헤더에 인쇄 (유진선 2026-08-05: 제목 | 전체 N건 + 인쇄) */}
        <PanelHeader title={title} count={noticeData?.length ?? 0} />
        <div className="notice__table-scroll">
          <DataGrid
            className="notice__table"
            height="100%"
            ref={gridRef}
            dataSource={noticeData}
            showBorders
            keyExpr="ntcNo"
            onContentReady={onContentReady}
            showRowLines
            allowColumnResizing
            selectedRowKeys={
              selectedNotice?.ntcNo != null ? [selectedNotice.ntcNo] : []
            }
            showColumnLines
            onRowClick={(e) => {
              setIsCreateNoticeOpen(false);
              setSelectedNotice(e.data);
            }}
            onContextMenuPreparing={handleContextMenuPreparing}
          >
            {/* 페이지네이션 없이 목록 안에서 스크롤 ([1002] 로그인현황과 동일) */}
            <Scrolling
              mode="standard"
              showScrollbar="always"
              useNative={true}
              preloadEnabled
            />
            <Paging enabled={false} />
            {/* 폭은 비율로 준다 — 고정 폭(순번 80 · 날짜 100)이면 목록 패널을 넓히거나 좁힐 때
                제목 칸만 변했다 (하산 2026-11-18 수정사항 1쪽: 모든 칸이 함께 변해야 한다).
                날짜 칸은 글자에 94px 이 필요하다 — 18% 면 1512 화면의 기본 배치(목록 537)에서도
                잘리지 않는다. 1920 기본 배치(목록 692)에서는 83 · 484 · 125.
                `minWidth` 는 함께 쓰지 않는다 — 처음 그릴 때 최소 폭에 걸린 칸이 px 로 굳어
                그 뒤로는 패널을 넓혀도 변하지 않았다 */}
            <Column
              dataField="rn"
              caption="순번"
              alignment="center"
              width="12%"
            />
            <Column
              dataField="titDesc"
              caption="제목"
              alignment="center"
              cellRender={({ value }) => (
                <div className="custom-table-cell left">{value}</div>
              )}
            />
            <Column
              dataField="creDt"
              caption="날짜"
              alignment="center"
              width="18%"
            />
          </DataGrid>
        </div>
      </div>
    </div>
  );
};
