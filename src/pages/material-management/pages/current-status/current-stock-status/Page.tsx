import { useMemo, useState } from "react";
import { CheckBox } from "devextreme-react/check-box";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import {
  ResizableLayout,
  Select,
  toCodeOptions,
  withLeadingOption,
} from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { ItemList } from "./ui/item-list/Table";
import { InaudList } from "./ui/inaud-list/Table";
import { WarehouseStock } from "./ui/warehouse-stock/Table";
import type { ItemRow } from "./model/types";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** `GET /sys/code/{clss_tp_cd}` — 창고 (다른 자재 화면과 같은 분류코드) */
const WAREHOUSE_CLSS_TP_CD = "L-100";
/** 조회단 `구분` — 품목분류. 품목마스터관리·매입단가관리와 같은 분류코드 */
const ITM_GRP_CLSS_TP_CD = "L-001";

/** 조건을 다시 `전체` 로 되돌리기 위한 맨 앞 항목 — 빈 코드가 전체다 */
const ALL_OPTION = { label: "전체", value: "" };

/** 조회 시작월을 API 가 받는 `YYYYMM` 으로 (필터는 `YYYY-MM-DD` 를 준다) */
const toYearMonth = (value: unknown): string =>
  String(value ?? "").slice(0, 7).replace("-", "");

/**
 * [1617] 현황 › 현재고현황.
 *
 * 노션 [1617] 프로세스
 * - 마스터: 품목 목록 / 디테일: 수불 목록 · 창고별 재고현황
 * - `조회` → 품목 목록 조회, 품목 행 선택 → 오른쪽 두 목록 조회
 * - 상단 `창고` 조건은 품목 목록과 수불 목록에 적용된다
 * - `현 재고 0 포함` 을 켜면 현 재고가 0 인 품목도 품목 목록에 나온다
 *
 * API 는 김경식이 2026-08-28 에 배포했다 (테스트 서버에는 09-04 에야 보였다).
 * - 품목 목록      `GET /inaud/stock/list`
 * - 수불 목록      `GET /inaud/stock/detail/list`
 * - 창고별 재고현황 `GET /inaud/stock/location/list`
 */
export const CurrentStockStatus = () => {
  const filterValues = useFilter((s) => s.values);

  // 조건은 고르는 것만으로 조회하지 않는다 — `조회` 를 눌러야 반영된다
  // (하산 2026-08-22). 입력값과 적용값을 나눠 둔다.
  const [itemGroup, setItemGroup] = useTabState("itemGroup", "");
  const [warehouse, setWarehouse] = useTabState("warehouse", "");
  const [includeZero, setIncludeZero] = useTabState("includeZero", false);
  // 처음 값은 비운다 — 스토어에는 앞 화면의 검색어가 남아 있을 수 있다. 이 탭에서 쓰던
  // 검색어는 FilterGroup 이 되살려 onSearchChange 로 알려 준다
  const [searchText, setSearchText] = useState("");

  /** `조회` 를 누른 시점의 조건 — 목록은 이 값으로 부른다 */
  const [applied, setApplied] = useTabState("applied", {
    itemGroup: "",
    warehouse: "",
    includeZero: false,
  });

  /**
   * 날짜는 FilterGroup 이 `조회` 에서 공용 스토어에 넣어 주므로 그대로 읽는다.
   * 수불 목록만 쓰는 값이고, API 는 `YYYYMM` 을 받는다.
   */
  const fmDt = toYearMonth(filterValues.start);

  // 고른 품목도 탭에 기억한다 — 다른 메뉴에 갔다 오면 수불 · 창고별 재고가 비었다
  const [selectedRow, setSelectedRow] = useTabState<ItemRow | null>("selectedRow", null);

  /**
   * 두 조건 모두 `전체` 로 되돌릴 수 있어야 한다 — 목록에는 코드만 오고
   * 지우는 버튼도 없어, 한 번 고르고 나면 화면을 나갔다 들어오는 것 말고는
   * 전체로 돌아갈 방법이 없었다. 빈 코드가 곧 전체다 (조회 파라미터에서 빠진다).
   */
  const itemGroupQuery = useSysCodeByClass(ITM_GRP_CLSS_TP_CD);
  const itemGroupOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(itemGroupQuery.data, {
          code: "clssCd",
          name: "clssDesc",
        }),
        ALL_OPTION,
      ),
    [itemGroupQuery.data],
  );

  const warehouseQuery = useSysCodeByClass(WAREHOUSE_CLSS_TP_CD);
  const warehouseOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(warehouseQuery.data, {
          code: "clssCd",
          name: "clssDesc",
        }),
        ALL_OPTION,
      ),
    [warehouseQuery.data],
  );

  // VER.3: 인쇄는 공통 리본으로
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  const FilterFields = (
    <div className="bom-registration__filter">
      <div className="bom-select__wrapper">
        <span className="bom-select__label">구분</span>
        <Select
          className="bom-filter__select"
          data={itemGroupOptions}
          value={itemGroup}
          onChange={(next) => setItemGroup(String(next ?? ""))}
          loading={itemGroupQuery.isLoading}
          placeholder="전체"
        />
      </div>
      <div className="bom-select__wrapper">
        <span className="bom-select__label">창고</span>
        <Select
          className="bom-filter__select"
          data={warehouseOptions}
          value={warehouse}
          onChange={(next) => setWarehouse(String(next ?? ""))}
          loading={warehouseQuery.isLoading}
          placeholder="전체"
        />
      </div>
    </div>
  );

  // 시안 6564:66860 — `현 재고 0 포함` 은 검색과 같은 줄 오른쪽에 있다
  const IncludeZero = (
    <label className="current-stock__zero">
      <span className="current-stock__zero-label">현 재고 0 포함</span>
      <CheckBox value={includeZero} onValueChange={(v) => setIncludeZero(Boolean(v))} />
    </label>
  );

  return (
    <div className="layout">
      <FilterGroup
        className="current-stock-filter"
        mainLabel="기준전월이월"
        endDate={false}
        // 수불 목록 API 는 년월(YYYYMM)만 받는다 — 칸도 월까지만 (검수3 #95)
        dateUnit="month"
        onSearchChange={setSearchText}
        onSearchClick={() => {
          setApplied({ itemGroup, warehouse, includeZero });
          // 조건이 바뀌면 앞서 고른 품목이 목록에서 빠질 수 있다. 그대로 두면
          // 왼쪽은 비었는데 오른쪽 두 목록은 사라진 품목을 계속 보여 준다.
          setSelectedRow(null);
        }}
        searchTrailing={IncludeZero}
        children={FilterFields}
      />
      <main className="container current-stock">
        {/* 시안 6564:66868 — 왼쪽 품목 목록, 오른쪽에 수불 목록 / 창고별 재고현황 */}
        <ResizableLayout
          axis="x"
          first={
            <ItemList
              locCd={applied.warehouse}
              itmGrpClssCd={applied.itemGroup}
              includeZero={applied.includeZero}
              searchText={searchText}
              selectedRowKey={selectedRow?.id ?? null}
              onRowSelect={setSelectedRow}
            />
          }
          second={
            <ResizableLayout
              axis="y"
              first={
                <InaudList
                  itemCode={selectedRow?.id ?? null}
                  locCd={applied.warehouse}
                  fmDt={fmDt}
                />
              }
              second={<WarehouseStock itemCode={selectedRow?.id ?? null} />}
              initialRatio={0.5}
              minFirstSize={200}
              minSecondSize={200}
            />
          }
          initialRatio={0.38}
          minFirstSize={320}
          minSecondSize={480}
        />
      </main>
    </div>
  );
};
