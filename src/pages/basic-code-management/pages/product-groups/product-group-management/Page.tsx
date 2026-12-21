import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout } from "@/shared";
import { ProductMajorCategory } from "./ui/major-category/MajorCategory";
import { ProductSecondaryClassification } from "./ui/secondary-classification/SecondaryClassification";
import { useProductGroupManagementStore } from "./model/store";

export const ProductGroupManagement = () => {
  const setSearch = useProductGroupManagementStore((s) => s.setSearch);
  const triggerQuery = useProductGroupManagementStore((s) => s.triggerQuery);

  // VER.3: 두 패널(대분류=Master, 중분류=Detail)의 버튼을 공통 리본으로 합쳐 등록.
  // 추가=대분류, 행추가=중분류, 인쇄=화면 전체, 저장=변경된 패널을 함께 저장 (UI GUIDE 03. Ribbon)
  const detailCanAdd = useProductGroupManagementStore(
    (s) => s.detailRibbon?.canAdd ?? false,
  );
  const isSaving = useProductGroupManagementStore(
    (s) =>
      (s.masterRibbon?.isSaving ?? false) || (s.detailRibbon?.isSaving ?? false),
  );
  const hasDirty = useProductGroupManagementStore(
    (s) =>
      (s.masterRibbon?.isDirty ?? false) ||
      (s.detailRibbon?.isDirty ?? false),
  );
  useRegisterRibbon([
    {
      key: "add",
      onClick: () =>
        useProductGroupManagementStore.getState().masterRibbon?.add(),
    },
    {
      key: "rowAdd",
      onClick: () =>
        useProductGroupManagementStore.getState().detailRibbon?.add(),
      disabled: !detailCanAdd,
    },
    // 리본 `인쇄` 는 두지 않는다 (하산 2026-11-18 수정사항 7쪽 "print button olib tashlaysiz").
    // 예전에는 "'인쇄' 버튼은 모든 화면에 있습니다" (유진선 2026-08-07) 에 따라 두었다
    {
      key: "save",
      onClick: () => {
        const s = useProductGroupManagementStore.getState();
        if (s.masterRibbon?.isDirty) void s.masterRibbon.save();
        if (s.detailRibbon?.isDirty) void s.detailRibbon.save();
      },
      disabled: !hasDirty || isSaving,
    },
  ]);

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        searchLabel="검색"
        onSearchChange={(v) => setSearch(v)}
        onSearchClick={triggerQuery}
      />
      <main className="container page-wrapper product-group-management-page">
        <ResizableLayout
          className="product-group-management-page__split"
          first={<ProductMajorCategory />}
          second={<ProductSecondaryClassification />}
          minFirstSize={360}
          minSecondSize={360}
        />
      </main>
    </div>
  );
};
