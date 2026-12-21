import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout } from "@/shared";
import { ItemList } from "./ui/item-list/Table";
import { LotList } from "./ui/lot-list/Table";
import { LotInaudList } from "./ui/lot-inaud-list/Table";
import { lotStockKeys } from "./api";
import type { ItemRow, LotRow } from "./model/types";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * [1619] LOT관리 › LOT 재고.
 *
 * 품목을 고르면 그 품목이 가진 LOT 이 나오고, LOT 을 고르면 그 LOT 의 수불내역이
 * 나온다. LOT 추적(역) 과 구조는 같고 아래 목록이 다르다 — 저쪽은 LOT 이 들어간
 * 수주·작업지시를, 여기는 LOT 자체의 날짜별 입·출고를 보여 준다.
 *
 * 조회 조건은 검색어뿐이고 목록 API 에는 검색 파라미터가 없어, 마스터는 화면에서
 * 거른다. `검색` 버튼은 목록을 다시 불러오는 용도로 둔다.
 *
 * API — 김경식 2026-09-08 확인
 * - 품목 목록      `GET /inaud/lot/stock/mast`
 * - LOT 목록       `GET /inaud/lot/stock/list`
 * - LOT 수불내역   `GET /inaud/lot/stock/list/detail`
 */
export const LotStock = () => {
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState("");
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 첫 행으로 돌아갔다 (하산 2026-11-10)
  const [selectedItem, setSelectedItem] = useTabState<ItemRow | null>("selectedItem", null);
  const [selectedLot, setSelectedLot] = useTabState<LotRow | null>("selectedLot", null);

  // VER.3: 인쇄는 공통 리본으로
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        onSearchChange={setSearchText}
        onSearchClick={() =>
          queryClient.invalidateQueries({ queryKey: lotStockKeys.items() })
        }
      />
      <main className="container lot-stock">
        {/* 시안 6718:69807 — 왼쪽 품목 목록, 오른쪽에 LOT 목록 / LOT 수불내역 */}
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
                <LotList
                  itemCode={selectedItem?.id ?? null}
                  selectedRowKey={selectedLot?.id ?? null}
                  onRowSelect={setSelectedLot}
                />
              }
              second={
                <LotInaudList
                  itemCode={selectedItem?.id ?? null}
                  lotNo={selectedLot?.lotNo ?? null}
                />
              }
              initialRatio={0.5}
              minFirstSize={200}
              minSecondSize={200}
            />
          }
          // 시안 품목 목록 644 (0.3809)
          initialRatio={0.3809}
          minFirstSize={320}
          minSecondSize={480}
        />
      </main>
    </div>
  );
};
