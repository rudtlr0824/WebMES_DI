import { FilterGroup } from "@/features/filter";
import { ResizableLayout } from "@/shared";
import { useCallback, useState } from "react";
import type { OrderListItem } from "./model/types";
import { OrderListTable } from "./ui/order-list/Table";
import { WorkOrderRegistrationTable } from "./ui/work-order-registration/Table";
import "./styles.scss";

export const CustomProduction = () => {
  const [selectedOrderLine, setSelectedOrderLine] =
    useState<OrderListItem | null>(null);
  const [searchText, setSearchText] = useState("");

  const handleOrderLineSelect = useCallback((row: OrderListItem | null) => {
    setSelectedOrderLine(row);
  }, []);

  return (
    <div className="layout">
      <FilterGroup
        mainLabel="수주일자"
        presetStart="lastYear"
        // 다른 메뉴에 갔다 와도 조회기간 · 검색어가 남는다 (검수3 #29)
        rememberInTab
        onSearchChange={(v) => setSearchText(v)}
      />
      <main className="container custom-production">
        {/* VER.3 D-2: 수주물품 목록 / 작업지시 목록 패널을 스플리터로 함께 리사이즈.
            비율은 시안 [1401] 3820:49346 의 504 : 376 */}
        <ResizableLayout
          axis="y"
          first={
            <OrderListTable
              onLineSelect={handleOrderLineSelect}
              searchText={searchText}
            />
          }
          second={
            <WorkOrderRegistrationTable selectedOrderLine={selectedOrderLine} />
          }
          initialRatio={0.57}
          minFirstSize={260}
          minSecondSize={220}
        />
      </main>
    </div>
  );
};
