import { useState } from "react";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout, Select } from "@/shared";
import { MaterialList } from "./ui/material-list/MaterialList";
import { PaymentDetails } from "./ui/payment-details/PaymentDetails";
import { InventoryWarehouse } from "./ui/inventory-warehouse/InventoryWarehouse";
import "./styles.scss";

const FilterFields = () => {
  return (
    <div className="bom-registration__filter">
      <div className="bom-select__wrapper">
        <span className="bom-select__label">구분</span>
        <Select
          className="bom-filter__select"
          data={[{ label: "전체", value: "1" }]}
          value="1"
        />
      </div>
    </div>
  );
};

export const InventoryStatus = () => {
  // 조회단 `검색` — 자재 목록을 화면에서 거른다 (지우면 원래 목록)
  const [searchText, setSearchText] = useState("");

  // 현황 화면 — 리본은 인쇄 하나 ([1617] 현재고현황과 같게)
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      {/* VER.3 [1617] 현재고현황과 같은 배치 — 윗줄 `기준전월이월` · `구분`, 아랫줄 공통
          `검색`. 예전에는 공통 검색을 끄고 따로 만든 검색칸(입력해도 아무 일 없음)을
          한 줄에 두었다 */}
      <FilterGroup
        mainLabel="기준전월이월"
        endDate={false}
        onSearchChange={setSearchText}
        children={<FilterFields />}
      />
      <main className="container inventory-status">
        {/* VER.3 D-2: 위(자재 목록) / 아래(수불 내역 + 창고)를 스플리터로 나누고,
            아래 두 패널도 세로 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          axis="y"
          first={<MaterialList searchText={searchText} />}
          second={
            <ResizableLayout
              first={<PaymentDetails />}
              second={<InventoryWarehouse />}
              initialRatio={0.7}
              minFirstSize={420}
              minSecondSize={280}
            />
          }
          initialRatio={0.55}
          minFirstSize={200}
          minSecondSize={220}
        />
      </main>
    </div>
  );
};
