import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { DrawingHistoryPanel } from "@/features/drawing-history";
import { ResizableLayout } from "@/shared";
import { dwgKeys } from "@/entities/dwg";
import { moldCodeQueryKeys } from "@/pages/basic-code-management/pages/mold-code-management/api";
import type { MoldCode } from "@/pages/basic-code-management/pages/mold-code-management/model/types";
import { MoldList } from "./ui/mold-list/MoldList";
import { useMoldDrawingRibbon } from "./model/store";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * 금형도면관리 — 위 금형 목록 `GET /cd/mold`, 아래 금형도면 이력 `/dwg/mold/dwg/*`
 * (경식님 2026-10-23 노션 답변, 검수3 #48). 예전에는 이 메뉴가 [1802] 두 이력 화면
 * (목데이터)이었다 — 금형 도면은 이력 하나라 [1801] 한 이력 모양으로 바꿨다.
 * 조회단 `분류` 는 금형에 맞는 값이 없어 빼고, `검색` 칸으로 위 목록을 거른다
 */
export const MoldDrawingManagement = () => {
  const queryClient = useQueryClient();
  const [searchText, setSearchText] = useState("");
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [selected, setSelected] = useTabState<MoldCode | null>("selected", null);

  // VER.3: 금형도면 이력(Detail) 패널의 추가/삭제/저장을 공통 리본으로 이전 —
  // 디테일 그리드라 행추가/행삭제 매핑. 핸들러는 패널에 유지하고 스토어 버스로 읽는다.
  const isDirty = useMoldDrawingRibbon((s) => s.detailRibbon?.isDirty ?? false);
  const canRemove = useMoldDrawingRibbon((s) => s.detailRibbon?.canRemove ?? false);
  const setDetailRibbon = useMoldDrawingRibbon((s) => s.setDetailRibbon);
  useRegisterRibbon([
    {
      key: "rowAdd",
      disabled: !selected,
      onClick: () => useMoldDrawingRibbon.getState().detailRibbon?.add(),
    },
    {
      key: "rowDelete",
      onClick: () => useMoldDrawingRibbon.getState().detailRibbon?.remove(),
      disabled: !canRemove,
    },
    {
      key: "save",
      onClick: () => useMoldDrawingRibbon.getState().detailRibbon?.save(),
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
        search={true}
        onSearchChange={setSearchText}
        onSearchClick={() => {
          // 같은 조건이어도 `검색` 을 누르면 다시 받는다
          void queryClient.invalidateQueries({ queryKey: moldCodeQueryKeys.moldList() });
          void queryClient.invalidateQueries({ queryKey: dwgKeys.all });
        }}
      />
      <main className="container mold-drawing-management">
        <ResizableLayout
          axis="y"
          className="mold-drawing-management__split"
          first={
            <MoldList
              searchText={searchText}
              selectedKey={selected?.id ?? null}
              onSelect={setSelected}
            />
          }
          second={
            <DrawingHistoryPanel
              kind="mold"
              owner={selected?.moldNo || null}
              title="금형도면이력"
              nameCaption="금형도면명"
              nameRequiredText="금형도면명을 입력해 주세요."
              selectPromptText="금형목록에서 금형을 선택해 주세요."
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
