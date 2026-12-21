import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ConfirmPopup, ResizableLayout, toCodeOptions } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useAuthStore } from "@/entities/auth";
import { toSysUserNames, useSysUserList } from "@/entities/sys-user";
import { useDeleteRequestMutation, useSaveRequestMutation } from "./api";
import { InvoiceList, type InvoiceListHandle } from "./ui/invoice-list/Table";
import {
  BilledItemDetails,
  type BilledItemDetailsHandle,
} from "./ui/billed-item-details/Table";
import type { RequestRow } from "./model/types";
import { useTabStateWhen } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** 확인 팝업 — 저장 안 한 변경을 버리고 다른 청구서로 가거나, 청구서를 지울 때 */
type Confirm =
  { type: "discard"; then: () => void } | { type: "delete"; rqstItmNo: string };

const DISCARD_TEXT = "저장되지 않은 변경사항이 있습니다. 이동하시겠습니까?";

/**
 * [1614] 자재청구 의뢰등록 (예전 이름 기타청구서 — 검수4 #52).
 * 청구서 목록(위)에서 청구서를 고르거나 추가하고, 청구 품목 내역(아래)에서 품목을
 * 추가·수정·삭제한 뒤 `저장` 한 번으로 마스터와 상세를 함께 보낸다
 * (`POST /comm/item/request/batch` — 하나라도 실패하면 모두 취소된다).
 * 품목 없는 새 청구서는 마스터만 저장한다 (`POST /comm/item/request`, 검수3 #102).
 */
