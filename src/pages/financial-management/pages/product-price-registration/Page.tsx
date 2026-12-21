import { useMemo, useRef, useState } from "react";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout, Select, Input } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { toCodeOptions, withLeadingOption } from "@/shared/utils/code-options";
// 단가이력은 매입단가관리와 같은 표 · 같은 API (검수3 #119 — "api는 매입단가관리 화면과 동일")
import {
  PriceHistory,
  type PriceHistoryHandle,
} from "@/pages/purchase-management/pages/purchase-unit-price-management/ui/price-history/Table";
import type { UnitPriceMasterRow } from "@/pages/purchase-management/pages/purchase-unit-price-management/model/types";
import { MaterialListTable } from "./ui/material-list/Table";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** `GET /sys/code/{clss_tp_cd}` — 품목그룹분류 (품목마스터관리와 같은 목록) */
const ITM_GRP_CLSS_CLSS_TP_CD = "L-001";

/**
 * 제품단가는 파는 품목만 다룬다 — 구분에는 전체 · 제품(G) · 반제품(W) · 상품(S)만 둔다
 * (검수3 #119). 원자재(M) · 부자재(B) · 기타(Z)는 매입단가관리에서 다룬다
 */
const PRODUCT_CATEGORY_CODES = ["G", "W", "S"];

/**
 * [1200] 제품단가관리 — 위 `자재 목록`(`GET /pur/prc/mtrl/mst/list`)에서 품목을 고르면
 * 아래 `단가이력`(`/pur/prc/mtrl/dtl/*`)을 고친다. 예전에는 목데이터 화면이었다 (검수3 #58)
 */
export const ProductPriceRegistration = () => {
  // 구분은 `검색` 버튼을 눌러야 반영된다 — 입력값(draft)과 적용값을 나눠 둔다.
  // 조건 · 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [categoryDraft, setCategoryDraft] = useTabState("categoryDraft", "");
  const [category, setCategory] = useTabState("category", "");
  // 검색칸 글자도 `검색` · Enter 에서 목록을 거른다 — 지우면 바로 원래 목록 (2026-11-05).
  // 이 화면의 검색칸은 FilterGroup 것이 아니라 따로 기억한다
  const [searchDraft, setSearchDraft] = useTabState("searchDraft", "");
  const [searchText, setSearchText] = useTabState("searchText", "");
  const [selectedRow, setSelectedRow] = useTabState<UnitPriceMasterRow | null>(
    "selectedRow",
    null,
  );
  const [historyDirty, setHistoryDirty] = useState(false);
  const [historyHasSelection, setHistoryHasSelection] = useState(false);
  const historyRef = useRef<PriceHistoryHandle>(null);

  const categoryQuery = useSysCodeByClass(ITM_GRP_CLSS_CLSS_TP_CD);
  const categoryOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(
          (categoryQuery.data ?? []).filter((code) =>
            PRODUCT_CATEGORY_CODES.includes(code.clssCd ?? ""),
          ),
          { code: "clssCd", name: "clssDesc" },
        ),
        { label: "전체", value: "" },
      ),
    [categoryQuery.data],
  );

  const selectedItem = useMemo(
    () =>
      selectedRow
        ? {
            productNumber: selectedRow.productNumber,
            productName: selectedRow.productName,
            standard: selectedRow.standard,
          }
        : null,
    [selectedRow],
  );

  // VER.3: 단가이력(Detail) 패널의 추가/삭제/저장을 공통 리본으로 이전
  // — 디테일 그리드라 행추가/행삭제 매핑 (UI GUIDE 03. Ribbon)
  useRegisterRibbon([
    {
      key: "rowAdd",
      disabled: !selectedRow,
      onClick: () => historyRef.current?.addRow(),
    },
    {
      key: "rowDelete",
      disabled: !historyHasSelection,
      onClick: () => historyRef.current?.deleteRow(),
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      disabled: !historyDirty,
      onClick: () => void historyRef.current?.save(),
    },
  ]);

  // `검색` · Enter — 구분과 검색어를 함께 목록에 반영한다
  const applyFilters = () => {
    setCategory(categoryDraft);
    setSearchText(searchDraft);
  };

  return (
    <div className="layout">
      <FilterGroup
        mainLabel="구분"
        startDate={false}
        endDate={false}
        select={true}
        search={false}
        onSearchClick={applyFilters}
      >
        <div className="bom-registration__filter">
          <div className="bom-select__wrapper">
            {/* 구버전 시안 [1200] 3854:26453 — `구분` */}
            <span className="bom-select__label">구분</span>
            <Select
              className="bom-filter__select"
              data={categoryOptions}
              value={categoryDraft}
              onChange={(value) => setCategoryDraft(String(value ?? ""))}
              placeholder="전체"
              loading={categoryQuery.isLoading}
            />
          </div>
          <div className="bom-select__wrapper">
            <span className="bom-select__label">검색</span>
            <Input
              className="filter__search"
              name="search"
              value={searchDraft}
              onChange={(e) => {
                setSearchDraft(e.target.value);
                if (e.target.value === "") setSearchText("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") applyFilters();
              }}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container product-price-registry">
        {/* VER.3 D-2: 자재 목록 / 단가이력 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          axis="y"
          first={
            <MaterialListTable
              itmGrpClssCd={category}
              categoryCodes={PRODUCT_CATEGORY_CODES}
              searchText={searchText}
              selectedRowKey={selectedRow?.id ?? null}
              onRowSelect={setSelectedRow}
            />
          }
          second={
            <PriceHistory
              ref={historyRef}
              itmCd={selectedRow?.productNumber ?? null}
              item={selectedItem}
              selectPromptText="자재 목록에서 항목을 선택해 주세요."
              onDirtyChange={setHistoryDirty}
              onSelectionChange={setHistoryHasSelection}
            />
          }
          // 구버전 시안의 위·아래 패널 비율 (501 : 374)
          initialRatio={0.57}
          minFirstSize={260}
          minSecondSize={200}
        />
      </main>
    </div>
  );
};
