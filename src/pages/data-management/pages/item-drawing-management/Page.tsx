import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { DrawingHistoryPanel } from "@/features/drawing-history";
import { ResizableLayout, Select } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";
import { dwgKeys } from "@/entities/dwg";
import { toCodeOptions, withLeadingOption } from "@/shared/utils/code-options";
import { ItemList, type ItemRow } from "./ui/item-list/ItemList";
import { getActivePanel, useItemDrawingStore } from "./model/store";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** 구분 — 품목분류 (시스템 분류코드) */
const ITM_GRP_CLSS_CLSS_TP_CD = "L-001";

/**
 * [1802] 품목도면관리 — 위 품목 목록 `GET /dwg/itm/mst/list`, 아래 제품도면 이력
 * `/dwg/itm/dwg/dtl/*` · 작업표준서 이력 `/dwg/itm/sop/*` (경식님 2026-10-23 노션 답변, 검수3 #47).
 * 예전에는 이 메뉴가 [1801] 한 이력 화면(목데이터)이었고, 두 이력 화면은 금형도면관리에
 * 있었다 — API 에 맞춰 두 화면의 모양을 바꿨다
 */
export const ItemDrawingManagement = () => {
  const queryClient = useQueryClient();
  const [searchText, setSearchText] = useState("");
  // 구분은 `검색` 을 눌러야 반영된다 — 입력값(draft)과 적용값을 나눠 둔다
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [groupDraft, setGroupDraft] = useTabState("groupDraft", "");
  const [group, setGroup] = useTabState("group", "");
  const [selected, setSelected] = useTabState<ItemRow | null>("selected", null);

  const groupQuery = useSysCodeByClass(ITM_GRP_CLSS_CLSS_TP_CD);
  const groupOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(groupQuery.data ?? [], { code: "clssCd", name: "clssDesc" }),
        { label: "전체", value: "" },
      ),
    [groupQuery.data],
  );

  // [1802] 디테일 2개 프로세스 (디자이너 확인 2026-07-14):
  //  행추가 — 디테일 미선택이면 대상 리스트를 드롭다운으로 먼저 고르고,
  //           선택돼 있으면 해당 리스트에 바로 추가
  //  행삭제 — 선택된 디테일의 선택 행 삭제
  const activeDetail = useItemDrawingStore((s) => s.activeDetail);
  const setActiveDetail = useItemDrawingStore((s) => s.setActiveDetail);
  const setProductPanel = useItemDrawingStore((s) => s.setProductPanel);
  const setWorkPanel = useItemDrawingStore((s) => s.setWorkPanel);
  const canRemove = useItemDrawingStore((s) => {
    if (s.activeDetail === "product") return s.productPanel?.canRemove ?? false;
    if (s.activeDetail === "work") return s.workPanel?.canRemove ?? false;
    return false;
  });
  const isDirty = useItemDrawingStore(
    (s) => (s.productPanel?.isDirty ?? false) || (s.workPanel?.isDirty ?? false),
  );

  const addTo = (key: "product" | "work") => () => {
    const s = useItemDrawingStore.getState();
    s.setActiveDetail(key);
    (key === "product" ? s.productPanel : s.workPanel)?.add();
  };

  useRegisterRibbon([
    {
      key: "rowAdd",
      disabled: !selected,
      onClick: () => getActivePanel()?.add(),
      // 디테일 미선택일 때만 대상 선택 드롭다운
      ...(activeDetail === null && {
        menu: [
          { label: "제품도면 이력", onClick: addTo("product") },
          { label: "작업표준서 이력", onClick: addTo("work") },
        ],
      }),
    },
    {
      key: "rowDelete",
      onClick: () => getActivePanel()?.remove(),
      disabled: !canRemove,
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      // 두 이력을 함께 저장한다 — 바뀐 쪽만 요청이 나간다
      onClick: () => {
        const s = useItemDrawingStore.getState();
        if (s.productPanel?.isDirty) s.productPanel.save();
        if (s.workPanel?.isDirty) s.workPanel.save();
      },
      disabled: !isDirty,
    },
  ]);

  const itmCd = selected?.itmCd || null;

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        search={true}
        onSearchChange={setSearchText}
        onSearchClick={() => {
          setGroup(groupDraft);
          // 같은 조건이어도 `검색` 을 누르면 다시 받는다
          void queryClient.invalidateQueries({ queryKey: dwgKeys.all });
        }}
      >
        <div className="bom-registration__filter">
          <div className="bom-select__wrapper">
            {/* 시안 [1802] 6100:54424 — `구분`. 값은 품목분류(L-001) */}
            <span className="bom-select__label">구분</span>
            <Select
              className="bom-filter__select item-drawing-management__filter-select"
              data={groupOptions}
              value={groupDraft}
              onChange={(value) => setGroupDraft(String(value ?? ""))}
              placeholder="전체"
              loading={groupQuery.isLoading}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container item-drawing-management">
        {/* VER.3 D-2: 위(품목 목록) / 아래(제품도면·작업표준서 이력)를 스플리터로
            나누고, 아래 두 이력 패널도 세로 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          axis="y"
          first={
            <ItemList
              groupCd={group}
              searchText={searchText}
              selectedKey={itmCd}
              onSelect={setSelected}
            />
          }
          second={
            <ResizableLayout
              first={
                <DrawingHistoryPanel
                  kind="itmDwg"
                  owner={itmCd}
                  title="제품도면 이력"
                  nameCaption="도면명"
                  nameRequiredText="도면명을 입력해 주세요."
                  selectPromptText="문서목록에서 품목을 선택해 주세요."
                  showNote={false}
                  active={activeDetail === "product"}
                  onActivate={() => setActiveDetail("product")}
                  onRibbonChange={setProductPanel}
                />
              }
              second={
                <DrawingHistoryPanel
                  kind="itmSop"
                  owner={itmCd}
                  title="작업표준서 이력"
                  nameCaption="작업표준서명"
                  selectPromptText="문서목록에서 품목을 선택해 주세요."
                  showNote={false}
                  active={activeDetail === "work"}
                  onActivate={() => setActiveDetail("work")}
                  onRibbonChange={setWorkPanel}
                />
              }
              initialRatio={0.5}
              minFirstSize={320}
              minSecondSize={320}
            />
          }
          // 위아래 444 · 444 — 시안 6100:54438 / 6100:54483
          initialRatio={0.5}
          minFirstSize={200}
          minSecondSize={220}
        />
      </main>
    </div>
  );
};
