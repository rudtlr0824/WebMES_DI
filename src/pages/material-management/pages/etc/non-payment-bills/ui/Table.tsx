import { useEffect, useMemo } from "react";
import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
} from "devextreme-react/data-grid";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { toSysUserNames, useSysUserList } from "@/entities/sys-user";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useRequestStatusQuery } from "../api";
import { mapRequestStatusToRow } from "../model/map";
import type { RequestStatusRow } from "../model/types";

/** 검색어는 화면에서 거른다 — 현황 API 는 기간만 받는다 (명세 3-1) */
function rowMatchesSearch(row: RequestStatusRow, term: string): boolean {
  if (!term) return true;
  return [
    row.requestNo,
    row.issueNo,
    row.category,
    row.itemCode,
    row.itemName,
    row.spec,
    row.reason,
    row.department,
    row.requester,
    row.remark,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

const leftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

type NonPaymentBillsTableProps = {
  /** 청구등록일자 기간 — 비우면 전체 기간 */
  fmDt: string;
  toDt: string;
  /** 시작일이 종료일보다 늦으면 조회하지 않는다 */
  enabled: boolean;
  /** 조회단 `검색` — 화면에서 거른다. 비우면 원래 목록 */
  searchText?: string;
};

/**
 * [1615] 자재청구 현황 — `GET /comm/item/request/status` (조회 전용).
 * 청구상세마다 불출 회차별로 한 줄씩, 불출 전 청구상세도 한 줄로 보인다.
 * 같은 청구상세가 여러 번 불출되면 청구수량·잔량이 줄마다 반복된다 (명세 6).
 */
export const NonPaymentBillsTable = ({
  fmDt,
  toDt,
  enabled,
  searchText = "",
}: NonPaymentBillsTableProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const listQuery = useRequestStatusQuery({ fmDt, toDt }, enabled);
  // 요청부서·요청자는 ID 로 온다 — 이름은 `/sys/user` 에서 찾는다
  const usersQuery = useSysUserList();

  const rows = useMemo(() => {
    const names = toSysUserNames(usersQuery.data);
    const term = searchText.trim().toLowerCase();
    return (listQuery.data ?? [])
      .map((item, index) => mapRequestStatusToRow(item, index, names))
      .filter((row) => rowMatchesSearch(row, term));
  }, [listQuery.data, usersQuery.data, searchText]);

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
    toast.error(
      extractApiErrorMessage(error, "자재청구 현황을 불러오지 못했습니다."),
    );
  }, [listQuery.error]);

  return (
    <div className="panel">
      {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄 */}
      <PanelHeader title="자재청구 현황 목록" count={rows.length} />
      <div className="table-wrapper">
        <DataGrid
          className="grid--grouping"
          height="100%"
          ref={gridRef}
          keyExpr="id"
          dataSource={rows}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          {/* 컬럼 그룹화 (2026-08-04 spec, [1002] 로그인현황과 동일) */}
          <GroupPanel visible />
          <Grouping contextMenuEnabled expandMode="rowClick" />
          {/* 시안 7470:81109 — 순번 두 개와 수량 세 개는 80 고정,
              나머지는 남는 폭을 똑같이 나눈다. 80 칸은 머리글 필터를 끈다 —
              가운데 맞춤용 아이콘 자리(양쪽 16)를 빼면 글자 칸이 29 라
              `청구순번` 이 `청...` 으로 잘렸다 (시안 머리글에는 아이콘이 없다) */}
          <Column
            caption="청구일자"
            dataField="requestDate"
            alignment="center"
          />
          <Column caption="청구번호" dataField="requestNo" alignment="center" />
          <Column
            caption="청구순번"
            dataField="requestSeq"
            alignment="center"
            width={80}
            allowHeaderFiltering={false}
          />
          <Column caption="불출번호" dataField="issueNo" alignment="center" />
          <Column
            caption="불출순번"
            dataField="issueSeq"
            alignment="center"
            width={80}
            allowHeaderFiltering={false}
          />
          <Column caption="분류" dataField="category" alignment="center" />
          <Column caption="품번" dataField="itemCode" alignment="center" />
          <Column
            caption="품명"
            dataField="itemName"
            alignment="center"
            cellRender={leftCell}
          />
          <Column
            caption="규격"
            dataField="spec"
            alignment="center"
            cellRender={leftCell}
          />
          <Column
            caption="청구수량"
            dataField="requestQty"
            width={80}
            allowHeaderFiltering={false}
            {...numberColumn("quantity")}
          />
          <Column
            caption="불출수량"
            dataField="issueQty"
            width={80}
            allowHeaderFiltering={false}
            {...numberColumn("quantity")}
          />
          <Column
            caption="잔량"
            dataField="remainQty"
            width={80}
            allowHeaderFiltering={false}
            {...numberColumn("quantity")}
          />
          <Column
            caption="청구사유"
            dataField="reason"
            alignment="center"
            cellRender={leftCell}
          />
          <Column
            caption="요청부서"
            dataField="department"
            alignment="center"
          />
          <Column caption="요청자" dataField="requester" alignment="center" />
          <Column
            caption="청구비고"
            dataField="remark"
            alignment="center"
            cellRender={leftCell}
          />
        </DataGrid>
      </div>
    </div>
  );
};
