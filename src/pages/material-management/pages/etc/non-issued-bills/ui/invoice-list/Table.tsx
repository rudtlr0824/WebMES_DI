import { useEffect, useMemo } from "react";
import { DataGrid, Column, Selection } from "devextreme-react/data-grid";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { toSysUserNames, useSysUserList } from "@/entities/sys-user";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { PanelHeader } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useIssueMasterQuery } from "../../api";
import { toIssueRequestRow } from "../../model/map";
import type { IssueRequestRow } from "../../model/types";
import "./styles.scss";

/** 검색어는 화면에서 거른다 — 서버 검색은 ID 로만 찾아 이름이 걸리지 않는다 */
function rowMatchesSearch(row: IssueRequestRow, term: string): boolean {
  if (!term) return true;
  return [row.requestDate, row.requestNo, row.department, row.requester, row.status]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

type InvoiceListProps = {
  /** 청구등록일자 기간 — 비우면 전체 기간 */
  fmDt: string;
  toDt: string;
  /** 시작일이 종료일보다 늦으면 조회하지 않는다 */
  enabled: boolean;
  /** 조회단 `검색` — 화면에서 거른다. 비우면 원래 목록 */
  searchText?: string;
  selectedKey: string | null;
  /** 바뀌지 않는 함수로 넘긴다 — 목록이 다시 올 때마다 고른 청구서를 확인한다 */
  onSelect: (row: IssueRequestRow | null) => void;
};

/** [1616] 왼쪽 — 청구서 목록 (`GET /comm/item/out`) */
export const InvoiceList = ({
  fmDt,
  toDt,
  enabled,
  searchText = "",
  selectedKey,
  onSelect,
}: InvoiceListProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useIssueMasterQuery({ fmDt, toDt }, enabled);
  // 요청부서·요청자는 ID 로 온다 — 이름은 `/sys/user` 에서 찾는다
  const usersQuery = useSysUserList();

  const allRows = useMemo(() => {
    const names = toSysUserNames(usersQuery.data);
    return (listQuery.data ?? []).map((item, index) =>
      toIssueRequestRow(item, index, names),
    );
  }, [listQuery.data, usersQuery.data]);

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return allRows.filter((row) => rowMatchesSearch(row, term));
  }, [allRows, searchText]);
  // 들어오면 첫 청구서를 골라 불출 대상을 바로 보여 준다 (검수3 #69)
  useAutoSelectFirstRow(rows, Boolean(selectedKey), onSelect, gridRef);

  // 기간을 바꿔 고른 청구서가 목록에서 빠지면 오른쪽도 비운다
  useEffect(() => {
    if (!selectedKey || !listQuery.isSuccess) return;
    if (!listQuery.data.some((item) => item.rqstItmNo === selectedKey)) {
      onSelect(null);
    }
  }, [listQuery.data, listQuery.isSuccess, selectedKey, onSelect]);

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

  // 5xx 조회 실패는 apiClient 가 이미 알린다 — 400(날짜 범위 등)·422 만 여기서
  useEffect(() => {
    const error = listQuery.error;
    if (!error) return;
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status && status >= 500) return;
    toast.error(extractApiErrorMessage(error, "청구서 목록을 불러오지 못했습니다."));
  }, [listQuery.error]);

  return (
    <div className="invoice-list-issued panel">
      {/* VER.3 [1616]: 출고불출내역은 리본으로 이동 */}
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
          (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
      <PanelHeader title="청구서 목록" count={rows.length} />
      <div className="invoice-list-issued__grid-wrapper">
        <DataGrid
          className="invoice-list-issued__grid"
          ref={gridRef}
          height="100%"
          keyExpr="id"
          dataSource={rows}
          selectedRowKeys={selectedKey ? [selectedKey] : []}
          onRowClick={(e) => {
            const row = e.data as IssueRequestRow | undefined;
            if (row?.id && row.id !== selectedKey) onSelect(row);
          }}
          showBorders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Selection mode="single" />
          {/* 시안 7470:80631 — 순번 50 · 날짜 · 청구서번호 · 요청부서. 요청자 · 청구품목수 ·
              출고품목수 · 출고상태는 명세 3-2 에만 있어 뒤에 붙인다. 폭은 1920 에서 목록 폭
              694 안에 들어가도록 글자를 재서 정했다 (머리글 필터 아이콘 자리 양쪽 16 포함).
              건수·상태 칸은 머리글 필터를 끈다 — 다섯 글자 머리글이 70 에서 잘린다 */}
          <Column
            caption="순번"
            dataField="turn"
            alignment="center"
            width={50}
          />
          <Column
            caption="날짜"
            dataField="requestDate"
            alignment="center"
            minWidth={94}
          />
          {/* `DO261028-0001` 은 글자만 105 — 120 에서 `DO261028-00...` 으로 잘렸다 */}
          <Column
            caption="청구서번호"
            dataField="requestNo"
            alignment="center"
            minWidth={122}
          />
          <Column
            caption="요청부서"
            dataField="department"
            alignment="center"
            minWidth={90}
          />
          <Column
            caption="요청자"
            dataField="requester"
            alignment="center"
            minWidth={90}
          />
          <Column
            caption="청구품목수"
            dataField="itemCount"
            alignment="center"
            width={70}
            allowHeaderFiltering={false}
          />
          <Column
            caption="출고품목수"
            dataField="issuedItemCount"
            alignment="center"
            width={70}
            allowHeaderFiltering={false}
          />
          <Column
            caption="출고상태"
            dataField="status"
            alignment="center"
            width={70}
            allowHeaderFiltering={false}
          />
        </DataGrid>
      </div>
    </div>
  );
};
