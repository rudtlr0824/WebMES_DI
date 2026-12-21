import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { TextBox } from "devextreme-react";
import { FilterGroup } from "@/features/filter";
import { Input, Select } from "@/shared";
import type { CodeOption } from "@/shared/utils/code-options";
import type { ReverseFilterValues } from "../../model/types";
import "./styles.scss";

/**
 * 전개 방향(정전개↔역전개)과 전개 깊이(단단계↔다단계)는 각각 한 묶음이라
 * 한쪽을 고르면 다른 쪽 선택이 풀린다 (우현 정 2026-08-19).
 * 덕분에 결과가 한 목록에 섞이지 않아 전개 방식 컬럼도 필요 없다.
 */
const METHOD_PAIR = {
  forwardAll: "reverseAll",
  reverseAll: "forwardAll",
  singleLevel: "multiLevel",
  multiLevel: "singleLevel",
} as const;

type MethodKey = keyof typeof METHOD_PAIR;

/** 메뉴는 2열 그리드 — 왼쪽 정전개/단단계, 오른쪽 역전개/다단계 */
const METHOD_ITEMS: Array<{ key: MethodKey; label: string }> = [
  { key: "forwardAll", label: "정전개" },
  { key: "reverseAll", label: "역전개" },
  { key: "singleLevel", label: "단단계" },
  { key: "multiLevel", label: "다단계" },
];

type ReverseDevelopmentFilterProps = {
  categoryOptions: CodeOption[];
  /** 품목 — 코드/품명/규격을 함께 들고 있다 (`spec` 이 규격) */
  itemOptions: CodeOption[];
  itemsLoading?: boolean;
  /** 화면이 들고 있는 현재 조건 — 입력 칸의 처음 값 */
  values: ReverseFilterValues;
  /** 구분을 고를 때 — 화면은 품목 목록만 그 분류로 거른다 (조회는 `검색` 에서) */
  onCategoryChange?: (category: string) => void;
  onSearch: (filters: ReverseFilterValues) => void;
  /** 검색칸을 비웠을 때 — 다른 조건은 `검색` 을 기다리고 검색어만 바로 푼다 */
  onSearchClear?: () => void;
};

/**
 * VER.3 조회 조건 — 다른 메뉴와 같은 리본(FilterGroup) 안에 들어간다.
 *
 * 2026-09-28 지적 두 가지:
 * 1. 이 화면만 리본을 쓰지 않고 자체 필터 바(직접 그린 SelectBox/TextBox/조회
 *    버튼)를 갖고 있어 다른 메뉴와 생김새가 달랐다. 이제 공용 FilterGroup +
 *    공용 Select/Input 을 쓴다 — 조회 버튼도 공용 `검색` 버튼으로 통일되고,
 *    리본 우측 버튼(인쇄)도 비로소 자리를 잡는다.
 * 2. 품목 칸에 코드명만 한 줄로 나왔다. 이제 코드/품명/규격 3컬럼 목록이고,
 *    고른 품목의 품명·규격을 바로 옆 칸에 펼쳐 보여 준다 (BOM등록과 동일).
 */
