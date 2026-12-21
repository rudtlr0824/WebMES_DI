import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout } from "@/shared";
import { ItemList } from "./ui/item-list/Table";
import { HeldLotList } from "./ui/held-lot-list/Table";
import { UsedLotList } from "./ui/used-lot-list/Table";
import { lotBackTrackKeys } from "./api";
import type { HeldLotRow, ItemRow } from "./model/types";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * [1621] LOT관리 › LOT 추적(역).
 *
 * LOT 에서 거꾸로 올라가는 화면이다 — 품목을 고르면 그 품목이 가진 LOT 이 나오고,
 * LOT 을 고르면 그 LOT 이 들어간 수주·작업지시가 나온다.
 * (정추적은 반대로 수주에서 시작한다.)
 *
 * 조회 조건은 검색어뿐이고 목록 API 에는 검색 파라미터가 없어, 마스터는 화면에서
 * 거른다. `검색` 버튼은 목록을 다시 불러오는 용도로 둔다.
 *
 * API — 김경식 2026-09-08 확인, 세 개 모두 배포되어 있다.
 * - 품목 목록      `GET /inaud/lot/back-track`
 * - 보유 LOT 목록  `GET /inaud/lot/back-track/lot/list`
 * - 투입 LOT 목록  `GET /inaud/lot/back-track/use/list`
 */
export const LotBackTrack = () => {
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState("");
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 첫 행으로 돌아갔다 (하산 2026-11-10)
  const [selectedItem, setSelectedItem] = useTabState<ItemRow | null>("selectedItem", null);
  const [selectedLot, setSelectedLot] = useTabState<HeldLotRow | null>("selectedLot", null);

  // VER.3: 인쇄는 공통 리본으로
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      <FilterGroup
        className="lot-back-track-filter"
        startDate={false}
        endDate={false}
        onSearchChange={setSearchText}
        onSearchClick={() =>
          queryClient.invalidateQueries({ queryKey: lotBackTrackKeys.items() })
        }
      />
      <main className="container lot-back-track">
        {/* 시안 6718:70351 — 왼쪽 품목 목록, 오른쪽에 보유 LOT / 투입 LOT */}
        <ResizableLayout
          axis="x"
          first={
            <ItemList
              searchText={searchText}
              selectedRowKey={selectedItem?.id ?? null}
              onRowSelect={(row) => {
                setSelectedItem(row);
                // 품목이 바뀌면 앞서 고른 LOT 은 이 품목의 것이 아니다
                setSelectedLot(null);
              }}
            />
          }
          second={
            <ResizableLayout
              axis="y"
              first={
                <HeldLotList
                  itemCode={selectedItem?.id ?? null}
                  selectedRowKey={selectedLot?.id ?? null}
                  onRowSelect={setSelectedLot}
                />
              }
              second={
                <UsedLotList
                  itemCode={selectedItem?.id ?? null}
                  lotNo={selectedLot?.lotNo ?? null}
                />
              }
              initialRatio={0.5}
              minFirstSize={200}
              minSecondSize={200}
            />
          }
          // 시안 품목 목록 504 (예전 0.3 → 507)
          initialRatio={0.2981}
          minFirstSize={280}
          minSecondSize={480}
        />
      </main>
    </div>
  );
};
