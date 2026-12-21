import "./styles.scss";
import { useEffect, useMemo, useState } from "react";
import {
  ConfirmPopup,
  PanelHeader,
  toCodeOption,
  toCodeOptions,
} from "@/shared";
import { AddGroupFrom, AddUserForm } from "@/features/user-management";
import { useRef } from "react";
import type { FormikProps } from "formik";
import type { AddGroupFormValues } from "@/features/user-management/add-group/model/types";
import type { AddUserFormValues } from "@/features/user-management/add-user/model/types";
import { useUserManagement } from "../../model/store";
import {
  useSysUserDetail,
  useSysUserList,
} from "@/entities/sys-user/api/queries";
import { isSysUserGroup, type SysUserDetail } from "@/entities/sys-user";
import { useSysCodeByClass, useSysCodeDetail } from "@/entities/sys-code";

/** 선택 전 빈 유저 폼 — 입사일 기본값(오늘)도 비운다 */
const EMPTY_USER_VALUES: Partial<AddUserFormValues> = { joiningDate: "" };

function mapDetailToUserForm(d: SysUserDetail): Partial<AddUserFormValues> {
  const joinDate = d.joinCoDt ?? d.JOIN_CO_DT ?? "";
  const resignDate = d.resgnCoDt ?? d.RESGN_CO_DT ?? "";
  const deltFlg = d.deltFlg ?? d.DELT_FLG ?? "";
  const joinDt = joinDate ? joinDate.slice(0, 10) : "";
  const quitDt = resignDate ? resignDate.slice(0, 10) : "";
  return {
    userId: d.usrId ?? d.USR_ID ?? "",
    password: d.usrPwd ?? d.USR_PWD ?? "",
    name: d.usrN1stNm ?? d.USR_N1ST_NM ?? "",
    workplace: d.empLocCd ?? d.EMP_LOC_CD ?? "",
    department: d.grpId ?? d.GRP_ID ?? "",
    joiningDate: joinDt,
    retired: deltFlg === "Y" || deltFlg === "y",
    quitDate: quitDt,
    address: d.addr ?? d.ADDR ?? "",
    cellPhone: d.cellPhnNo ?? d.CELL_PHN_NO ?? "",
    email: d.emlId ?? d.EML_ID ?? "",
    phoneNumber: d.phnNo ?? d.PHN_NO ?? "",
    position: d.ofcPsnCd ?? d.OFC_PSN_CD ?? d.ofcPsnNm ?? d.OFC_PSN_NM ?? "",
  };
}

