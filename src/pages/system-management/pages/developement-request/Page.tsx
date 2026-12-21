import { useState } from "react";
import { FilterGroup } from "@/features/filter";
import { useUpdateDevelopmentStore } from "@/features/development/update/model";
import {
  DevelopmentRequestDetails,
  DevelopementRequestEditor,
  DevelopmentRequestTable,
} from "./ui";
import { ResizableLayout } from "@/shared";

export const DevelopementRequest = () => {
  const { selectedDevelopment } = useUpdateDevelopmentStore();
  // 조회단 `검색` — `검색` · Enter 에서 목록을 거르고, 지우면 바로 전체 (검수3 #66.
  // 칸은 있었는데 목록에 이어져 있지 않았다)
  const [searchText, setSearchText] = useState("");
  return (
    <div className="layout">
      <FilterGroup onSearchChange={setSearchText} />
      <main className="page-wrapper container development-request-page">
        <ResizableLayout
          className="development-request-page__split"
          first={<DevelopmentRequestTable searchText={searchText} />}
          second={
            !selectedDevelopment ? (
              <DevelopementRequestEditor />
            ) : (
              <DevelopmentRequestDetails />
            )
          }
          // 시안 목록 패널 644 (1920 기준, 7026:73118) — [1003]·[1100] 과 같은 비율, 작은 화면에서는 비례 축소
          initialRatio={0.3809}
          minFirstSize={320}
          minSecondSize={480}
        />
      </main>
    </div>
  );
};
