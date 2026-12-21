import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { MajorCategory } from "./ui/major-category/MajorCategory";
import { SecondaryClassification } from "./ui/secondary-classification/SecondaryClassification";
import {
  queryKeys as sysCodeQueryKeys,
  useSysCodeList,
} from "@/entities/sys-code";
import { useSystemClassificationRibbon } from "./model/store";
import { ConfirmPopup, ResizableLayout } from "@/shared";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

export const SystemClassification = () => {
  const queryClient = useQueryClient();
  const { data: codeList = [], isSuccess: codeListLoaded } = useSysCodeList();
  // 고른 대분류는 탭에 기억한다 — 다른 메뉴에 갔다 오면 첫 줄로 돌아갔다 (하산 2026-11-10)
  const [selectedClssTpCd, setSelectedClssTpCd] = useTabState<string | null>(
    "selectedClssTpCd",
    null,
  );
  /**
   * 중분류에 저장 안 한 행이 있는데 다른 대분류를 누르면 먼저 묻는다.
   * 예전에는 묻지 않고 넘어갔고, 새 행이 다음 대분류 목록에 따라가 붙어
   * 보이다가 저장하면 원래 대분류로 들어갔다 (2026-09-29 확인).
   */
  const [pendingClssTpCd, setPendingClssTpCd] = useState<string | null>(null);
  /** `취소` 뒤 대분류 그리드의 선택을 원래 행으로 되돌리는 신호 */
  const [selectionResync, setSelectionResync] = useState(0);
  /** 조회단 `검색` 글자 — 입력하는 대로 대분류 목록을 거른다 */
  const [searchText, setSearchText] = useState("");

  const handleSelectClssTp = (next: string | null) => {
    if (next === selectedClssTpCd) return;
    const middle = useSystemClassificationRibbon.getState().middleRibbon;
    if (next && middle?.isDirty) {
      setPendingClssTpCd(next);
      return;
    }
    setSelectedClssTpCd(next);
  };

  useEffect(() => {
    // 받기 전에는 건드리지 않는다 — 빈 목록으로 보면 탭에 기억한 대분류가 지워진다
    if (!codeListLoaded) return;
    if (codeList.length === 0) {
      setSelectedClssTpCd(null);
      return;
    }
    setSelectedClssTpCd((current) => {
      if (current != null) {
        const exists = codeList.some((r) => r.clssTpCd === current);
        if (exists) return current;
      }
      const first = codeList[0]?.clssTpCd?.trim();
      return first || null;
    });
  }, [codeList, codeListLoaded]);

  // VER.3: 두 패널(대분류=Master, 중분류=Detail)의 버튼을 공통 리본으로 합쳐 등록.
  // 추가 · 삭제=대분류, 행추가 · 행삭제=중분류, 저장=변경된 패널을 함께 저장 (UI GUIDE 03. Ribbon).
  // 삭제 · 행삭제는 저장 안 한 새 행만 뺀다 — 시스템분류 삭제 API 가 없다 (검수3 메모)
  const majorCanAdd = useSystemClassificationRibbon(
    (s) => s.majorRibbon?.canAdd ?? false,
  );
  const middleCanAdd = useSystemClassificationRibbon(
    (s) => s.middleRibbon?.canAdd ?? false,
  );
  const majorCanRemove = useSystemClassificationRibbon(
    (s) => s.majorRibbon?.canRemove ?? false,
  );
  const middleCanRemove = useSystemClassificationRibbon(
    (s) => s.middleRibbon?.canRemove ?? false,
  );
  const isSaving = useSystemClassificationRibbon(
    (s) =>
      (s.majorRibbon?.isSaving ?? false) || (s.middleRibbon?.isSaving ?? false),
  );
  const hasDirty = useSystemClassificationRibbon(
    (s) =>
      (s.majorRibbon?.isDirty ?? false) || (s.middleRibbon?.isDirty ?? false),
  );
  useRegisterRibbon([
    {
      key: "add",
      onClick: () =>
        useSystemClassificationRibbon.getState().majorRibbon?.add(),
      disabled: !majorCanAdd,
    },
    {
      key: "delete",
      onClick: () =>
        useSystemClassificationRibbon.getState().majorRibbon?.remove(),
      disabled: !majorCanRemove,
    },
    {
      key: "rowAdd",
      onClick: () =>
        useSystemClassificationRibbon.getState().middleRibbon?.add(),
      disabled: !middleCanAdd,
    },
    {
      key: "rowDelete",
      onClick: () =>
        useSystemClassificationRibbon.getState().middleRibbon?.remove(),
      disabled: !middleCanRemove,
    },
    // 리본 인쇄 = 전체 화면 인쇄 (유진선 2026-08-07: 인쇄 버튼은 모든 화면에)
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      onClick: () => {
        const s = useSystemClassificationRibbon.getState();
        if (s.majorRibbon?.isDirty) void s.majorRibbon.save();
        if (s.middleRibbon?.isDirty) void s.middleRibbon.save();
      },
      disabled: !hasDirty || isSaving,
    },
  ]);

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        onSearchChange={setSearchText}
        onSearchClick={() => {
          queryClient.invalidateQueries({ queryKey: sysCodeQueryKeys.list() });
          if (selectedClssTpCd?.trim()) {
            queryClient.invalidateQueries({
              queryKey: sysCodeQueryKeys.detail(selectedClssTpCd),
            });
          }
        }}
      />
      <main className="container page-wrapper system-classification-page">
        <ResizableLayout
          className="system-classification-page__split"
          first={
            <MajorCategory
              selectedClssTpCd={selectedClssTpCd}
              onSelectClssTp={handleSelectClssTp}
              selectionResync={selectionResync}
              searchText={searchText}
            />
          }
          second={<SecondaryClassification clssTpCd={selectedClssTpCd} />}
          minFirstSize={360}
          minSecondSize={360}
        />
      </main>
      <ConfirmPopup
        isOpen={pendingClssTpCd !== null}
        text="저장되지 않은 변경사항이 있습니다. 페이지를 이동하시겠습니까?"
        btnCount="double"
        cancelText="취소"
        okText="이동"
        onCancel={() => {
          setPendingClssTpCd(null);
          setSelectionResync((n) => n + 1);
        }}
        onConfirm={() => {
          setSelectedClssTpCd(pendingClssTpCd);
          setPendingClssTpCd(null);
        }}
      />
    </div>
  );
};
