import { useEffect, useMemo, useState } from "react";
import {
  DataGrid,
  Column,
  GroupPanel,
  Grouping,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, Select, numberColumn } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useSysCodeByClass } from "@/entities/sys-code";
import { useSysUserList } from "@/entities/sys-user";
import {
  RETURN_STATUS_FILTER,
  ReturnStatusBadge,
  isReturnStatus,
  useSalesReturnStatusList,
} from "@/entities/sales-return";
import { matchesSearch, toReturnStatusRow, type ReturnStatusRow } from "./model/map";
import { useTabState } from "@/shared/hooks/useTabState";
import "../order-status/styles.scss";
import "./styles.scss";

/** 입고창고 이름 — 자재 화면들과 같은 창고 분류 (100 본사창고 …) */
const WAREHOUSE_CLSS_TP_CD = "L-100";

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

const StatusCell = ({ data }: { data: ReturnStatusRow }) => (
  <ReturnStatusBadge status={data.rtnSt} name={data.rtnStNm} />
);

/**
 * [1303] 반품현황 — 시안 7347:44220 (유진선 2026-10-22 컬럼 추가),
 * `GET /inaud/sal/return/status/list` (노션 [영업관리 신규메뉴 개발 확인건] 6. 반품현황).
 * 조회 전용 — 반품등록관리에서 신청하고 반품승인관리에서 처리한 반품 상세를 한 줄씩 본다.
 * 반품일자 · 반품상태는 `검색` 을 눌러야 걸리고, `검색` 칸 글자는 받은 목록을 바로 거른다.
 */
