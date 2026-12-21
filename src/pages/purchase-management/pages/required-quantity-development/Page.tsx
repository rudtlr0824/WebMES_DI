import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { CodeSelectBox, ResizableLayout } from "@/shared";
import type { CodeSelectBoxHandle } from "@/shared";
import { toCodeOptions } from "@/shared/utils/code-options";
import { filterRowsBySearch } from "@/shared/utils";
import { useRegisterRibbon } from "@/features/ribbon";
import {
  type MtrlMrpCalcPayload,
  useMtrlCalcDtlListQuery,
  useMtrlCalcMstListQuery,
  useMtrlMrpCalcMutation,
  useSlMstListQuery,
} from "./api";
import { mapMstItemToRow } from "./model/map";
import type { OrderListRow } from "./model/types";
import { OrderList } from "./ui/order-list/OrderList";
import { MaterialRequirement } from "./ui/material-requirement/MaterialRequirement";
import "./styles.scss";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabState } from "@/shared/hooks/useTabState";

/** 수주 목록 행 id 는 `수주번호::순번` */
const splitRowId = (id: string) => {
  const [slRlseNo, seq] = id.split("::");
  return { slRlseNo, seq: Number(seq) };
};

/** 계산 요청 — 같은 행의 품번·수량·수주번호·순번을 그대로 쓴다 (백엔드 C1) */
const toCalcPayload = (row: OrderListRow): MtrlMrpCalcPayload => {
  const { slRlseNo, seq } = splitRowId(row.id);
  return {
    gitnbr: row.productNumber,
    gnqty: row.quantity,
    order_no: slRlseNo,
    order_seq: seq,
  };
};

