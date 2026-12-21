import { useState } from "react";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout } from "@/shared";
import { OrderList } from "./ui/order-list/Table";
import { WorkOrderList } from "./ui/work-order-list/Table";
import { LotList } from "./ui/lot-list/Table";
import type { OrderRow, WorkOrderRow } from "./model/types";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * 지시일자를 API 가 받는 `YYYYMMDD` 로 (필터는 `YYYY-MM-DD` 를 준다).
 * 하이픈을 그대로 보내면 422 가 온다 — "String should have at most 8 characters".
 */
const toYmd = (value: unknown): string =>
  String(value ?? "").slice(0, 10).replaceAll("-", "");

/**
 * [1620] LOT관리 › LOT 추적(정).
 *
 * 수주에서 시작해 아래로 따라가는 화면이다 — 수주를 고르면 그 수주의 작업지시가
 * 나오고, 작업지시를 고르면 그 작업지시가 실제로 쓴 LOT 이 나온다.
 * (역추적은 반대로 LOT 에서 시작한다.)
 *
 * 조회 조건은 지시일자다. 날짜는 `검색` 을 눌러야 공용 스토어에 들어가므로,
 * 달력을 고르는 것만으로는 조회되지 않는다.
 *
 * 시안에는 조회단에 `구분` 도 있었지만 API 에 대응하는 파라미터가 없었다.
 * 김경식 2026-09-08: "'구분' 부분은 제거해주시면 감사하겠습니다" — 그래서 뺐다.
 *
 * API — 김경식 2026-09-08 확인
 * - 수주 목록      `GET /inaud/lot/pre-track`               prodPlnDt
 * - 작업지시 목록  `GET /inaud/lot/pre-track/product/list`  slRlseNo
 * - LOT 목록       `GET /inaud/lot/pre-track/lot/list`      ordNo · ordSeq
 */
export const LotPreTrack = () => {
  const filterValues = useFilter((s) => s.values);
  const prodPlnDt = toYmd(filterValues.start);

  const [searchText, setSearchText] = useState("");
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 첫 행으로 돌아갔다 (하산 2026-11-10)
  const [selectedOrder, setSelectedOrder] = useTabState<OrderRow | null>("selectedOrder", null);
  const [selectedWorkOrder, setSelectedWorkOrder] =
    useTabState<WorkOrderRow | null>("selectedWorkOrder", null);

  // VER.3: 인쇄는 공통 리본으로
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      <FilterGroup
        className="lot-pre-track-filter"
        mainLabel="지시일자"
        endDate={false}
        onSearchChange={setSearchText}
        onSearchClick={() => {
          // 날짜가 바뀌면 앞서 고른 수주·작업지시는 새 목록에 없을 수 있다
          setSelectedOrder(null);
          setSelectedWorkOrder(null);
        }}
      />
      <main className="container lot-pre-track">
        {/* 시안 6718:70076 — 왼쪽 수주 목록, 오른쪽에 작업지시 목록 / LOT 목록 */}
        <ResizableLayout
          axis="x"
          first={
            <OrderList
              prodPlnDt={prodPlnDt}
              searchText={searchText}
              selectedRowKey={selectedOrder?.id ?? null}
              onRowSelect={(row) => {
                setSelectedOrder(row);
                // 수주가 바뀌면 앞서 고른 작업지시는 이 수주의 것이 아니다
                setSelectedWorkOrder(null);
              }}
            />
          }
          second={
            <ResizableLayout
              axis="y"
              first={
                <WorkOrderList
                  orderNo={selectedOrder?.id ?? null}
                  selectedRowKey={selectedWorkOrder?.id ?? null}
                  onRowSelect={setSelectedWorkOrder}
                />
              }
              second={
                <LotList
                  orderNo={selectedOrder?.id ?? null}
                  ordNo={selectedWorkOrder?.ordNo ?? null}
                  ordSeq={selectedWorkOrder?.ordSeq ?? null}
                />
              }
              initialRatio={0.5}
              minFirstSize={200}
              minSecondSize={200}
            />
          }
          // 시안 수주 목록 291 (예전 0.18 → 303)
          initialRatio={0.1726}
          minFirstSize={220}
          minSecondSize={520}
        />
      </main>
    </div>
  );
};
