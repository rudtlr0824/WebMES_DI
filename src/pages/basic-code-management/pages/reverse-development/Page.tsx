import { useMemo } from "react";
import { useComboList } from "@/entities/combo/api";
import { useSysCodeByClass } from "@/entities/sys-code";
import {
  toCodeOptions,
  toItemOptions,
  withLeadingOption,
} from "@/shared/utils/code-options";
import { filterRowsBySearch } from "@/shared/utils";
import { useBomExplosionQuery, type ExplosionMode } from "./api";
import { mapExplosionItemToRow } from "./model/map";
import type { ReverseFilterValues } from "./model/types";
import { ReverseDevelopmentTable } from "./ui/Table";
import { ReverseDevelopmentFilter } from "./ui/filter/ReverseDevelopmentFilter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useTabState } from "@/shared/hooks/useTabState";

/** `GET /sys/code/{clss_tp_cd}` — 품목그룹분류 (제품 / 원자재 / 반제품 …) */
const ITM_GRP_CLSS_CLSS_TP_CD = "L-001";

/** 화면의 `전개 방식` 체크박스 → 조회할 API 조합 */
function toModes(filters: ReverseFilterValues): ExplosionMode[] {
  const directions: ExplosionMode["direction"][] = [];
  if (filters.forwardAll) directions.push("forward");
  if (filters.reverseAll) directions.push("reverse");

  const depths: ExplosionMode["depth"][] = [];
  if (filters.singleLevel) depths.push("single");
  if (filters.multiLevel) depths.push("multi");

  return directions.flatMap((direction) =>
    depths.map((depth) => ({ direction, depth })),
  );
}

export const ReverseDevelopment = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [appliedFilters, setAppliedFilters] = useTabState<ReverseFilterValues>("appliedFilters", {
    category: "",
    item: "",
    baseQty: "1",
    forwardAll: true,
    reverseAll: false,
    singleLevel: false,
    multiLevel: true,
    search: "",
  });

  const categoryQuery = useSysCodeByClass(ITM_GRP_CLSS_CLSS_TP_CD);
  const categoryOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(categoryQuery.data, {
          code: "clssCd",
          name: "clssDesc",
        }),
        { label: "전체", value: "" },
      ),
    [categoryQuery.data],
  );

  // 품목은 API 필수 조건이라 `전체` 가 없다 — 분류를 고르면 그 안에서만 고른다.
  // 품목 목록은 조회단에서 지금 고른 분류(draft)를 따른다 — 아래 전개 목록은
  // `검색` 을 눌러야 바뀐다 (2026-11-05: 조회 조건은 모두 검색 버튼으로)
  const [categoryDraft, setCategoryDraft] = useTabState("categoryDraft", appliedFilters.category);
  const itemsQuery = useComboList();
  const itemOptions = useMemo(() => {
    const list = (itemsQuery.data ?? []).filter((item) =>
      categoryDraft ? item.itmGrpClssCd === categoryDraft : true,
    );
    // 품번 / 품명 / 분류 / 규격 각각 제 컬럼으로 — 한 칸에 이어 붙이면 규격이 잘린다
    // (2026-09-28 지적: "품목, 품명, 규격 컬럼을 따로", 검수3 #70: 분류 · 단위도)
    return toItemOptions(list);
  }, [itemsQuery.data, categoryDraft]);

  const modes = useMemo(() => toModes(appliedFilters), [appliedFilters]);
  const params = useMemo(() => {
    const qty = Number(appliedFilters.baseQty);
    if (!appliedFilters.item) return null;
    return {
      itm_cd: appliedFilters.item,
      assy_qty: Number.isFinite(qty) && qty > 0 ? qty : 1,
    };
  }, [appliedFilters.item, appliedFilters.baseQty]);

  const explosionQuery = useBomExplosionQuery(params, modes);
  // 검색어는 받은 결과를 화면에서 거른다 — 전개 API 에 검색 파라미터가 없다
  const rows = useMemo(
    () =>
      filterRowsBySearch(
        (explosionQuery.data ?? []).map(mapExplosionItemToRow),
        appliedFilters.search,
        ["topPartNumber", "subPartNumber", "subProductName", "standard"],
      ),
    [explosionQuery.data, appliedFilters.search],
  );

  /**
   * 이 화면은 리본에 아무것도 등록하지 않아 상단 버튼이 눌러도 반응이 없었다.
   * 조회 전용 화면이라 인쇄만 두고 나머지는 감춘다 (하산 2026-09-10: "인쇄버튼 추가").
   */
  useRegisterRibbon([
    { key: "add", onClick: () => {}, hidden: true },
    { key: "delete", onClick: () => {}, hidden: true },
    { key: "edit", onClick: () => {}, hidden: true },
    { key: "save", onClick: () => {}, hidden: true },
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout">
      <ReverseDevelopmentFilter
        categoryOptions={categoryOptions}
        itemOptions={itemOptions}
        itemsLoading={itemsQuery.isLoading}
        values={appliedFilters}
        onCategoryChange={setCategoryDraft}
        onSearch={setAppliedFilters}
        // 검색칸을 비우면 다른 조건은 그대로 두고 검색어만 바로 푼다
        onSearchClear={() =>
          setAppliedFilters((prev) => ({ ...prev, search: "" }))
        }
      />
      <main className="container">
        <ReverseDevelopmentTable
          rows={rows}
          loading={explosionQuery.isFetching}
          hasItem={Boolean(appliedFilters.item)}
        />
      </main>
    </div>
  );
};
