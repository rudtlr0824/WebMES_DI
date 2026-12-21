import { useMemo } from "react";
import { FilterGroup } from "@/features/filter";
import { useSysCodeByClass } from "@/entities/sys-code";
import { ProductList } from "./ui/product-list/ProductList";
import { ProductEditor } from "./ui/product-editor/ProductEditor";
import { Select, ResizableLayout } from "@/shared";
import { ITM_GRP_CLSS_CLSS_TP_CD } from "./api/constants";
import { mapSysCodeDetailToSelectOptions } from "./api/map-sys-code-options";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

export const ProductMasterManagement = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [itmGrpDraft, setItmGrpDraft] = useTabState("itmGrpDraft", "");
  const [itmGrpApplied, setItmGrpApplied] = useTabState("itmGrpApplied", "");

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        select={true}
        onSearchClick={() => setItmGrpApplied(itmGrpDraft)}
        children={
          <FilterFields value={itmGrpDraft} onChange={setItmGrpDraft} />
        }
      />

      <main className="page-wrapper container">
        {/* VER.3 D-2: 목록/편집 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          first={<ProductList itmGrpClssCdApplied={itmGrpApplied} />}
          second={<ProductEditor itmGrpClssCdApplied={itmGrpApplied} />}
          // 시안(4867:41714) 품목 목록 패널 644 — 1920 화면에서 첫 칸(패널 + 바깥 2px 띠)이
          // 646 이 되는 비율이다: (1704 - 스플리터 8) × 0.3809 = 646. 작은 화면은 같은
          // 비율로 줄어든다 (2026-10-13 결정)
          initialRatio={0.3809}
          minFirstSize={320}
          minSecondSize={420}
        />
      </main>
    </div>
  );
};

type FilterFieldsProps = {
  value: string;
  onChange: (v: string) => void;
};

const FilterFields = ({ value, onChange }: FilterFieldsProps) => {
  const sysCodeItmGrpClssQuery = useSysCodeByClass(ITM_GRP_CLSS_CLSS_TP_CD);

  const grpOptions = useMemo(() => {
    const items = mapSysCodeDetailToSelectOptions(sysCodeItmGrpClssQuery.data);
    // 코드 콤보 목록은 코드 / 코드명 칸을 code · name 에서 읽는다 — label 만
    // 주면 `전체` 행이 빈 줄로 보인다 (거래처별 매입현황과 같은 방식)
    return [{ label: "전체", value: "", code: "", name: "전체" }, ...items];
  }, [sysCodeItmGrpClssQuery.data]);

  return (
    // 아래 줄 `검색` 과 같은 모양 — 라벨 45 · 간격 8 · 입력칸 270×28.
    // 예전에는 BOM등록의 클래스(라벨 14px, 간격 10, 칸 36px)를 빌려 써서
    // 구분 칸과 검색 칸의 시작 위치·높이가 어긋났다
    <div className="item-master-filter__field">
      <span className="filter__label item-master-filter__label">구분</span>
      <Select
        className="item-master-filter__select"
        data={grpOptions}
        value={value}
        onChange={(v) => onChange(String(v ?? ""))}
        loading={sysCodeItmGrpClssQuery.isLoading}
      />
    </div>
  );
};
