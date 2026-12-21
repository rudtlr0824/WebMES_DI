import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { requestStatusKeys } from "./api";
import { NonPaymentBillsTable } from "./ui/Table";
import "./styles.scss";

/** [1615] 자재청구 현황 (예전 이름 기타청구서 불출현황 — 검수4 #52) */
export const NonPaymentBills = () => {
  const queryClient = useQueryClient();
  const filterValues = useFilter((s) => s.values);
  const fmDt = String(filterValues.start ?? "");
  const toDt = String(filterValues.end ?? "");
  // 명세 3-1: 시작일이 종료일보다 늦으면 조회하지 않는다
  const validRange = !fmDt || !toDt || fmDt <= toDt;

  // 조회단 `검색` — 목록을 화면에서 거른다 (지우면 원래 목록)
  const [searchText, setSearchText] = useState("");

  // VER.3: 인쇄를 공통 리본으로 이전
  useRegisterRibbon([{ key: "print", onClick: () => window.print() }]);

  return (
    <div className="layout">
      {/* 시안 7470:81109 의 라벨은 `등록일자` (청구등록일자 기준으로 조회) */}
      <FilterGroup
        mainLabel="등록일자"
        onSearchChange={setSearchText}
        onSearchClick={() => {
          const { start, end } = useFilter.getState().values;
          if (start && end && String(start) > String(end)) {
            toast.error("시작일이 종료일보다 늦습니다.");
            return;
          }
          // 기간이 같아도 `검색` 을 누르면 다시 받는다
          void queryClient.invalidateQueries({
            queryKey: requestStatusKeys.all,
          });
        }}
      />
      <main className="container non-payment-bills">
        <NonPaymentBillsTable
          fmDt={fmDt}
          toDt={toDt}
          enabled={validRange}
          searchText={searchText}
        />
      </main>
    </div>
  );
};
