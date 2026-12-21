import { useMemo } from "react";
import { FilterGroup, useFilter } from "@/features/filter";
import { useSysCodeByClass } from "@/entities/sys-code";
import { Select } from "@/shared";
import { toCodeOption, withLeadingOption } from "@/shared/utils/code-options";
import { ProductMasterWorkspace } from "./ui/ProductMasterWorkspace";
import {
  PRODUCT_TYPE_CODES,
  PRODUCT_TYPE_FALLBACK_NAMES,
} from "./model/product-type";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** `GET /sys/code/{clss_tp_cd}` — 분류 (시스템분류코드) */
const ITM_GRP_CLSS_CLSS_TP_CD = "L-001";

export const ProductMaster = () => {
  // 구분은 고른 뒤 `검색` 을 눌러야 반영된다 (품목마스터관리와 동일)
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [typeDraft, setTypeDraft] = useTabState("typeDraft", "");
  const [typeApplied, setTypeApplied] = useTabState("typeApplied", "");

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        search={true}
        onSearchClick={() => setTypeApplied(typeDraft)}
        onSearchChange={(val) => {
          // 검색어를 비우면(X) `검색` 없이 바로 전체 목록으로 돌아온다
          if (!val.trim()) {
            const prev = useFilter.getState().values;
            useFilter.getState().setValues({ ...prev, search: "" });
          }
        }}
      >
        <ProductTypeField value={typeDraft} onChange={setTypeDraft} />
      </FilterGroup>
      <main className="page-wrapper container product-master-page">
        <ProductMasterWorkspace productType={typeApplied} />
      </main>
    </div>
  );
};

type ProductTypeFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

/** 조회 조건 구분 — 전체 / 제품(G) / 반제품(W) */
const ProductTypeField = ({ value, onChange }: ProductTypeFieldProps) => {
  const categoryQuery = useSysCodeByClass(ITM_GRP_CLSS_CLSS_TP_CD);

  const options = useMemo(() => {
    const list = categoryQuery.data ?? [];
    const typeOptions = PRODUCT_TYPE_CODES.map((code) => {
      const hit = list.find((row) => String(row.clssCd ?? "").trim() === code);
      const name =
        String(hit?.clssDesc ?? "").trim() || PRODUCT_TYPE_FALLBACK_NAMES[code];
      return toCodeOption(code, name);
    });
    return withLeadingOption(typeOptions, { label: "전체", value: "" });
  }, [categoryQuery.data]);

  return (
    <div className="product-master-filter">
      <span className="product-master-filter__label">구분</span>
      <Select
        className="product-master-filter__select"
        data={options}
        value={value}
        onChange={(v) => onChange(String(v ?? ""))}
        loading={categoryQuery.isLoading}
      />
    </div>
  );
};
