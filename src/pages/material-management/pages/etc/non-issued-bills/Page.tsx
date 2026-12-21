import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { ResizableLayout } from "@/shared";
import { useRegisterRibbon } from "@/features/ribbon";
import { extractApiErrorMessage } from "@/shared/lib";
import { issueKeys, useIssueMutation } from "./api";
import { InvoiceList } from "./ui/invoice-list/Table";
import { DisbursementManagementTable } from "./ui/disbursement-management/Table";
import { InvoiceListPopup } from "./ui/invoice-list-popup/Popup";
import { DisbursementPopup } from "./ui/disbursement-popup/DisbursementPopup";
import type { IssueItemRow, IssueRequestRow } from "./model/types";
import { useTabState } from "@/shared/hooks/useTabState";

/** 출고 전에 막을 것 — 서버도 다시 확인하지만 잘못된 요청은 보내지 않는다 (명세 API ③) */
function findIssueError(rows: IssueItemRow[]): string | null {
  for (const row of rows) {
    const qty = row.issueQty;
    if (qty === null || !Number.isInteger(qty) || qty < 1) {
      return `출고수량은 1 이상의 정수로 입력해 주세요. (${row.itemCode})`;
    }
    if (row.remainQty !== null && qty > row.remainQty) {
      return `출고수량이 잔량보다 많습니다. (${row.itemCode})`;
    }
  }
  return null;
}

/**
 * [1616] 자재청구 불출 (예전 이름 기타청구서 불출 — 검수4 #52).
 * 왼쪽에서 청구서를 고르고, 오른쪽에서 품목을 체크해 출고수량을 넣은 뒤
 * 리본 `출고` 로 한 번에 출고한다 (`POST /comm/item/out` — 출고번호 하나).
 * 출고를 되돌릴 때는 `출고불출내역` 에서 이력을 지운다.
 */
export const NonIssuedBills = () => {
  const queryClient = useQueryClient();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  /** 팝업을 열 때마다 새로 그린다 — 출고일자는 오늘로, 이력 기간·체크는 처음으로 */
  const [historyKey, setHistoryKey] = useState(0);
  const [releaseKey, setReleaseKey] = useState(0);
  // 조회단 `검색` — 청구서 목록을 화면에서 거른다 (지우면 원래 목록)
  const [searchText, setSearchText] = useState("");
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 첫 행으로 돌아갔다 (하산 2026-11-10)
  const [selectedNo, setSelectedNo] = useTabState<string | null>("selectedNo", null);
  const [checkedRows, setCheckedRows] = useState<IssueItemRow[]>([]);

  const filterValues = useFilter((s) => s.values);
  const fmDt = String(filterValues.start ?? "");
  const toDt = String(filterValues.end ?? "");
  const validRange = !fmDt || !toDt || fmDt <= toDt;

  const issueMutation = useIssueMutation();

  // 다른 청구서를 고르면 체크·입력은 오른쪽 목록이 새로 그려지며 지워진다 (명세 6)
  const handleSelect = useCallback((row: IssueRequestRow | null) => {
    setSelectedNo(row?.id ?? null);
    setCheckedRows([]);
  }, []);

  const openRelease = () => {
    if (!selectedNo) {
      toast.info("청구서를 선택해 주세요.");
      return;
    }
    if (checkedRows.length === 0) {
      toast.info("출고할 품목을 선택해 주세요.");
      return;
    }
    const error = findIssueError(checkedRows);
    if (error) {
      toast.warning(error);
      return;
    }
    setReleaseKey((key) => key + 1);
    setReleaseOpen(true);
  };

  /** 팝업의 `출고` — 실패해도 자동으로 다시 보내지 않는다 (중복 출고 위험) */
  const handleRelease = async ({
    inaudDt,
    locCd,
  }: {
    inaudDt: string;
    locCd: string;
  }) => {
    if (!selectedNo || issueMutation.isPending) return;
    try {
      const result = await issueMutation.mutateAsync({
        rqstItmNo: selectedNo,
        inaudDt,
        locCd,
        items: checkedRows.map((row) => ({
          rqstItmSeq: row.id,
          outQty: row.issueQty as number,
        })),
      });
      setReleaseOpen(false);
      toast.success(
        result?.insrlNo
          ? `출고되었습니다. (출고번호 ${result.insrlNo})`
          : "출고되었습니다.",
      );
    } catch (error) {
      setReleaseOpen(false);
      // 응답이 없으면 서버에서 처리됐는지 알 수 없다 — 다시 누르기 전에 이력부터 본다
      if (isAxiosError(error) && !error.response) {
        toast.error(
          "출고 결과를 확인하지 못했습니다. 다시 출고하기 전에 출고불출내역을 먼저 확인해 주세요.",
        );
        return;
      }
      // 입력한 수량은 그대로 둔다 — 고쳐서 다시 출고할 수 있게 (명세 6)
      toast.error(extractApiErrorMessage(error, "출고하지 못했습니다."));
    }
  };

  // VER.3 [1616] — [1600] 가입고와 같은 구성 (디자이너 2026-07-28).
  // 화면 고유 버튼 2종이 왼쪽 그룹, 인쇄가 오른쪽 그룹.
  useRegisterRibbon([
    {
      key: "custom",
      id: "release-history",
      label: "출고불출\n내역",
      onClick: () => {
        setHistoryKey((key) => key + 1);
        setHistoryOpen(true);
      },
    },
    {
      key: "custom",
      id: "release",
      label: "출고",
      disabled: issueMutation.isPending,
      onClick: openRelease,
    },
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout">
      {/* 시안 7470:80631 의 라벨은 `등록일자` (청구등록일자 기준으로 조회 — [1615] 와 같다) */}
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
          void queryClient.invalidateQueries({ queryKey: issueKeys.all });
        }}
      />
      <main className="page-wrapper container">
        {/* VER.3 D-2: 목록/상세 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          first={
            <InvoiceList
              fmDt={fmDt}
              toDt={toDt}
              enabled={validRange}
              searchText={searchText}
              selectedKey={selectedNo}
              onSelect={handleSelect}
            />
          }
          second={
            <DisbursementManagementTable
              key={selectedNo ?? ""}
              rqstItmNo={selectedNo}
              onCheckedChange={setCheckedRows}
            />
          }
          initialRatio={0.3809}
          minFirstSize={320}
          minSecondSize={480}
        />
      </main>

      <InvoiceListPopup
        key={`history-${historyKey}`}
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
      />
      <DisbursementPopup
        key={`release-${releaseKey}`}
        open={releaseOpen}
        onClose={() => setReleaseOpen(false)}
        onSubmit={(values) => void handleRelease(values)}
        submitting={issueMutation.isPending}
      />
    </div>
  );
};