export const ReturnStatus = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [selectedId, setSelectedId] = useTabState<string | null>("selectedId", null);
  const [searchText, setSearchText] = useState("");
  const [status, setStatus] = useTabState("status", "");
  const [appliedStatus, setAppliedStatus] = useTabState("appliedStatus", "");
  const filterValues = useFilter((s) => s.values);
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs(selectedId);

  const listQuery = useSalesReturnStatusList({
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
    ...(isReturnStatus(appliedStatus) ? { rtnSt: appliedStatus } : {}),
  });

  // 코드 · ID 를 이름으로
  const warehouseQuery = useSysCodeByClass(WAREHOUSE_CLSS_TP_CD);
  const usersQuery = useSysUserList();
  const names = useMemo(
    () => ({
      warehouse: new Map(
        (warehouseQuery.data ?? []).map((code) => [code.clssCd, code.clssDesc.trim()]),
      ),
      // 사용자 목록의 이름은 `SY 시스템관리자` 처럼 ID 를 앞에 붙여 온다 — 이름만 쓴다
      user: new Map(
        (usersQuery.data ?? [])
          .filter((u) => u.usrId && u.usrN1stNm)
          .map((u) => {
            const id = String(u.usrId);
            const name = u.usrN1stNm.startsWith(`${id} `)
              ? u.usrN1stNm.slice(id.length + 1)
              : u.usrN1stNm;
            return [id, name.trim() || id];
          }),
      ),
    }),
    [warehouseQuery.data, usersQuery.data],
  );

  const allRows = useMemo(
    () => (listQuery.data ?? []).map((item) => toReturnStatusRow(item, names)),
    [listQuery.data, names],
  );
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return term ? allRows.filter((row) => matchesSearch(row, term)) : allRows;
  }, [allRows, searchText]);

  useEffect(() => {
    if (listQuery.isError) {
      toast.error(
        extractApiErrorMessage(listQuery.error, "반품현황을 불러오지 못했습니다."),
      );
    }
  }, [listQuery.isError, listQuery.error]);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (listQuery.isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, listQuery.isFetching]);

  // VER.3: 인쇄를 공통 리본으로 이전
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      {/* 조회단 (시안 7347:44220): 윗줄 `반품일자` [123 ~ 123] · `반품상태` [160],
          아랫줄 `검색` [270] */}
      <FilterGroup
        mainLabel="반품일자"
        onSearchChange={setSearchText}
        onSearchClick={() => setAppliedStatus(status)}
      >
        <div className="bom-registration__filter return-status-filter__field">
          <div className="bom-select__wrapper">
            <span className="bom-select__label">반품상태</span>
            <Select
              className="bom-filter__select return-status-filter__select"
              data={RETURN_STATUS_FILTER}
              value={status}
              onChange={setStatus}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container order-status__page">
        <div className="return-status__panel panel">
          {/* 리스트 헤더 — 시안 제목 `반품 등록 내역` | 전체 N건 + 인쇄 */}
          <PanelHeader title="반품 등록 내역" count={rows.length} />
          <DataGrid
            className="grid--grouping return-status-grid"
            ref={gridRef}
            dataSource={rows}
            showBorders
            keyExpr="id"
            showRowLines
            showColumnLines
            selectedRowKeys={selectedId ? [selectedId] : []}
            onRowClick={(e) => e.rowType === "data" && setSelectedId(e.data.id)}
            allowColumnResizing
            columnAutoWidth={false}
            onContextMenuPreparing={handleContextMenuPreparing}
          >
            {/* 컬럼 그룹화 (2026-08-04 spec, [1002] 로그인현황과 동일) */}
            <GroupPanel visible />
            <Grouping contextMenuEnabled expandMode="rowClick" />
            <Scrolling mode="standard" showScrollbar="always" useNative />
            <Paging enabled={false} />
            {/* 폭 — 시안 7347:44220 은 손잡이 20 · 순번 50 · 단가 · 금액 100 · 반품사유 · 비고 150 에
                나머지를 90.5 로 채웠는데, 실제 값(QC261021-0002 · 2026-10-21 18:54:32)과
                머리글(글자 + 헤더 필터 · 정렬 자리 32)이 그 폭에 들어가지 않아 `반품번…` 으로 잘렸다.
                값이 다 보이는 폭으로 두고, 넘치면 시안처럼 가로 스크롤한다 */}
            <Column
              name="row-handle"
              caption=""
              width={20}
              cssClass="return-status__row-handle"
              allowResizing={false}
              allowGrouping={false}
              cellRender={() => null}
            />
            <Column dataField="rn" caption="순번" alignment="center" width={50} allowGrouping={false} />
            <Column dataField="rtnNo" caption="반품번호" alignment="center" width={130} />
            <Column dataField="rtnDt" caption="반품일자" alignment="center" width={100} />
            <Column dataField="orgInsrlNo" caption="원출고번호" alignment="center" width={120} />
            <Column dataField="slRlseNo" caption="수주번호" alignment="center" width={120} />
            <Column dataField="coNm" caption="거래처" alignment="center" minWidth={120} cellRender={LeftText} />
            <Column dataField="itmCd" caption="품번" alignment="center" width={110} />
            <Column dataField="itmNm" caption="품명" alignment="center" minWidth={140} cellRender={LeftText} />
            <Column dataField="itmSzNm" caption="규격" alignment="center" minWidth={130} cellRender={LeftText} />
            <Column dataField="rtnQty" caption="반품수량" width={96} {...numberColumn("quantity")} />
            <Column dataField="rtnPrc" caption="단가" width={100} {...numberColumn("price")} />
            <Column dataField="rtnAmt" caption="금액" width={100} {...numberColumn("amount")} />
            <Column
              dataField="rtnStNm"
              caption="반품상태"
              alignment="center"
              width={96}
              cssClass="return-status__state"
              cellRender={StatusCell}
            />
            <Column dataField="rtnInaudNo" caption="입고번호" alignment="center" width={120} />
            <Column dataField="rtnLoc" caption="입고창고" alignment="center" width={100} />
            <Column dataField="aprvUsr" caption="승인담당자" alignment="center" width={110} />
            <Column dataField="aprvDt" caption="승인일시" alignment="center" width={150} />
            <Column dataField="rtnRsn" caption="반품사유" alignment="center" width={150} cellRender={LeftText} />
            <Column dataField="rtnRmk" caption="비고" alignment="center" width={150} cellRender={LeftText} />
          </DataGrid>
        </div>
      </main>
    </div>
  );
};
