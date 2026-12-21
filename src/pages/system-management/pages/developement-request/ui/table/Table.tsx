import "./table.scss";
import {
  DataGrid,
  Column,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useCreateDevelopmentStore } from "@/features/development/create";
import { useUpdateDevelopmentStore } from "@/features/development/update/model";
import { useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useExportAsDocs } from "@/features/export-docs";
import {
  useRequestList,
  useUpdateRequest,
} from "@/entities/request/api/queries";
import { getRequestDetail } from "@/entities/request/api/api.service";
import { queryKeys } from "@/entities/request/api/query-keys";
import type { Request } from "@/entities/request/model/types";
import { useFilter } from "@/features/filter/model/useFilter";
import { PanelHeader } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useReselectOnConditionChange } from "@/shared/hooks/useReselectOnConditionChange";
import { getUnsavedChangesSnapshot } from "@/shared/hooks/useUnsavedChangesRegistration";
import { StatusCell } from "./StatusCell";
import { requestStatusName } from "./request-status";

/**
 * 상태 칸 값 — 머리글 필터·검색이 화면 이름(신규 · 진행중 · 완료)을 쓰게 한다.
 * 모듈 함수로 둔다: 렌더마다 새 함수를 주면 DevExtreme 이 열을 다시 만들어
 * 상태 칸이 새로 그려지고, 열어 둔 상태 목록이 바로 닫혔다
 */
const statusLabel = (data: Request) =>
  requestStatusName(data.ntcStsCd, data.ntcStsNm);

/** 조회단 `검색` — 순번 · 상태(화면 이름) · 제목 · 작성일 가운데 하나라도 검색어를 품으면 남긴다 */
const matchesSearch = (row: Request, term: string) =>
  [row.rn, statusLabel(row), row.titDesc, row.creDt].some((value) =>
    String(value ?? "")
      .toLowerCase()
      .includes(term),
  );

