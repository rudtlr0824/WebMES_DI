import { useMemo } from "react";
import { TextBox } from "devextreme-react";
import { FilterGroup } from "@/features/filter";
import {
  Select,
  Input,
  ResizableLayout,
  toCodeOptions,
  toItemOptions,
  withLeadingOption,
} from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { MultiLevelBomList } from "./ui/item-list/ItemList";
import { ItemList } from "./ui/multi-level-bom/BomMultiLevel";
import { useItemListByClassQuery } from "./api/queries";
import { useBomRegistrationStore } from "./model/store";
import "./styles.scss";

/**
 * 분류 콤보 = 시스템분류코드 L-001.
 * 조회 조건이므로 전 분류(제품·기타·상품 포함)를 그대로 보여 준다 —
 * 구성품이 될 수 있는 M/B/W 제한은 품목 목록의 `품번` 후보에만 건다
 * (`model/item-classes.ts`).
 */
const CLSS_TP_CD = "L-001";

const FilterFields = () => {
  const {
    clssCd,
    assyCd,
    assyNm,
    assySzNm,
    searchDraft,
    setClss,
    setAssy,
    setSearchDraft,
    commitQuery,
  } = useBomRegistrationStore();
  const sysCodeQuery = useSysCodeByClass(CLSS_TP_CD);
  const itemListQuery = useItemListByClassQuery(clssCd);

  /** 분류는 "전체" 로도 조회할 수 있어야 한다 — 빈 값이면 품번 목록을 전부 부른다 */
  const clssOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(sysCodeQuery.data, {
          code: "clssCd",
          name: "clssDesc",
        }),
        { label: "전체", value: "" },
      ),
    [sysCodeQuery.data],
  );

  const items = useMemo(() => itemListQuery.data ?? [], [itemListQuery.data]);
  /**
   * 상위품번 콤보 — 코드만 넘기고 있어서 코드명 자리에도 코드가 나왔다.
   * 품명과 규격을 함께 보여 준다 — 단, 한 칸에 `품명 / 규격` 으로 이어 붙이면
   * 규격이 잘려 보이므로 규격은 자기 컬럼으로 넘긴다 (2026-09-28).
   */
  // 분류 · 단위도 컬럼으로 함께 (검수3 #70)
  const assyOptions = useMemo(() => toItemOptions(items), [items]);

  const handleAssyChange = (value: string) => {
    const item = items.find((i) => i.itmCd === value);
    setAssy(value, item?.itmNm ?? "", item?.itmSzNm ?? "");
  };

  return (
    // 조건을 두 줄로 (윗줄 분류 · 상위품번 · 검색, 아랫줄 품명 · 규격) — styles.scss
    <div className="bom-registration__filter bom-registration__filter--two-rows">
      <div className="bom-select__wrapper">
        <span className="bom-select__label">분류</span>
        <Select
          className="bom-filter__select"
          data={clssOptions}
          value={clssCd}
          placeholder="전체"
          onChange={setClss}
          loading={sysCodeQuery.isLoading}
        />
      </div>
      <div className="bom-select__wrapper">
        <span className="bom-select__label">상위품번</span>
        <Select
          className="bom-filter__select"
          data={assyOptions}
          value={assyCd}
          placeholder="선택"
          // 칸 이름이 `상위품번` 이라 닫힌 칸에는 코드를 보인다 — 품명은 옆
          // `품명` 칸이 보여 준다. 기본(코드명)이면 두 칸에 같은 품명이 찍혔다
          // (10-06 테스트: 코드 1 · 품명 2 를 고르면 상위품번에 2)
          closedDisplay="code"
          onChange={handleAssyChange}
          loading={itemListQuery.isLoading}
        />
      </div>
      {/* 검색 — 다단계 BOM 의 품번 · 품명으로 거른다 (검수3 #66). 공통 검색 줄을 켜면
          조건 두 줄 아래 셋째 줄이 되어, 윗줄 끝에 둔다. `검색` · Enter 에서 반영 */}
      <div className="bom-select__wrapper">
        <span className="bom-select__label">검색</span>
        <TextBox
          className="filter__search bom-registration__search"
          value={searchDraft}
          showClearButton
          valueChangeEvent="input"
          onValueChange={(val) => setSearchDraft(String(val ?? ""))}
          onEnterKey={commitQuery}
        />
      </div>
      <div className="bom-select__wrapper">
        <span className="bom-select__label">품명</span>
        <Input className="filter__search" value={assyNm} readOnly />
      </div>
      <div className="bom-select__wrapper">
        <span className="bom-select__label">규격</span>
        <Input className="filter__search" value={assySzNm} readOnly />
      </div>
    </div>
  );
};

export const BomRegistration = () => {
  const commitQuery = useBomRegistrationStore((s) => s.commitQuery);

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        search={false}
        onSearchClick={commitQuery}
        children={<FilterFields />}
      />
      <main className="container page-wrapper">
        {/* VER.3 D-2: 두 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          first={<MultiLevelBomList />}
          second={<ItemList />}
          minFirstSize={360}
          minSecondSize={360}
        />
      </main>
    </div>
  );
};
