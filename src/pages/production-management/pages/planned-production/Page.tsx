import { useCallback, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ConfirmPopup, toCodeOptions } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useAuthStore } from "@/entities/auth";
import { toSysUserNames, useSysUserList } from "@/entities/sys-user";
import {
  plannedProductionKeys,
  useCreateProdPlnMutation,
  useDeleteProdPlnMutation,
  useUpdateProdPlnMutation,
} from "./api";
import {
  PlannedProductionTable,
  type PlannedProductionHandle,
} from "./ui/Table";
import type { PlannedOrderRow } from "./model/types";
import "./styles.scss";

/**
 * 사업장 — 다른 화면과 같은 본사 `001` (가입고 · 자재청구 불출의 재고 기준과 같다).
 * L-999 작업장 코드 `100` 을 보내면 등록이 500 으로 실패한다 (2026-10-29 확인)
 */
const AREA_CD = "001";

/**
 * [1400] 계획생산 작업지시 (검수3 #34 — `/man/prod/pln/*` 연동).
 * 기준일자로 작업지시를 조회하고, 리본 `추가` 로 행을 더해 품번·작업수량·담당자를
 * 넣은 뒤 `저장` 한다. 저장된 행도 지시일자·작업수량·담당자·비고를 고칠 수 있고,
 * `삭제` 는 확인 뒤 바로 지운다.
 */
export const PlannedProduction = () => {
  const queryClient = useQueryClient();
  const tableRef = useRef<PlannedProductionHandle>(null);
  const [searchText, setSearchText] = useState("");
  const [dirty, setDirty] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<PlannedOrderRow | null>(null);
  const [saving, setSaving] = useState(false);

  const filterValues = useFilter((s) => s.values);
  const fmDt = String(filterValues.start ?? "");
  const toDt = String(filterValues.end ?? "");
  const validRange = !fmDt || !toDt || fmDt <= toDt;

  const loginUsrId = useAuthStore((s) => s.user?.usrId) ?? "";
  const usersQuery = useSysUserList();
  const workerNames = useMemo(
    () => toSysUserNames(usersQuery.data).users,
    [usersQuery.data],
  );
  const workerOptions = useMemo(
    () =>
      toCodeOptions(
        [...workerNames].map(([code, name]) => ({ code, name })),
        { code: "code", name: "name" },
      ),
    [workerNames],
  );

  const createMutation = useCreateProdPlnMutation();
  const updateMutation = useUpdateProdPlnMutation();
  const deleteMutation = useDeleteProdPlnMutation();

  useUnsavedChangesRegistration(dirty);

  const handleAdd = () =>
    tableRef.current?.addRow({
      prodPlnDt: dayjs().format("YYYY-MM-DD"),
      wrkManCd: loginUsrId,
    });

  const handleDelete = () => {
    const row = tableRef.current?.getSelected();
    if (!row) return;
    // 저장 안 한 새 행은 화면에서만 뺀다
    if (row.isNew) {
      tableRef.current?.removeNewRow(row._localId);
      return;
    }
    setConfirmDelete(row);
  };

  const deleteOrder = async (row: PlannedOrderRow) => {
    try {
      await deleteMutation.mutateAsync({
        lot_div_no: row.lotDivNo,
        lot_div_seq: row.lotDivSeq ?? 0,
      });
      toast.success("삭제되었습니다.");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "삭제하지 못했습니다."));
    }
  };

  /**
   * 고친 행은 수정, 새 행은 등록을 한 줄씩 부른다. 하나가 실패하면 거기서 멈추고,
   * 이미 저장된 행은 화면 편집에서 빼 다시 저장해도 두 번 등록되지 않게 한다.
   */
  const handleSave = async () => {
    if (saving) return;
    const collected = tableRef.current?.collect();
    if (!collected) return;
    const { creates, updates, invalid } = collected;
    if (invalid) {
      toast.warning(`${invalid.caption}은(는) 필수 항목입니다.`);
      tableRef.current?.focusCell(invalid.key, invalid.field);
      return;
    }
    if (creates.length === 0 && updates.length === 0) return;

    setSaving(true);
    const savedKeys: string[] = [];
    try {
      for (const row of updates) {
        await updateMutation.mutateAsync({
          lot_div_no: row.lotDivNo,
          lot_div_seq: row.lotDivSeq ?? 0,
          // 저장된 행에서도 품번을 고친다 (검수3 #60)
          itm_cd: row.itmCd,
          lot_div_qty: Number(row.lotDivQty),
          prod_pln_dt: row.prodPlnDt,
          // 목록에 완료예정일이 없다 — 지시일자와 같게 보낸다 (등록도 날짜를 하나만 받는다)
          make_end_dt: row.prodPlnDt,
          wrk_man_cd: row.wrkManCd,
          mm_rmk: row.mmRmk || null,
        });
        savedKeys.push(row._localId);
      }
      for (const row of creates) {
        await createMutation.mutateAsync({
          area_cd: AREA_CD,
          itm_cd: row.itmCd,
          lot_div_qty: Number(row.lotDivQty),
          // 지시일자 = 생산계획일. 작업예정일 칸은 화면에 없어 같은 날로 보낸다
          prod_pln_dt: row.prodPlnDt,
          wrk_expt_dt: row.prodPlnDt,
          wrk_man_cd: row.wrkManCd,
          mm_rmk: row.mmRmk || null,
        });
        savedKeys.push(row._localId);
      }
      toast.success("저장되었습니다.");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "저장하지 못했습니다."));
    } finally {
      tableRef.current?.settle(savedKeys);
      setSaving(false);
    }
  };

  // VER.3: 추가/삭제/저장/인쇄를 공통 리본으로 이전
  useRegisterRibbon([
    { key: "add", onClick: handleAdd },
    {
      key: "delete",
      onClick: handleDelete,
      disabled: !selectedKey || deleteMutation.isPending,
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      onClick: () => void handleSave(),
      disabled: !dirty || saving,
    },
  ]);

  const handleSearchClick = useCallback(() => {
    const { start, end } = useFilter.getState().values;
    if (start && end && String(start) > String(end)) {
      toast.error("시작일이 종료일보다 늦습니다.");
      return;
    }
    // 기간이 같아도 `검색` 을 누르면 다시 받는다
    void queryClient.invalidateQueries({ queryKey: plannedProductionKeys.all });
  }, [queryClient]);

  return (
    <div className="layout">
      {/* 조회단 라벨은 시안 [1400] 3820:49141 의 `기준 일자` (붙여 쓴다) */}
      <FilterGroup
        mainLabel="기준일자"
        onSearchChange={setSearchText}
        onSearchClick={handleSearchClick}
      />
      <main className="container planned-production">
        <PlannedProductionTable
          ref={tableRef}
          fmDt={fmDt}
          toDt={toDt}
          enabled={validRange}
          searchText={searchText}
          workerOptions={workerOptions}
          workerNames={workerNames}
          onDirtyChange={setDirty}
          onSelectionChange={setSelectedKey}
        />
      </main>

      {confirmDelete && (
        <ConfirmPopup
          isOpen
          text="선택한 작업지시를 삭제하시겠습니까?"
          btnCount="double"
          cancelText="취소"
          okText="삭제"
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => {
            const row = confirmDelete;
            setConfirmDelete(null);
            void deleteOrder(row);
          }}
        />
      )}
    </div>
  );
};