export const RequiredQuantityDevelopment = () => {
  // 마스터(수주 목록)에서 행을 골라야 "소요량 계산" 이 활성화된다
  // (디자이너 2026-07-28: "모두 마스터 행 선택시 활성화됩니다").
  // 기간 · 수주번호 · 체크한 행은 탭에 기억한다 — 다른 탭에 갔다 오면
  // 모두 비어 있었다 (2026-10-16 지적)
  const [selectedRows, setSelectedRows] = useTabState<OrderListRow[]>(
    "selectedRows",
    [],
  );

  const filterValues = useFilter((s) => s.values);

  /**
   * 수주번호 목록은 `조회` 를 기다리지 않는다 — 날짜를 고르는 즉시 그 기간으로
   * 다시 받는다 (2026-08-28 지적: 날짜만 바꾸면 수주번호 칸이 빈 채 남아,
   * `조회` 를 한 번 눌러야 목록이 채워졌다).
   *
   * 조회 조건 스토어(useFilter)는 `조회` 때만 갱신되므로 여기서는 화면이
   * 직접 날짜를 들고 있고, 스토어가 바뀌면(= `조회`) 그 값으로 맞춘다.
   */
  const [dateRange, setDateRange] = useTabState("dateRange", () => ({
    start: String(filterValues.start ?? ""),
    end: String(filterValues.end ?? ""),
  }));
  // 처음 그릴 때 읽은 스토어 값은 앞 화면 것일 수 있다 — 돌아온 탭은 기억한
  // 기간을 그대로 두고, 그 뒤 스토어가 바뀔 때(= `조회`, 또는 FilterGroup 이
  // 기간을 맞출 때)만 따라간다
  const seenFilter = useRef<string | null>(null);
  useEffect(() => {
    const signature = `${filterValues.start ?? ""}|${filterValues.end ?? ""}`;
    if (seenFilter.current === null) {
      seenFilter.current = signature;
      return;
    }
    if (seenFilter.current === signature) return;
    seenFilter.current = signature;
    setDateRange({
      start: String(filterValues.start ?? ""),
      end: String(filterValues.end ?? ""),
    });
  }, [filterValues.start, filterValues.end, setDateRange]);

  /**
   * 기간을 다 고르면 수주번호 목록을 그 자리에서 펼쳐, 바로 고르게 한다
   * (바흐롬 2026-08-28: "이렇게 펼쳐진 채로 있으면 좋겠다").
   *
   * **끝 날짜를 고른 뒤에만** 연다 — 시작 날짜에서 열면 아직 기간을 반만
   * 고른 참에 목록이 튀어나와, 끝 날짜를 고르러 가는 길을 막는다
   * (바흐롬 2026-08-28: "첫 번째를 고르자마자 열려 버린다").
   *
   * 그리고 고르는 순간이 아니라 **목록을 받은 뒤**에 연다 — 달력을 눌러 고른
   * 경우 팝업이 닫히면서 DevExtreme 이 날짜 칸으로 포커스를 도로 가져가므로,
   * 그보다 먼저 열면 곧바로 닫혀 버린다.
   */
  const orderSelectRef = useRef<CodeSelectBoxHandle>(null);
  const openOrderSelect = useRef(false);

  const orderParams = useMemo(
    () => ({
      fm_dt: dateRange.start,
      to_dt: dateRange.end,
      // 수주 API 사업장은 100(본사) — 백엔드 B4 (2026-10-08). 기존 수주도
      // 10-12 에 001 → 100 으로 옮겨져 001 로는 한 건도 오지 않는다
      area_cd: "100",
    }),
    [dateRange],
  );

  // 수주 목록 API(`/pur/mtrl/calc/mst/{수주번호}`)는 수주번호 한 건만 받는데
  // 화면에는 입력 칸이 없었다(PUR PPT 3쪽 지적). 구 화면과 같이 조회 기간으로
  // 수주 목록을 받아 필터에 `수주번호` 드롭다운을 둔다.
  const ordersQuery = useSlMstListQuery(orderParams);
  const orderOptions = useMemo(
    () =>
      toCodeOptions(ordersQuery.data, {
        code: "sl_rlse_no",
        name: "sl_co_nm",
      }),
    [ordersQuery.data],
  );
  const [orderNo, setOrderNo] = useTabState("orderNo", "");
  // 콤보에서 고른 수주번호는 `검색` 을 눌러야 아래 목록을 받는다 — 고를 때마다
  // 요청하지 않는다 (2026-11-05: 조회 조건은 모두 검색 버튼으로)
  const [orderNoDraft, setOrderNoDraft] = useTabState("orderNoDraft", orderNo);

  // 기간을 바꿔 고른 수주번호가 목록에서 빠지면 비운다. 예전에는 목록의
  // 첫 건을 저절로 골라, 들어올 때마다 같은 수주(S261007-0011)로 고정된 것처럼
  // 보였다 (백엔드 C1, 2026-10-09) — 이제 사용자가 고를 때까지 비워 둔다.
  // 목록을 다 받은 뒤에만 판단한다 — 받는 중의 빈 목록을 보고 지우면, 탭에
  // 돌아올 때마다 기억한 수주번호가 사라진다.
  // 비우는 것은 콤보 값뿐 — 아래 목록은 `검색` 을 눌러야 바뀐다
  useEffect(() => {
    if (!orderNoDraft || ordersQuery.isFetching || !ordersQuery.isSuccess) {
      return;
    }
    if (orderOptions.some((o) => o.value === orderNoDraft)) return;
    setOrderNoDraft("");
  }, [
    orderOptions,
    orderNoDraft,
    ordersQuery.isFetching,
    ordersQuery.isSuccess,
    setOrderNoDraft,
  ]);

  // `검색` — 고른 수주번호로 목록을 받는다. 수주가 바뀌면 체크도 푼다
  const applyOrderNo = () => {
    if (orderNoDraft === orderNo) return;
    setOrderNo(orderNoDraft);
    setSelectedRows([]);
  };

  // 목록이 도착하면(= 고를 수 있게 되면) 펼친다
  useEffect(() => {
    if (!openOrderSelect.current || ordersQuery.isFetching) return;
    openOrderSelect.current = false;
    orderSelectRef.current?.focus();
    orderSelectRef.current?.open();
  }, [ordersQuery.isFetching, orderOptions]);

  const mstQuery = useMtrlCalcMstListQuery(orderNo || null);
  // 조회단 `검색` — `검색` · Enter 에서 수주 목록에 반영, 지우면 바로 전체 (검수3 #66).
  // 탭에 기억한 검색어는 FilterGroup(rememberInTab)이 돌려준다
  const [searchText, setSearchText] = useState("");
  const orderRows = useMemo(
    () =>
      filterRowsBySearch((mstQuery.data ?? []).map(mapMstItemToRow), searchText, [
        "orderNumber",
        "orderRecipient",
        "productNumber",
        "productName",
        "standard",
      ]),
    [mstQuery.data, searchText],
  );

  /*
   * 고른 수주 행(순번)에 저장된 계산 결과를 바로 보여 준다 — 예전에는
   * [소요량 계산] 을 눌러야만 아래 목록을 조회해, 이미 계산한 수주도 비어
   * 보였다 (백엔드 C1, 2026-10-09). 고른 행이 바뀌면 그 순번으로 다시 받는다.
   */
  const dtlParams = useMemo(() => {
    if (selectedRows.length === 0) return null;
    const ids = selectedRows.map((row) => splitRowId(row.id));
    const seqs = [...new Set(ids.map((id) => id.seq))].sort((a, b) => a - b);
    return { sl_rlse_no: ids[0].slRlseNo, a_sl_rlse_seq: seqs.join(",") };
  }, [selectedRows]);
  const dtlQuery = useMtrlCalcDtlListQuery(dtlParams);
  const calcMutation = useMtrlMrpCalcMutation();

  const runCalculation = (rows: OrderListRow[]) => {
    // 같은 순번을 두 번 보내지 않는다
    const payloads = [
      ...new Map(rows.map((row) => [row.id, toCalcPayload(row)])).values(),
    ];
    if (payloads.length === 0) return;

    calcMutation.mutate(payloads, {
      onSuccess: (outcomes) => {
        // 계산이 끝나면 목록 키가 무효화되어 아래 결과가 다시 조회된다.
        // 실패한 순번만 알려 주고, 그 순번만 다시 돌릴 수 있게 한다
        const failed = outcomes.filter((o) => !o.ok);
        if (failed.length === 0) return;
        const failedSeqs = failed.map((o) => o.payload.order_seq);
        const failedRows = rows.filter((row) =>
          failedSeqs.includes(splitRowId(row.id).seq),
        );
        toast.error(
          `순번 ${failedSeqs.join(", ")} 소요량 계산 실패 — ${
            failed[0].message || "소요량 계산에 실패했습니다."
          }`,
          {
            duration: 10000,
            action: {
              label: "재시도",
              onClick: () => runCalculation(failedRows),
            },
          },
        );
      },
      onError: (error) =>
        toast.error(extractApiErrorMessage(error, "소요량 계산에 실패했습니다.")),
    });
  };

  // VER.3 [1502] — 화면 고유 버튼 "소요량 계산" 은 인쇄 왼쪽, 아이콘 없이 텍스트만.
  useRegisterRibbon([
    {
      key: "custom",
      id: "calculate-requirement",
      // 줄바꿈 위치는 Figma 시안 그대로 (소요량 / 계산)
      label: "소요량\n계산",
      disabled: selectedRows.length === 0 || calcMutation.isPending,
      onClick: () => runCalculation(selectedRows),
    },
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout">
      {/* 2026-08-27 구매관리 PPT 3쪽 — `작성일자` > `수주일자`.
          배치는 시안 [1502] 6207:62820 (윗줄 기간 · 아랫줄 조건 칸) — styles.scss */}
      <FilterGroup
        className="required-quantity-filter"
        mainLabel="수주일자"
        startDate={true}
        endDate={true}
        onSearchChange={setSearchText}
        // 기간은 왼쪽에서 오른쪽으로 — 시작을 고르면 끝 칸으로 넘어간다
        focusEndOnStartPick
        rememberInTab
        onSearchClick={applyOrderNo}
        onDateChange={(range, field) => {
          // 목록은 어느 쪽을 고쳐도 곧바로 다시 받는다
          setDateRange(range);
          // 펼치는 것은 기간이 다 정해진 뒤 — 끝 날짜를 고쳤을 때만
          if (field === "end") openOrderSelect.current = true;
        }}
      >
        <div className="required-quantity__filter-field">
          <span className="filter__label">수주번호</span>
          {/* 닫힌 칸에는 코드명(수주처)이 아니라 수주번호를 보여야 한다 */}
          <CodeSelectBox
            ref={orderSelectRef}
            className="required-quantity__order-no"
            data={orderOptions}
            value={orderNoDraft}
            onChange={(value) => setOrderNoDraft(String(value ?? ""))}
            placeholder="수주번호 선택"
            loading={ordersQuery.isFetching}
            closedDisplay="code"
            // 고른 수주를 지우고 다시 고를 수 있게
            clearable
          />
        </div>
      </FilterGroup>
      <main className="container required-quantity-development">
        {/* VER.3 D-2: 수주 목록 / 소요 자재 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          axis="y"
          first={
            <OrderList
              rows={orderRows}
              emptyText={
                orderNo ? undefined : "수주번호를 선택하고 검색을 눌러 주세요."
              }
              loading={mstQuery.isFetching}
              // 탭에 돌아왔을 때 전에 체크한 행을 다시 체크한다
              restoreSelectedKeys={selectedRows.map((row) => row.id)}
              onSelectionChange={setSelectedRows}
            />
          }
          second={
            <MaterialRequirement
              items={dtlQuery.data}
              loading={dtlQuery.isFetching || calcMutation.isPending}
              selected={dtlParams !== null}
            />
          }
          initialRatio={0.5}
          minFirstSize={260}
          minSecondSize={220}
        />
      </main>
    </div>
  );
};
