import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout, Select } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { dwgKeys } from "@/entities/dwg";
import { toCodeOptions, withLeadingOption } from "@/shared/utils/code-options";
import { equipmentCodeQueryKeys } from "@/pages/basic-code-management/pages/equipment-code/api";
import type { EquipmentCode } from "@/pages/basic-code-management/pages/equipment-code/model/types";
import { EquipmentHistory } from "./ui/equipment-history/EquipmentHistory";
import { DrawingHistoryPanel } from "@/features/drawing-history";
import { useEquipmentManagementRibbon } from "./model/store";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** 설비유형 — 설비코드관리와 같은 시스템 분류코드 */
const EQ_TYPE_CLASS_CODE = "L-700";

/**
 * [1803] 설비도면관리 — 위 `설비도면이력관리` 는 `GET /cd/eq`, 아래 `설비도면이력상세` 는
 * `/dwg/eq/dwg/*` (경식님 2026-10-23 노션 답변, 검수3 #49). 예전에는 목데이터였다
 */
export const EquipmentManagement = () => {
  const queryClient = useQueryClient();
  const [searchText, setSearchText] = useState("");
  // 구분은 `검색` 을 눌러야 반영된다 — 입력값(draft)과 적용값을 나눠 둔다
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [eqTypeDraft, setEqTypeDraft] = useTabState("eqTypeDraft", "");
  const [eqType, setEqType] = useTabState("eqType", "");
  const [selected, setSelected] = useTabState<EquipmentCode | null>("selected", null);

  const eqTypeQuery = useSysCodeByClass(EQ_TYPE_CLASS_CODE);
  const eqTypeOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(eqTypeQuery.data ?? [], { code: "clssCd", name: "clssDesc" }),
        { label: "전체", value: "" },
      ),
    [eqTypeQuery.data],
  );

  // VER.3: 설비도면 이력(Detail) 패널의 추가/삭제/저장을 공통 리본으로 이전 —
  // 디테일 그리드라 행추가/행삭제 매핑. 핸들러는 패널에 유지하고 스토어 버스로 읽는다.
  const isDirty = useEquipmentManagementRibbon(
    (s) => s.detailRibbon?.isDirty ?? false,
  );
  const canRemove = useEquipmentManagementRibbon(
    (s) => s.detailRibbon?.canRemove ?? false,
  );
  const setDetailRibbon = useEquipmentManagementRibbon((s) => s.setDetailRibbon);
  useRegisterRibbon([
    {
      key: "rowAdd",
      disabled: !selected,
      onClick: () =>
        useEquipmentManagementRibbon.getState().detailRibbon?.add(),
    },
    {
      key: "rowDelete",
      onClick: () =>
        useEquipmentManagementRibbon.getState().detailRibbon?.remove(),
      disabled: !canRemove,
    },
    {
      key: "save",
      onClick: () =>
        useEquipmentManagementRibbon.getState().detailRibbon?.save(),
      disabled: !isDirty,
    },
    // 인쇄 — 화면 전체 (시안 [1802] 6100:54434 리본 맨 끝)
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        // 옛 시안에 `검색` 칸이 있다 — 위 설비 목록을 거른다
        search={true}
        onSearchChange={setSearchText}
        onSearchClick={() => {
          setEqType(eqTypeDraft);
          // 같은 조건이어도 `검색` 을 누르면 다시 받는다
          void queryClient.invalidateQueries({ queryKey: equipmentCodeQueryKeys.all });
          void queryClient.invalidateQueries({ queryKey: dwgKeys.all });
        }}
      >
        <div className="bom-registration__filter">
          <div className="bom-select__wrapper">
            {/* 옛 시안 [1803] 3993:36817 — `구분` (전에는 `분류`). 값은 설비유형(L-700) */}
            <span className="bom-select__label">구분</span>
            <Select
              className="bom-filter__select equipment-management__filter-select"
              data={eqTypeOptions}
              value={eqTypeDraft}
              onChange={(value) => setEqTypeDraft(String(value ?? ""))}
              placeholder="전체"
              loading={eqTypeQuery.isLoading}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container equipment-management">
        <ResizableLayout
          axis="y"
          className="equipment-management__split"
          first={
            <EquipmentHistory
              searchText={searchText}
              eqTpCd={eqType}
              selectedKey={selected?.id ?? null}
              onSelect={setSelected}
            />
          }
          second={
            // 제목은 옛 시안 [1803] 3993:36939 `설비도면 이력 상세`
            <DrawingHistoryPanel
              kind="eq"
              owner={selected?.prodEqNo || null}
              title="설비도면이력상세"
              nameCaption="설비도면명"
              selectPromptText="설비도면이력관리에서 설비를 선택해 주세요."
              onRibbonChange={setDetailRibbon}
            />
          }
          // 위아래 반반 — [1801] · [1802] 와 같은 시안 비율 (6100:54438 / 6100:54483)
          initialRatio={0.5}
          minFirstSize={200}
          minSecondSize={200}
        />
      </main>
    </div>
  );
};
