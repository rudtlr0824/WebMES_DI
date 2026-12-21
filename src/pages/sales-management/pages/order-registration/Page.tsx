import { FilterGroup } from "@/features/filter";
import { MasterList } from "./ui/master-list/MasterList";
import { MasterDetails } from "./ui/master-details/MasterDetails";
import { useRef, useState } from "react";
import type { MasterListRowItem } from "./model/types";
import { ResizableLayout } from "@/shared";
import { useTabState } from "@/shared/hooks/useTabState";

export type PageMode = "view" | "create";

export const OrderRegistration = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [selectedRow, setSelectedRow] = useTabState<MasterListRowItem | null>("selectedRow", null);
  const [mode, setMode] = useState<PageMode>("view");
  const [searchText, setSearchText] = useState("");
  /** 방금 등록한 수주 — 목록이 다시 불러와지면 그 행을 연다 */
  const [pendingSlRlseNo, setPendingSlRlseNo] = useState<string | null>(null);
  // 돌아왔을 때 `취소` 가 기억한 수주로 돌아가도록 그 행에서 시작한다
  const lastViewedRow = useRef<MasterListRowItem | null>(selectedRow);

  const handleRowSelect = (row: MasterListRowItem) => {
    lastViewedRow.current = row;
    setSelectedRow(row);
    setMode("view");
  };

  const handleAdd = () => {
    setSelectedRow(null);
    setMode("create");
  };

  const handleCancel = () => {
    setSelectedRow(lastViewedRow.current);
    setMode("view");
  };

  return (
    <div className="layout">
      {/* 구버전 시안 [1301] 3347:50488 — 조회 항목명 `수주일자` (공통 기본값은 작성일자) */}
      <FilterGroup
        mainLabel="수주일자"
        onSearchChange={(v) => setSearchText(v)}
      />
      <main className="container page-wrapper order-registration-page">
        <ResizableLayout
          className="order-registration-page__split"
          first={
            <MasterList
              onRowSelect={handleRowSelect}
              searchText={searchText}
              selectedSlRlseNo={selectedRow?.slRlseNo}
              pendingSlRlseNo={pendingSlRlseNo}
              onPendingHandled={() => setPendingSlRlseNo(null)}
              isAdding={mode === "create"}
            />
          }
          second={
            <MasterDetails
              selectedRow={selectedRow}
              mode={mode}
              onModeChange={setMode}
              onCancel={handleCancel}
              onSaved={(slRlseNo) => {
                // 예전에는 선택을 비워 방금 등록한 수주를 목록에서 찾아야 했다
                setSelectedRow(null);
                setPendingSlRlseNo(slRlseNo);
              }}
              onAdd={handleAdd}
            />
          }
          // VER.3 목록·상세 화면과 같은 비율 — 1920 에서 목록 644 ([1100]·[1103])
          initialRatio={0.3809}
          minFirstSize={360}
          minSecondSize={480}
        />
      </main>
    </div>
  );
};
