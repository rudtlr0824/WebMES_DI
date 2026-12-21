import {
  memo,
  useCallback,
  useMemo,
  useRef,
  type HTMLAttributes,
  type RefObject,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { useFilter } from "@/features/filter/model/useFilter";
import { useContainerWidth } from "@/shared/hooks/useContainerWitdth";
import { useTabState } from "@/shared/hooks/useTabState";
import { SampleSplitter } from "@/shared";
import { useResizable } from "react-resizable-layout";
import { getItemList } from "@/entities/item/api/api.service";
import type { WipRow } from "./model/types";
import { WipList } from "./ui/wip-list/WipList";
import { InspectionItemsPanel } from "./ui/inspection-items/InspectionItemsPanel";
import { PdfViewerPanel } from "./ui/pdf-viewer/PdfViewerPanel";
import { useSelfInspectionRibbon } from "./model/store";
import "./styles.scss";

// 스플리터를 끄는 동안 위치가 바뀔 때마다 이 화면이 다시 그려진다. 세 패널은 받는 값이 그대로면
// 다시 그리지 않는다 — 전에는 움직임마다 표 두 개와 PDF 패널을 다시 그려 끌기가 다른 메뉴보다
// 느렸다 (하산 2026-12-03, 움직임 한 번에 약 110ms)
const WipListPanel = memo(WipList);
const InspectionPanel = memo(InspectionItemsPanel);
const PdfPanel = memo(PdfViewerPanel);

const WIP_LIST_MIN_PX = 440;
const WIP_LIST_RESERVED_RIGHT_PX = 320;

function rowMatchesSearch(row: WipRow, term: string): boolean {
  if (!term) return true;
  const hay = [row.itmCd, row.itmNm, row.itmSzNm].join(" ").toLowerCase();
  return hay.includes(term);
}

type SelfInspectionBodyProps = {
  containerWidth: number;
};

const SelfInspectionBody = ({ containerWidth }: SelfInspectionBodyProps) => {
  const filterValues = useFilter((s) => s.values);
  const searchTerm = useMemo(
    () =>
      String(filterValues.search ?? "")
        .trim()
        .toLowerCase(),
    [filterValues.search],
  );

  const { data: wipList = [], isLoading } = useQuery({
    queryKey: ["item-list", "W"],
    queryFn: () => getItemList("W"),
    select: (rows) =>
      rows.map((r) => ({
        itmCd: r.itmCd,
        itmNm: r.itmNm,
        itmSzNm: r.itmSzNm,
      })),
  });

  const filteredWips = useMemo(
    () => wipList.filter((r) => rowMatchesSearch(r, searchTerm)),
    [wipList, searchTerm],
  );

  // 다른 메뉴에 갔다 와도 고른 재공품이 남는다 (검수3 #29)
  const [selectedItmCd, setSelectedItmCd] = useTabState<string | null>("wipItmCd", null);

  const resolvedItmCd = useMemo(() => {
    if (filteredWips.length === 0) return null;
    if (
      selectedItmCd != null &&
      filteredWips.some((r) => r.itmCd === selectedItmCd)
    ) {
      return selectedItmCd;
    }
    return filteredWips[0].itmCd;
  }, [filteredWips, selectedItmCd]);

  const resolvedWipRow = useMemo(
    () => filteredWips.find((r) => r.itmCd === resolvedItmCd) ?? null,
    [filteredWips, resolvedItmCd],
  );

  const maxWipWidth = Math.max(
    WIP_LIST_MIN_PX,
    containerWidth - WIP_LIST_RESERVED_RIGHT_PX - 16,
  );
  // 시안 6098:50548 — 재공품 리스트 644 · 스플리터 8 · 오른쪽 1052 (1920 기준).
  // 예전 0.28 은 477 이었다
  const initialWipWidth = Math.min(
    maxWipWidth,
    Math.max(WIP_LIST_MIN_PX, Math.round((containerWidth - 8) * 0.38)),
  );

  // 폭은 왼쪽 칸의 왼쪽 끝부터 잰다. containerRef 가 없으면 라이브러리가 창의 왼쪽 끝부터
  // 재서, 끄는 순간 스플리터가 사이드바 폭만큼(메뉴 고정 시 316px) 오른쪽으로 튀었다
  // (하산 2026-12-03 영상)
  const leftRailRef = useRef<HTMLDivElement>(null);
  const { position, separatorProps, isDragging } = useResizable({
    axis: "x",
    initial: initialWipWidth,
    min: WIP_LIST_MIN_PX,
    max: maxWipWidth,
    containerRef: leftRailRef as RefObject<HTMLElement>,
  });
  const splitterProps = separatorProps as HTMLAttributes<HTMLDivElement>;

  const handleSelectWip = useCallback((row: WipRow) => {
    setSelectedItmCd(row.itmCd);
  }, [setSelectedItmCd]);

  return (
    <>
      <div className="self-inspection__left-rail" ref={leftRailRef}>
        <div className="self-inspection__wip-size" style={{ width: position }}>
          <WipListPanel
            rows={filteredWips}
            selectedItmCd={resolvedItmCd}
            onSelectWip={handleSelectWip}
            isLoading={isLoading}
          />
        </div>
        <SampleSplitter
          {...splitterProps}
          onPointerDown={(e) => {
            splitterProps.onPointerDown?.(e);
            // 포인터를 스플리터에 묶는다 — 버튼을 PDF(iframe) 위에서 놓아도 pointerup 이 이
            // 문서로 와서 끌기가 반드시 끝난다
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          isDragging={isDragging}
        />
      </div>
      <div
        className={`self-inspection__right${isDragging ? " self-inspection__right--resizing" : ""}`}
      >
        <InspectionPanel selectedItmCd={resolvedItmCd} />
        <PdfPanel wipRow={resolvedWipRow} />
      </div>
    </>
  );
};

export const SelfInspectionItemManagement = () => {
  const { ref, width } = useContainerWidth();
  const setFilterValues = useFilter((s) => s.setValues);
  const canAdd = useSelfInspectionRibbon((s) => s.inspection?.canAdd ?? false);
  const canDelete = useSelfInspectionRibbon(
    (s) => s.inspection?.canDelete ?? false,
  );
  const canSave = useSelfInspectionRibbon(
    (s) => s.inspection?.canSave ?? false,
  );
  const canPrint = useSelfInspectionRibbon((s) => s.pdf?.canPrint ?? false);

  useRegisterRibbon([
    {
      key: "rowAdd",
      onClick: () => useSelfInspectionRibbon.getState().inspection?.addRow(),
      disabled: !canAdd,
    },
    {
      key: "rowDelete",
      onClick: () =>
        useSelfInspectionRibbon.getState().inspection?.deleteRow(),
      disabled: !canDelete,
    },
    {
      key: "print",
      onClick: () => useSelfInspectionRibbon.getState().pdf?.print(),
      disabled: !canPrint,
    },
    {
      key: "save",
      onClick: () => void useSelfInspectionRibbon.getState().inspection?.save(),
      disabled: !canSave,
    },
  ]);

  return (
    <div className="layout self-inspection-item-management-page">
      <FilterGroup
        startDate={false}
        endDate={false}
        search
        // 다른 메뉴에 갔다 와도 검색어가 남는다 (검수3 #29)
        rememberInTab
        onSearchChange={(val) => {
          if (!val)
            setFilterValues({ ...useFilter.getState().values, search: "" });
        }}
      />
      <main
        className="page-wrapper container self-inspection-item-management"
        ref={ref}
      >
        {width > 0 && <SelfInspectionBody containerWidth={width} />}
      </main>
    </div>
  );
};
