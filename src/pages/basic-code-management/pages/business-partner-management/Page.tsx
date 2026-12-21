import { useMemo } from "react";
import { FilterGroup, useFilter } from "@/features/filter";
import { ResizableLayout } from "@/shared";
import { BusinessPartnerList } from "./ui/business-partner-list/BusinessPartnerList";
import { BusinessPartnerEditor } from "./ui/business-partner-editor/BusinessPartnerEditor";
import { useCoListQuery } from "./api/queries";
import { coItemToBusinessPartner } from "./api/map";

export const BusinessPartnerManagement = () => {
  const listQuery = useCoListQuery();
  const setValues = useFilter((s) => s.setValues);
  const searchTerm = useFilter((s) =>
    String(s.values.search ?? "").trim().toLowerCase(),
  );

  const companies = useMemo(() => {
    const all = (listQuery.data ?? []).map(coItemToBusinessPartner);
    if (!searchTerm) return all;
    return all.filter(
      (c) =>
        (c.businessPartnerCode ?? "").toLowerCase().includes(searchTerm) ||
        (c.businessPartnerName ?? "").toLowerCase().includes(searchTerm),
    );
  }, [listQuery.data, searchTerm]);

  return (
    <div className="layout">
      <FilterGroup
        search={true}
        startDate={false}
        endDate={false}
        onSearchClick={() => void listQuery.refetch()}
        onSearchChange={(val) => {
          // 검색어를 비우면(X) 조회 없이 즉시 전체 목록 표시
          if (!val.trim()) {
            const prev = useFilter.getState().values;
            setValues({ ...prev, search: "" });
          }
        }}
      />
      <main className="page-wrapper container" style={{ overflow: "hidden" }}>
        {/* VER.3 D-2: 목록/편집 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          first={
            <BusinessPartnerList
              companies={companies}
              isLoading={listQuery.isFetching}
            />
          }
          second={<BusinessPartnerEditor />}
          // VER.3 목록·상세 화면과 같은 비율 — 1920 에서 목록 644 ([1100]·[1001]·[1003])
          initialRatio={0.3809}
          minFirstSize={320}
          minSecondSize={420}
        />
      </main>
    </div>
  );
};
