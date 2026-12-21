import "./styles.scss";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FilterGroup } from "@/features/filter";
import { useFilter } from "@/features/filter";
import { queryKeys as sysUserQueryKeys } from "@/entities/sys-user";
import { UserList } from "./ui/user-list/UserList";
import { Details } from "./ui/details/Details";
import { ResizableLayout } from "@/shared";
import { useRegisterRibbon } from "@/features/ribbon";
import { useUserManagement } from "./model/store";
import { focusFormField } from "@/shared/lib";

export const UserManagement = () => {
  const queryClient = useQueryClient();

  // VER.3 [1003] — 화면 고유 버튼 2종이 왼쪽 그룹, 인쇄·저장이 오른쪽 그룹
  // (Figma 6227:68721 — 58×60, 그룹 안 12px, 그룹 사이 24px).
  // 저장 제출은 상세 폼이 스토어에 올려 둔 핸들러를 그대로 호출한다.
  const activeBtn = useUserManagement((s) => s.activeBtn);
  const setActiveBtn = useUserManagement((s) => s.setActiveBtn);
  const startUserAdd = useUserManagement((s) => s.startUserAdd);
  const saveAction = useUserManagement((s) => s.saveAction);

  /** 오른쪽 입력 폼에서 커서를 둘 칸 — 추가는 첫 칸, 저장은 걸린 칸 (10-07 Q4) */
  const focusDetails = (options?: { invalid?: boolean }) =>
    focusFormField(
      () => document.querySelector<HTMLElement>(".user-management-details"),
      options,
    );

  useRegisterRibbon([
    {
      key: "custom",
      id: "add-group",
      // 줄바꿈 위치는 Figma 시안 그대로 (그룹 / 추가)
      label: "그룹\n추가",
      disabled: activeBtn === "group",
      onClick: () => {
        setActiveBtn("group");
        focusDetails();
      },
    },
    {
      key: "custom",
      id: "add-user",
      label: "유저\n추가",
      disabled: activeBtn === "user",
      onClick: () => {
        startUserAdd();
        focusDetails();
      },
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      disabled: !saveAction?.canSave,
      onClick: () => {
        saveAction?.submit();
        // 검증에 걸리면 빨갛게 표시된 첫 칸으로 간다 — 통과하면 표시가 없어
        // 아무 일도 하지 않는다
        focusDetails({ invalid: true });
      },
    },
  ]);

  useEffect(() => {
    const prev = useFilter.getState().values;
    useFilter.getState().setValues({ ...prev, search: "" });
  }, []);

  return (
    <div className="layout">
      <FilterGroup
        startDate={false}
        endDate={false}
        onSearchClick={() => {
          queryClient.invalidateQueries({ queryKey: sysUserQueryKeys.list() });
        }}
      />
      <main className="user-management page-wrapper container">
        <ResizableLayout
          className="user-management__split"
          first={<UserList />}
          second={<Details />}
          // 시안(6227:68883) 사용자 목록 패널 폭 644 — 스플리터는 그대로 둔다 (2026-10-12 결정).
          // 고정 646 이면 1512 화면에서 오른쪽 폼이 640 으로 좁아져, 1920 에서 646 이 되는
          // 비율로 준다: (1704 - 8) × 0.3809 = 646 (2026-10-13 결정)
          initialRatio={0.3809}
          minFirstSize={320}
          minSecondSize={480}
        />
      </main>
    </div>
  );
};