export const ReverseDevelopmentFilter = ({
  categoryOptions,
  itemOptions,
  itemsLoading,
  values,
  onCategoryChange,
  onSearch,
  onSearchClear,
}: ReverseDevelopmentFilterProps) => {
  const [isMethodOpen, setIsMethodOpen] = useState(false);
  const [category, setCategory] = useState(values.category);
  const [item, setItem] = useState(values.item);
  const [baseQty, setBaseQty] = useState(values.baseQty);
  const [searchDraft, setSearchDraft] = useState(values.search);
  const [methods, setMethods] = useState<
    Pick<
      ReverseFilterValues,
      "forwardAll" | "reverseAll" | "singleLevel" | "multiLevel"
    >
  >({
    forwardAll: values.forwardAll,
    reverseAll: values.reverseAll,
    singleLevel: values.singleLevel,
    multiLevel: values.multiLevel,
  });

  // 분류를 바꿔 품목 목록에서 사라진 품목은 선택을 비운다 (목록을 받는 중엔 두고 본다)
  useEffect(() => {
    if (itemsLoading || !item) return;
    if (itemOptions.some((o) => o.value === item)) return;
    setItem("");
  }, [itemOptions, itemsLoading, item]);

  /** 고른 품목의 품명·규격 — 읽기 전용 칸에 그대로 보여 준다 */
  const selectedItem = useMemo(
    () => itemOptions.find((o) => o.value === item),
    [itemOptions, item],
  );

  const methodLabel = useMemo(() => {
    const labels: string[] = [];
    if (methods.reverseAll) labels.push("역전개");
    if (methods.multiLevel) labels.push("다단계");
    if (methods.forwardAll) labels.push("정전개");
    if (methods.singleLevel) labels.push("단단계");
    return labels.length ? labels.join("/") : "선택";
  }, [methods]);

  /** `검색` · 검색칸 Enter — 조건을 한꺼번에 화면에 넘긴다 */
  const applySearch = () =>
    onSearch({ category, item, baseQty, ...methods, search: searchDraft });

  /** 켤 때만 짝을 푼다 — 끄면 그 묶음은 아무것도 고르지 않은 상태가 된다 */
  const toggleMethod = (key: MethodKey, checked: boolean) =>
    setMethods((prev) => ({
      ...prev,
      [key]: checked,
      ...(checked ? { [METHOD_PAIR[key]]: false } : null),
    }));

  return (
    <FilterGroup
      startDate={false}
      endDate={false}
      search={false}
      onSearchClick={applySearch}
    >
      <div className="reverse-development-filter">
        <div className="reverse-development-filter__field">
          <span className="reverse-development-filter__label">구분</span>
          <Select
            className="reverse-development-filter__select"
            data={categoryOptions}
            value={category}
            placeholder="전체"
            onChange={(val) => {
              const next = String(val ?? "");
              setCategory(next);
              // 분류가 바뀌면 품목 목록이 달라진다 — 목록만 바로 거르고,
              // 아래 전개 결과는 `검색` 을 눌러야 바뀐다 (2026-11-05)
              onCategoryChange?.(next);
            }}
          />
        </div>

        <div className="reverse-development-filter__field">
          <span className="reverse-development-filter__label">품목</span>
          <Select
            className="reverse-development-filter__select"
            data={itemOptions}
            value={item}
            placeholder="품목 선택"
            loading={itemsLoading}
            // 닫힌 칸에는 코드를 보인다 — 품명은 옆 `품명` 칸이 보여 준다.
            // 기본(코드명)이면 두 칸에 같은 품명이 찍혔다 (10-06 테스트:
            // 0010 · rfrf 를 고르면 품목에 rfrf)
            closedDisplay="code"
            onChange={(val) => setItem(String(val ?? ""))}
          />
        </div>

        <div className="reverse-development-filter__field">
          <span className="reverse-development-filter__label">품명</span>
          <Input
            className="reverse-development-filter__text"
            value={selectedItem?.name ?? ""}
            readOnly
          />
        </div>

        <div className="reverse-development-filter__field">
          <span className="reverse-development-filter__label">규격</span>
          <Input
            className="reverse-development-filter__text"
            value={selectedItem?.spec ?? ""}
            readOnly
          />
        </div>

        <div className="reverse-development-filter__field">
          <span className="reverse-development-filter__label">기준수량</span>
          <Input
            className="reverse-development-filter__qty"
            name="baseQty"
            value={baseQty}
            onChange={(e) => setBaseQty(e.target.value)}
          />
        </div>

        <div className="reverse-development-filter__field">
          <span className="reverse-development-filter__label">전개 방식</span>
          <div className="reverse-development-filter__method">
            <button
              type="button"
              className="reverse-development-filter__method-trigger"
              onClick={() => setIsMethodOpen((prev) => !prev)}
            >
              <span>{methodLabel}</span>
              <ChevronDown
                className="reverse-development-filter__method-arrow"
                size={20}
              />
            </button>
            {isMethodOpen && (
              <div className="reverse-development-filter__method-menu">
                {METHOD_ITEMS.map(({ key, label }) => (
                  <label
                    key={key}
                    className={
                      methods[key]
                        ? undefined
                        : "reverse-development-filter__method-item--off"
                    }
                  >
                    <input
                      type="checkbox"
                      checked={methods[key]}
                      onChange={(e) => toggleMethod(key, e.target.checked)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 검색 — 아랫줄 셋째 자리 (윗줄은 넷이 차 있다). 전개 결과를 품번 · 품명 · 규격으로
            거른다 (검수3 #66). `검색` · Enter 에서 반영, 비우면 바로 전체 */}
        <div className="reverse-development-filter__field">
          <span className="reverse-development-filter__label">검색</span>
          <TextBox
            className="filter__search reverse-development-filter__search"
            value={searchDraft}
            showClearButton
            valueChangeEvent="input"
            onValueChange={(val) => {
              const text = String(val ?? "");
              setSearchDraft(text);
              if (text === "") onSearchClear?.();
            }}
            onEnterKey={applySearch}
          />
        </div>
      </div>
    </FilterGroup>
  );
};
