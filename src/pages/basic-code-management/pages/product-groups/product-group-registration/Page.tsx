import { FilterGroup, useFilter } from "@/features/filter";
import { ProductGroupTable } from "./ui/Table";

export const ProductGroupRegistration = () => {
  const setValues = useFilter((s) => s.setValues);

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        search={true}
        onSearchChange={(val) => {
          // 검색어를 비우면(X) 조회 없이 즉시 전체 목록 표시
          if (!val.trim()) {
            const prev = useFilter.getState().values;
            setValues({ ...prev, search: "" });
          }
        }}
      />
      <main className="page-wrapper container">
        <ProductGroupTable />
      </main>
    </div>
  );
};
