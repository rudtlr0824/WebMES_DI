import { useMemo, useRef, useState } from "react";
import { TextBox } from "devextreme-react";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout, Select } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { toCodeOptions, withLeadingOption } from "@/shared/utils/code-options";
import { MaterialList } from "./ui/material-list/Table";
import {
  PriceHistory,
  type PriceHistoryHandle,
} from "./ui/price-history/Table";
import type { UnitPriceMasterRow } from "./model/types";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** `GET /sys/code/{clss_tp_cd}` — 품목그룹분류 (품목마스터관리와 같은 목록) */
const ITM_GRP_CLSS_CLSS_TP_CD = "L-001";

/**
 * 매입단가는 사 오는 품목만 다룬다 — 품목구분에는 전체 · 원자재(M) · 부자재(B) ·
 * 기타(Z)만 둔다. 반제품(W) · 제품(G) · 상품(S)은 뺀다 (하산 2026-10-21 PPT 1쪽).
 * 코드는 `GET /sys/code/L-001` 에서 확인 (2026-10-21)
 */
const PURCHASE_CATEGORY_CODES = ["M", "B", "Z"];

export const PurchaseUnitPriceManagement = () => {
  // 필터는 `검색` 버튼을 눌러야 반영된다 — 입력값(draft)과 적용값을 나눠 둔다.
  // 조건 · 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [categoryDraft, setCategoryDraft] = useTabState("categoryDraft", "");
  const [category, setCategory] = useTabState("category", "");
  // 검색어도 `검색` · Enter 에서 목록에 반영한다 — 지우면 바로 전체로 (2026-11-05).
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
  // `전체` 는 withLeadingOption 으로 넣는다 — label · value 만 주면 목록의 코드 ·
  // 코드명 칸이 비어 첫 줄이 빈 줄로 보였다
  const categoryOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(
          (categoryQuery.data ?? []).filter((code) =>
            PURCHASE_CATEGORY_CODES.includes(code.clssCd ?? ""),
          ),
          { code: "clssCd", name: "clssDesc" },
        ),
        { label: "전체", value: "" },
      ),
    [categoryQuery.data],
  );

  // 시안 리본: 행추가 · 행삭제 · 저장 — 마스터(자재 리스트)는 조회 전용이라
  // 추가/삭제가 없고, 단가 이력만 편집한다 (시안 6425:90962).
  // 인쇄는 이 화면에 필요 없다 — 뺀다 (하산 2026-10-21 PPT 3쪽)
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
    {
      key: "save",
      disabled: !historyDirty,
      onClick: () => void historyRef.current?.save(),
    },
  ]);

  // `검색` · Enter — 품목구분과 검색어를 함께 목록에 반영한다
  const applyFilters = () => {
    setCategory(categoryDraft);
    setSearchText(searchDraft);
  };

  return (
    <div className="layout unit-price-page">
      {/*
       * 시안(6425:91116)의 조건 영역은 같은 모양의 두 줄이다 —
       * 라벨 45 + 간격 + 입력칸 270, 위가 품목구분 아래가 검색.
       * FilterGroup 의 기본 `검색` 은 [라벨 | 필드] 그리드의 마지막 줄에 들어가는데,
       * 조건 줄은 두 열을 가로질러(`grid-column: 1 / -1`) 배치돼 라벨 열 폭이
       * 조건 줄 내용에서 나온다 — 그래서 두 입력칸의 시작 위치가 어긋나 있었다.
       * 두 줄을 같은 컨테이너에 나란히 넣어 어긋날 여지를 없앤다 ([1504] 와 같은 방식).
       */}
      <FilterGroup
        startDate={false}
        endDate={false}
        search={false}
        onSearchClick={applyFilters}
      >
        <div className="unit-price__filter-col">
          <div className="unit-price__filter-field">
            <span className="filter__label">품목구분</span>
            <Select
              className="unit-price__category"
              data={categoryOptions}
              value={categoryDraft}
              onChange={(value) => setCategoryDraft(String(value ?? ""))}
              placeholder="전체"
              loading={categoryQuery.isLoading}
            />
          </div>
          <div className="unit-price__filter-field">
            <span className="filter__label">검색</span>
            <TextBox
              className="filter__search"
              value={searchDraft}
              showClearButton
              valueChangeEvent="input"
              onValueChange={(val) => {
                const text = String(val ?? "");
                setSearchDraft(text);
                if (text === "") setSearchText("");
              }}
              onEnterKey={applyFilters}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container unit-price-management">
        {/* 시안은 자재 리스트(위) / 단가 이력(아래) 2단 — 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          axis="y"
          first={
            <MaterialList
              itmGrpClssCd={category}
              searchText={searchText}
              selectedRowKey={selectedRow?.id ?? null}
              isEditing={historyDirty}
              onRowSelect={setSelectedRow}
              onSelectionLost={() => setSelectedRow(null)}
            />
          }
          second={
            <PriceHistory
              ref={historyRef}
              itmCd={selectedRow?.productNumber ?? null}
              onDirtyChange={setHistoryDirty}
              onSelectionChange={setHistoryHasSelection}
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
