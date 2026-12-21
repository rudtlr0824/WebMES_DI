import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { EquipmentMoldLinkWorkspace } from "./ui/EquipmentMoldLinkWorkspace";
import "../product-master/styles.scss";
import "./styles.scss";

export const EquipmentMoldLink = () => {
  const setValues = useFilter((s) => s.setValues);
  // VER.3 리본 — 연계 추가·해제는 목록 사이 이동 버튼이 하므로 인쇄만 둔다
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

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
      <main className="page-wrapper container equipment-mold-link-page">
        <EquipmentMoldLinkWorkspace />
      </main>
    </div>
  );
};