export const Details = () => {
  const {
    activeBtn,
    selectedNode,
    clearSelection,
    newUserParentGroupId,
    setPendingFocus,
  } = useUserManagement();
  const [isSaving, setIsSaving] = useState(false);
  /** 저장 결과 안내 — 저장되었습니다 / (비밀번호를 바꿨으면) 변경되었습니다 */
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const { data: listData = [] } = useSysUserList();
  const { data: workplaceData = [] } = useSysCodeByClass("A-001");
  const groupOptions = useMemo(
    () =>
      toCodeOptions(listData.filter(isSysUserGroup), {
        code: "grpId",
        name: "grpNm",
      }),
    [listData],
  );
  const workplaceOptions = useMemo(
    () => toCodeOptions(workplaceData, { code: "clssCd", name: "clssDesc" }),
    [workplaceData],
  );
  const selectedUserId =
    selectedNode?.type === "file" ? selectedNode.userId : undefined;
  const { data: userDetail } = useSysUserDetail(selectedUserId);

  /**
   * 직책 — 시스템분류코드 G-001 (00 대표이사 … 14 연구원).
   * 예전엔 글자 입력칸이라 저장된 코드 "04" 가 그대로 보였다 (2026-09-10 지적).
   *
   * `/sys/code/G-001` 은 사용 중인 코드만 준다. 그런데 이미 미사용 코드를
   * 가진 사용자가 있다 (SY → 04 이사) — 그대로 두면 칸이 비어 보인다.
   * 그래서 그 사용자의 코드만 "(미사용)" 을 붙여 뒤에 덧붙인다.
   * 다른 사용자에게 미사용 코드를 새로 고르게 하지는 않는다.
   * 글자 입력칸 시절에 코드가 아닌 글자가 들어간 사용자도 있다 (TEWS → "TEST") —
   * 이런 값은 "(없는 코드)" 로 보여 줘서 다시 고르게 한다.
   */
  const { data: positionData = [] } = useSysCodeByClass("G-001");
  const { data: positionAllData = [] } = useSysCodeDetail("G-001");
  const currentPosition = userDetail?.ofcPsnCd ?? userDetail?.OFC_PSN_CD ?? "";
  const positionOptions = useMemo(() => {
    const options = toCodeOptions(positionData, {
      code: "clssCd",
      name: "clssDesc",
    });
    if (!currentPosition || options.some((o) => o.value === currentPosition)) {
      return options;
    }
    const retired = positionAllData.find((c) => c.clssCd === currentPosition);
    const label = retired
      ? `${retired.clssDesc} (미사용)`
      : `${currentPosition} (없는 코드)`;
    return [...options, toCodeOption(currentPosition, label)];
  }, [positionData, positionAllData, currentPosition]);

  const groupFormRef = useRef<FormikProps<AddGroupFormValues>>(null);
  const userFormRef = useRef<FormikProps<AddUserFormValues>>(null);

  const showGroupForm =
    activeBtn === "group" || selectedNode?.type === "folder";
  const showUserForm = activeBtn === "user" || selectedNode?.type === "file";
  const isSaveDisabled = isSaving;

  const groupInitialValues =
    selectedNode?.type === "folder"
      ? {
          parentGroup: selectedNode.parentGroup ?? "",
          groupName: selectedNode.groupName ?? selectedNode.text ?? "",
          groupDesc: selectedNode.groupDesc ?? "",
        }
      : undefined;

  const userInitialValues = useMemo(():
    Partial<AddUserFormValues> | undefined => {
    if (activeBtn === "user" && newUserParentGroupId) {
      return {
        department: newUserParentGroupId,
      };
    }
    if (activeBtn === "user" && !selectedNode) return undefined;
    if (selectedNode?.type === "file" && userDetail) {
      return mapDetailToUserForm(userDetail);
    }
    if (selectedNode?.type === "file") {
      return {
        userId: selectedNode.userId ?? "",
        name: selectedNode.name ?? "",
        workplace: selectedNode.workplace ?? "",
        department: selectedNode.department ?? "",
        joiningDate: selectedNode.joiningDate ?? "",
        retired: !!(selectedNode.quitDate ?? ""),
        quitDate: selectedNode.quitDate ?? "",
        address: selectedNode.address ?? "",
        cellPhone: selectedNode.cellPhone ?? "",
        email: selectedNode.email ?? "",
        phoneNumber: selectedNode.phoneNumber ?? "",
        position: selectedNode.position ?? "",
      };
    }
    return undefined;
  }, [activeBtn, selectedNode, userDetail, newUserParentGroupId]);

  const handleSubmit = () => {
    if (isSaveDisabled) return;
    if (showGroupForm) {
      groupFormRef.current?.submitForm();
    }
    if (showUserForm) {
      userFormRef.current?.submitForm();
    }
  };

  // VER.3 [1003]: 저장 버튼은 리본에 있고 제출은 이 폼이 안다 —
  // 핸들러를 스토어에 올려 두고 Page 가 리본에 연결한다
  const submitRef = useRef(handleSubmit);
  submitRef.current = handleSubmit;
  const canSave = (showGroupForm || showUserForm) && !isSaveDisabled;

  useEffect(() => {
    useUserManagement.getState().setSaveAction({
      submit: () => submitRef.current(),
      canSave,
    });
    return () => useUserManagement.getState().setSaveAction(null);
  }, [canSave]);

  const detailTitle =
    selectedNode?.type === "folder"
      ? selectedNode.text
      : selectedNode?.type === "file"
        ? selectedNode.text
        : "-";

  const header = (
    <>
      {/* VER.3 [1003]: 시안(6227:68883)의 상세정보 헤더에는 버튼이 없고
          인쇄 아이콘만 있다 — 저장은 리본으로, 취소는 삭제.
          선택 해제는 트리에서 다른 항목을 고르거나 그룹·유저 추가를
          다시 누르면 된다. 인쇄는 이 상세 패널만 (유진선 2026-08-07) */}
      <PanelHeader title="상세정보" />
      {/* 시안(6227:69191)에서 유저명은 헤더 안이 아니라 그 아래 한 줄을
          차지한다 — 헤더와 이름 사이에 구분선이 생긴다 */}
      <p className="user-management-details__text">{detailTitle}</p>
    </>
  );

  /*
   * 시안(6227:68883)의 오른쪽은 패널 두 개다 — `상세정보`(헤더 · 유저명 · 표) 와
   * 8 아래 `메뉴권한`. 표는 패널 가장자리에 바로 붙는다. 예전에는 한 패널 안에
   * 둘을 넣고 안쪽 여백 16 · 사이 20 을 두어, 표와 메뉴권한이 상자 속 상자처럼
   * 떠 보였다 (2026-10-16 지적). 유저 폼은 두 패널을 직접 그리고(AddUserForm 의
   * header), 그룹 폼(시안 6227:68562)은 한 패널 안에 표가 가장자리까지 붙는다.
   */
  return (
    <div className="user-management-details">
      {/* 선택 전 — 유저 상세정보 · 메뉴권한을 값 없이 보인다 (유진선 2026-10-27 "항목을 선택하지
          않아도 상세정보 폼을 표시하고, 값만 비워 주세요"). 저장과 이어지지 않는 보기 전용이라
          `inert` 로 누르거나 옮겨 갈 수 없게 둔다. 예전에는 안내 문구였다 (2026-08-07) */}
      {!(showGroupForm || showUserForm) && (
        <div className="user-management-details__empty" inert>
          <AddUserForm
            key="user-empty"
            formRef={undefined}
            header={
              <>
                <PanelHeader title="상세정보" />
                <p className="user-management-details__text" />
              </>
            }
            initialValues={EMPTY_USER_VALUES}
            groupOptions={groupOptions}
            workplaceOptions={workplaceOptions}
            positionOptions={positionOptions}
          />
        </div>
      )}

      {showGroupForm && (
        <div className="user-management-details__card panel">
          {header}
          <div className="user-management-details__group">
            <AddGroupFrom
              key={
                selectedNode?.type === "folder"
                  ? `group-${selectedNode.id}`
                  : "group-new"
              }
              formRef={groupFormRef}
              initialValues={groupInitialValues}
              groupOptions={groupOptions}
              onSuccess={() => {
                setSavedMessage("저장되었습니다.");
                // 저장한 그룹을 목록에서 다시 골라 보여 준다 — 수정이면 같은
                // 노드, 새 그룹은 번호를 서버가 매기므로 이름으로 찾는다
                const editId =
                  selectedNode?.type === "folder" ? selectedNode.id : null;
                const name = groupFormRef.current?.values.groupName?.trim();
                clearSelection();
                setPendingFocus(
                  editId
                    ? (node) => node.id === editId
                    : (node) =>
                        node.type === "folder" &&
                        (node.groupName ?? "").trim() === name,
                );
              }}
              groupId={
                selectedNode?.type === "folder"
                  ? selectedNode.groupId
                  : undefined
              }
              mode={selectedNode?.type === "folder" ? "update" : "create"}
              onPendingChange={setIsSaving}
            />
          </div>
        </div>
      )}
      {showUserForm && (
        <AddUserForm
          header={header}
          key={
            selectedNode?.type === "file"
              ? `user-${selectedNode.id}`
              : "user-new"
          }
          formRef={userFormRef}
          initialValues={userInitialValues}
          groupOptions={groupOptions}
          workplaceOptions={workplaceOptions}
          positionOptions={positionOptions}
          onSuccess={(result) => {
            setSavedMessage(
              result?.passwordChanged ? "변경되었습니다." : "저장되었습니다.",
            );
            // 저장한 유저를 목록에서 다시 골라 그 위치까지 보여 준다 —
            // 수정이든 신규든 목록이 다시 불러와지면서 찾기 어려웠다
            const userId = userFormRef.current?.values.userId?.trim();
            if (selectedNode?.type !== "file") clearSelection();
            if (userId) {
              setPendingFocus((node) => node.id === `usr-${userId}`);
            }
          }}
          isEdit={selectedNode?.type === "file"}
          onPendingChange={setIsSaving}
        />
      )}

      {savedMessage && (
        <ConfirmPopup
          isOpen
          btnCount="single"
          text={savedMessage}
          okText="확인"
          onConfirm={() => setSavedMessage(null)}
        />
      )}
    </div>
  );
};