export const DevelopmentRequestTable = ({ searchText = "" }: { searchText?: string }) => {
  const { isCreateDevelopmentOpen, setIsCreateDevelopmentOpen } =
    useCreateDevelopmentStore();
  const { setSelectedDevelopment, selectedDevelopment } =
    useUpdateDevelopmentStore();
  const { gridRef, handleContextMenuPreparing } =
    useExportAsDocs(selectedDevelopment);
  const { values: filterValues } = useFilter();

  const listParams = {
    fm_dt: filterValues.start ?? undefined,
    to_dt: filterValues.end ?? undefined,
  };
  const { data: requestData = [], isFetching } = useRequestList(listParams);
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return term ? requestData.filter((row) => matchesSearch(row, term)) : requestData;
  }, [requestData, searchText]);

  /**
   * 상태 바꾸기 — 목록에서 고르면 바로 저장한다 (2026-10-13 결정).
   * `PUT /sys/request/{ntc_no}` 는 제목·내용이 필수라, 목록에 없는 내용은 상세에서 받아 함께 보낸다.
   */
  const qc = useQueryClient();
  const updateRequest = useUpdateRequest();
  const changeStatus = async (row: Request, ntcStsCd: string) => {
    try {
      const detail = await qc.fetchQuery({
        queryKey: queryKeys.detail(row.ntcNo),
        queryFn: () => getRequestDetail(row.ntcNo),
      });
      await updateRequest.mutateAsync({
        ntcNo: row.ntcNo,
        titDesc: row.titDesc,
        subjDesc: detail.data?.subjDesc ?? "",
        ntcStsCd,
      });
      toast.success("상태가 변경되었습니다.");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "상태 변경에 실패했습니다."));
    }
  };

  // 선택된 요청(행 클릭·저장 직후)이 바뀌면 그 행까지 스크롤한다 —
  // 답변 저장 뒤 재조회로 목록이 다시 그려져도 같은 행을 보여 준다
  const { focusRow, onContentReady } = useGridRowFocus(gridRef);
  useEffect(() => {
    if (selectedDevelopment?.ntcNo != null) focusRow(selectedDevelopment.ntcNo);
  }, [selectedDevelopment, focusRow]);
  // 들어오면 첫 요청을 골라 상세를 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(
    rows,
    selectedDevelopment != null || isCreateDevelopmentOpen,
    setSelectedDevelopment,
    gridRef,
  );
  // 기간 · 검색어를 바꿨는데 고른 요청이 목록에 없으면 첫 요청을 고른다 (비면 상세를 비운다).
  // 예전에는 목록에서 빠진 요청이 오른쪽 상세에 그대로 남았다.
  // 새 요청을 쓰는 중이거나 상세 · 답변에 저장하지 않은 내용이 있으면 바꾸지 않는다
  useReselectOnConditionChange({
    conditionKey: `${listParams.fm_dt ?? ""}|${listParams.to_dt ?? ""}|${searchText.trim().toLowerCase()}`,
    isFetching,
    rows,
    hasSelection: selectedDevelopment != null,
    isSelected: (row) => row.ntcNo === selectedDevelopment?.ntcNo,
    isBlocked: () => isCreateDevelopmentOpen || getUnsavedChangesSnapshot().hasDirty,
    onSelect: setSelectedDevelopment,
    onClear: () => setSelectedDevelopment(null),
  });

  return (
    <div className="development__table-wrapper panel">
      {/* 마스터 리스트라 헤더에 인쇄 (유진선 2026-08-05: 제목 | 전체 N건 + 인쇄) */}
      <PanelHeader title="개발요청 목록" count={rows.length} />
      <div className="development__table-scroll">
        <DataGrid
          className="development__table"
          height="100%"
          ref={gridRef}
          dataSource={rows}
          showBorders
          keyExpr="ntcNo"
          onContentReady={onContentReady}
          showRowLines
          allowColumnResizing
          selectedRowKeys={
            selectedDevelopment?.ntcNo != null
              ? [selectedDevelopment.ntcNo]
              : []
          }
          showColumnLines
          onRowClick={(e) => {
            setIsCreateDevelopmentOpen(false);
            setSelectedDevelopment(e.data);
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
          {/* 시안 7026:73133 — 순번 80 · 상태 100 · 제목 · 작성일 100.
              폭은 그 비율에 가깝게 %로 준다 — 고정 폭이면 목록 패널을 넓히거나 좁힐 때 제목
              칸만 변했다 (하산 2026-11-18 수정사항 2쪽: 모든 칸이 함께 변해야 한다).
              글자에 필요한 폭은 상태 71 · 작성일 93 이라, 1512 화면의 기본 배치(목록 537)에서도
              잘리지 않는다 (75 · 97). 1920 기본 배치(목록 692)에서는 83 · 97 · 388 · 125.
              `minWidth` 는 함께 쓰지 않는다 ([1000] 공지사항과 같은 이유) */}
          <Column dataField="rn" caption="순번" alignment="center" width="12%" />
          <Column
            dataField="ntcStsNm"
            caption="상태"
            alignment="center"
            width="14%"
            cssClass="request-status-col"
            // 머리글 필터·검색도 화면 이름(신규 · 진행중 · 완료)으로 — 서버 이름은 `신청접수`
            calculateCellValue={statusLabel}
            // 예전에는 코드(`ntcStsCd`, 예: R)를 그대로 보였다 — 이름(`ntcStsNm`)을 보이고 코드로 바꾼다
            cellRender={({ data }: { data: Request }) => (
              <StatusCell
                name={data.ntcStsNm}
                code={data.ntcStsCd}
                disabled={updateRequest.isPending}
                onChange={(code) => void changeStatus(data, code)}
              />
            )}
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
            caption="작성일"
            alignment="center"
            width="18%"
          />
        </DataGrid>
      </div>
    </div>
  );
};