export const OtherBills = () => {
  const masterRef = useRef<InvoiceListHandle>(null);
  const detailRef = useRef<BilledItemDetailsHandle>(null);
  // 고른 청구서는 탭에 기억한다 — 저장 전 새 청구서(`new::…`)는 돌아오면 없으므로 남기지 않는다
  const [selectedKey, setSelectedKey] = useTabStateWhen<string | null>(
    "selectedKey",
    null,
    (key) => !key?.startsWith("new::"),
  );
  const [searchText, setSearchText] = useState("");
  const [masterDirty, setMasterDirty] = useState(false);
  const [detailDirty, setDetailDirty] = useState(false);
  const [detailDeletable, setDetailDeletable] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const filterValues = useFilter((s) => s.values);
  const fmDt = String(filterValues.start ?? "");
  const toDt = String(filterValues.end ?? "");
  const validRange = !fmDt || !toDt || fmDt <= toDt;

  const loginUsrId = useAuthStore((s) => s.user?.usrId) ?? "";
  const usersQuery = useSysUserList();
  const names = useMemo(
    () => toSysUserNames(usersQuery.data),
    [usersQuery.data],
  );
  const departmentOptions = useMemo(
    () =>
      toCodeOptions(
        [...names.departments].map(([code, name]) => ({ code, name })),
        { code: "code", name: "name" },
      ),
    [names],
  );
  const userOptions = useMemo(
    () =>
      toCodeOptions(
        [...names.users].map(([code, name]) => ({ code, name })),
        { code: "code", name: "name" },
      ),
    [names],
  );

  const saveMutation = useSaveRequestMutation();
  const deleteMutation = useDeleteRequestMutation();

  const dirty = masterDirty || detailDirty;
  useUnsavedChangesRegistration(dirty);

  // 고른 청구서 — 목록이 고치는 중인 값까지 합쳐 알려 준다
  const [selected, setSelected] = useState<RequestRow | null>(null);
  const savedNo = selected && !selected.isNew ? selected.rqstItmNo : null;

  /** 저장 안 한 변경이 있으면 먼저 묻는다 */
  const guard = (then: () => void) => {
    if (dirty) setConfirm({ type: "discard", then });
    else then();
  };

  const discardAll = () => {
    masterRef.current?.discard();
    detailRef.current?.discard();
  };

  const handleSelect = (row: RequestRow) => {
    if (row.id === selectedKey) return;
    guard(() => {
      discardAll();
      setSelectedKey(row.id);
    });
  };

  // 명세 6.1: 새 청구서 — 청구일자 오늘, 요청자 로그인 사용자, 요청부서 그 사람의 부서
  const handleAdd = () =>
    guard(() => {
      discardAll();
      const key = masterRef.current?.addRow({
        rqstUsrId: loginUsrId,
        rqstDeptId: names.userDepartment.get(loginUsrId) ?? "",
      });
      setSelectedKey(key ?? null);
    });

  const handleDelete = () => {
    const row = masterRef.current?.getRow(selectedKey);
    if (!row) return;
    if (row.isNew) {
      discardAll();
      setSelectedKey(null);
      return;
    }
    if (detailRef.current?.hasIssuedItems()) {
      toast.warning("불출된 품목이 있는 청구서는 삭제할 수 없습니다.");
      return;
    }
    setConfirm({ type: "delete", rqstItmNo: row.rqstItmNo });
  };

  const deleteRequest = async (rqstItmNo: string) => {
    try {
      await deleteMutation.mutateAsync(rqstItmNo);
      discardAll();
      setSelectedKey(null);
      toast.success("삭제되었습니다.");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "삭제하지 못했습니다."));
    }
  };

  const handleSave = async () => {
    if (saveMutation.isPending) return;
    const master = masterRef.current?.getRow(selectedKey);
    const items = detailRef.current?.collect();
    if (!master || !items) return;

    if (!master.rqstDt || !master.rqstDeptId || !master.rqstUsrId) {
      toast.warning("날짜 · 요청부서 · 요청자는 필수 항목입니다.");
      return;
    }
    if (items.invalid) {
      toast.warning("품번과 청구수량(0보다 큰 값)은 필수 항목입니다.");
      detailRef.current?.focusCell(items.invalid.key, items.invalid.field);
      return;
    }
    // 품목 없이 저장한 청구서는 그대로 고칠 수 있다 — 있던 품목을 모두 지울 때만 막는다
    if (!master.isNew && items.remaining === 0 && items.deleteItems.length > 0) {
      toast.warning("품목을 모두 지우려면 청구서를 삭제해 주세요.");
      return;
    }

    try {
      const result = await saveMutation.mutateAsync({
        rqstItmNo: master.isNew ? null : master.rqstItmNo,
        rqstDt: master.rqstDt,
        rqstDeptId: master.rqstDeptId,
        rqstUsrId: master.rqstUsrId,
        insertItems: items.insertItems,
        updateItems: items.updateItems,
        deleteItems: items.deleteItems,
      });
      discardAll();
      // 새 청구서는 서버가 매긴 번호로 다시 고른다 (명세 6.4)
      setSelectedKey(result?.rqstItmNo ?? master.rqstItmNo ?? null);
      toast.success("저장되었습니다.");
    } catch (error) {
      // 입력은 그대로 둔다 — 고쳐서 다시 저장할 수 있게 (명세 12). 자동 재전송은 하지 않는다
      toast.error(extractApiErrorMessage(error, "저장하지 못했습니다."));
    }
  };

  // VER.3 공통 리본 — 청구서 목록(Master)=추가/삭제, 청구 품목 내역(Detail)=행추가/행삭제
  useRegisterRibbon([
    { key: "add", onClick: handleAdd },
    { key: "delete", onClick: handleDelete, disabled: !selectedKey },
    {
      key: "rowAdd",
      onClick: () => detailRef.current?.addRow(),
      disabled: !selectedKey,
    },
    {
      key: "rowDelete",
      onClick: () => detailRef.current?.deleteRow(),
      disabled: !detailDeletable,
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      onClick: () => void handleSave(),
      disabled: !dirty || saveMutation.isPending,
    },
  ]);

  return (
    <div className="layout">
      {/* VER.3 템플릿 라벨은 띄어쓰기 없이 */}
      <FilterGroup
        mainLabel="청구등록일자"
        onSearchChange={setSearchText}
        onSearchClick={() => {
          const { start, end } = useFilter.getState().values;
          if (start && end && String(start) > String(end)) {
            toast.error("시작일이 종료일보다 늦습니다.");
          }
        }}
      />
      <main className="other-bills container">
        {/* VER.3 D-2: 위/아래 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          axis="y"
          first={
            <InvoiceList
              ref={masterRef}
              fmDt={fmDt}
              toDt={toDt}
              enabled={validRange}
              selectedKey={selectedKey}
              onSelect={handleSelect}
              searchText={searchText}
              names={names}
              departmentOptions={departmentOptions}
              userOptions={userOptions}
              namesLoading={usersQuery.isLoading}
              onDirtyChange={setMasterDirty}
              onSelectedRowChange={setSelected}
            />
          }
          second={
            <BilledItemDetails
              ref={detailRef}
              requestKey={selectedKey}
              rqstItmNo={savedNo}
              departmentName={
                names.departments.get(selected?.rqstDeptId ?? "") ??
                selected?.rqstDeptId ??
                ""
              }
              userName={
                names.users.get(selected?.rqstUsrId ?? "") ??
                selected?.rqstUsrId ??
                ""
              }
              onDirtyChange={setDetailDirty}
              onSelectionChange={setDetailDeletable}
            />
          }
          initialRatio={0.55}
          minFirstSize={200}
          minSecondSize={200}
        />
      </main>

      {confirm && (
        <ConfirmPopup
          isOpen
          text={
            confirm.type === "delete"
              ? "선택한 청구서를 삭제하시겠습니까?"
              : DISCARD_TEXT
          }
          btnCount="double"
          cancelText="취소"
          okText="확인"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            setConfirm(null);
            if (confirm.type === "delete")
              void deleteRequest(confirm.rqstItmNo);
            else confirm.then();
          }}
        />
      )}
    </div>
  );
};
