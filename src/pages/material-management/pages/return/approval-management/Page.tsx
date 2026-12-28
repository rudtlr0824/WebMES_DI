import { useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ConfirmPopup } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useSysCodeByClass } from "@/entities/sys-code";
import { useSysUserList } from "@/entities/sys-user";
import {
  useApproveSalesReturn,
  useSalesReturnApprovalList,
  useUndoSalesReturnApproval,
} from "@/entities/sales-return";
import { matchesSearch, toApprovalRow } from "./model/map";
import { ApprovalManagementTable } from "./ui/Table";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** 입고창고 이름 — 자재 화면들과 같은 창고 분류 (100 본사창고 …) */
const WAREHOUSE_CLSS_TP_CD = "L-100";

type Action = "approve" | "undo";

const ACTION_TEXT: Record<Action, { label: string; done: string; fail: string }> = {
  approve: { label: "입고승인", done: "입고승인되었습니다.", fail: "입고승인하지 못했습니다." },
  undo: { label: "승인해제", done: "승인해제되었습니다.", fail: "승인해제하지 못했습니다." },
};

/** 서버 업무 오류 문구 — 200 인데 rtnCd 가 OK 가 아니면 그 문구가 Error 로 온다 */
const errorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) return extractApiErrorMessage(error, fallback);
  return error instanceof Error && error.message ? error.message : fallback;
};

/**
 * [1607] 반품 승인관리 — 시안 7347:45304 (유진선 2026-10-22 컬럼 추가),
 * `/inaud/sal/return/approval/*` (노션 [영업관리 신규메뉴 개발 확인건] 5. 반품승인관리).
 *
 * 반품등록관리에서 신청한 반품 상세를 한 건씩 고른다. 승인대기는 `입고승인`(서버가 반품입고를
 * 만들고 재고를 늘린다), 승인완료는 `승인해제`(입고를 지우고 재고를 되돌린다) — 사유 입력 없음,
 * 일괄 처리 없음. 목록은 승인대기 · 승인완료만 (상태 조건을 보내지 않는다).
 * 반품일자는 `검색` 을 눌러야 걸리고, `검색` 칸 글자는 받은 목록을 바로 거른다.
 */
export const ApprovalManagement = () => {
  const [searchText, setSearchText] = useState("");
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 첫 행으로 돌아갔다 (하산 2026-11-10)
  const [selectedId, setSelectedId] = useTabState<string | null>("selectedId", null);
  const [pendingAction, setPendingAction] = useState<Action | null>(null);
  const filterValues = useFilter((s) => s.values);

  const listQuery = useSalesReturnApprovalList({
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
  });

  // 코드 · ID 를 이름으로 ([1303] 반품현황과 같다)
  const warehouseQuery = useSysCodeByClass(WAREHOUSE_CLSS_TP_CD);
  const usersQuery = useSysUserList();
  const names = useMemo(
    () => ({
      warehouse: new Map(
        (warehouseQuery.data ?? []).map((code) => [code.clssCd, code.clssDesc.trim()]),
      ),
      // 사용자 목록의 이름은 `DI 시스템관리자` 처럼 ID 를 앞에 붙여 온다 — 이름만 쓴다
      user: new Map(
        (usersQuery.data ?? [])
          .filter((u) => u.usrId && u.usrN1stNm)
          .map((u) => {
            const id = String(u.usrId);
            const name = u.usrN1stNm.startsWith(`${id} `)
              ? u.usrN1stNm.slice(id.length + 1)
              : u.usrN1stNm;
            return [id, name.trim() || id];
          }),
      ),
    }),
    [warehouseQuery.data, usersQuery.data],
  );

  const allRows = useMemo(
    () => (listQuery.data ?? []).map((item) => toApprovalRow(item, names)),
    [listQuery.data, names],
  );
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return term ? allRows.filter((row) => matchesSearch(row, term)) : allRows;
  }, [allRows, searchText]);
  // 다시 받은 목록(또는 검색)에 고른 줄이 없으면 고른 것이 없는 것으로 본다
  const selectedRow = rows.find((row) => row.id === selectedId) ?? null;

  useEffect(() => {
    if (listQuery.isError) {
      toast.error(
        extractApiErrorMessage(listQuery.error, "반품 승인 목록을 불러오지 못했습니다."),
      );
    }
  }, [listQuery.isError, listQuery.error]);

  const approveMutation = useApproveSalesReturn();
  const undoMutation = useUndoSalesReturnApproval();
  const isWorking = approveMutation.isPending || undoMutation.isPending;

  const run = () => {
    const action = pendingAction;
    setPendingAction(null);
    if (!action || !selectedRow || isWorking) return;
    const target = { rtnNo: selectedRow.rtnNo, rtnSeq: selectedRow.rtnSeq };
    const mutation = action === "approve" ? approveMutation : undoMutation;
    // 실패해도 상태 · 재고를 화면에서 바꾸지 않는다 — 목록은 훅이 다시 받는다
    mutation.mutate(target, {
      onSuccess: () => toast.success(ACTION_TEXT[action].done),
      onError: (error) => toast.error(errorMessage(error, ACTION_TEXT[action].fail)),
    });
  };

  // VER.3: 화면 고유 버튼은 리본 왼쪽 그룹 (UI GUIDE 03. Ribbon). 처리 중에는 둘 다 끈다
  useRegisterRibbon([
    {
      key: "custom",
      id: "receipt-approve",
      label: "입고\n승인",
      onClick: () => setPendingAction("approve"),
      disabled: !selectedRow?.canApprove || isWorking,
    },
    {
      key: "custom",
      id: "approve-cancel",
      label: "승인\n해제",
      onClick: () => setPendingAction("undo"),
      disabled: !selectedRow?.canUndo || isWorking,
    },
    // B 화면 공통 — 리본 끝의 인쇄 (화면 전체)
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout">
      {/* 시안 7347:45304 — 윗줄 `반품일자` [123 ~ 123], 아랫줄 `검색` [270] */}
      <FilterGroup mainLabel="반품일자" onSearchChange={setSearchText} />
      <main className="container approval-management">
        <ApprovalManagementTable
          rows={rows}
          isFetching={listQuery.isFetching}
          selectedId={selectedRow?.id ?? null}
          onSelect={setSelectedId}
        />
      </main>
      <ConfirmPopup
        isOpen={pendingAction !== null}
        text={
          pendingAction
            ? `선택한 반품(${selectedRow?.rtnNo ?? ""} / ${selectedRow?.rtnSeq ?? ""})을 ${ACTION_TEXT[pendingAction].label}하시겠습니까?`
            : ""
        }
        okText={pendingAction ? ACTION_TEXT[pendingAction].label : "확인"}
        cancelText="닫기"
        btnCount="double"
        onCancel={() => setPendingAction(null)}
        onConfirm={run}
      />
    </div>
  );
};
