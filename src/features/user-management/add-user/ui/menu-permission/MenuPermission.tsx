import { TreeList } from "devextreme-react";
import "./styles.scss";
import { Column } from "devextreme-react/data-grid";
import { useEffect, useState } from "react";
import { useFormikContext } from "formik";
import { PanelHeader, SwitchButton } from "@/shared";
import { useUserProgramList } from "@/entities/sys-user/api/queries";
import type { UserProgramItem } from "@/entities/sys-user/model/types";
import type { AddUserFormValues } from "../../model/types";

export type MenuPermissionRow = {
  mdlId: string;
  prntMdlId: string | null;
  mdlNm: string;
  allowed: boolean;
};

const isOn = (value: number | string | null | undefined): boolean =>
  value === 1 || value === "1" || value === "Y" || value === "y";

function itemToRow(item: UserProgramItem): MenuPermissionRow {
  return {
    mdlId: item.mdlId,
    prntMdlId: item.prntMdlId ?? null,
    mdlNm: item.mdlNm ?? "",
    allowed: isOn(item.visFlg),
  };
}

type MenuPermissionProps = {
  isEdit?: boolean;
  /** Reports the current toggle state up so the form can save it. */
  onRowsChange?: (rows: MenuPermissionRow[]) => void;
};

export const MenuPermission = ({
  isEdit = false,
  onRowsChange,
}: MenuPermissionProps) => {
  const { values } = useFormikContext<AddUserFormValues>();
  const usrId = values.userId?.trim() || "";
  const grpId = values.department?.trim() || "";

  // Existing user → load by usrId; new user → load by selected group (부서).
  const { data: programList } = useUserProgramList(
    isEdit ? { usrId: usrId || null } : { grpId: grpId || null },
  );

  const [data, setData] = useState<MenuPermissionRow[]>([]);

  useEffect(() => {
    setData((programList ?? []).map(itemToRow));
  }, [programList]);

  useEffect(() => {
    onRowsChange?.(data);
  }, [data, onRowsChange]);

  const onToggle = (mdlId: string, value: boolean) => {
    setData((prev) => {
      // Toggle the row plus all of its descendants.
      const idsToUpdate = new Set<string>([mdlId]);
      let changed = true;
      while (changed) {
        changed = false;
        prev.forEach((item) => {
          if (
            item.prntMdlId &&
            idsToUpdate.has(item.prntMdlId) &&
            !idsToUpdate.has(item.mdlId)
          ) {
            idsToUpdate.add(item.mdlId);
            changed = true;
          }
        });
      }
      return prev.map((item) =>
        idsToUpdate.has(item.mdlId) ? { ...item, allowed: value } : item,
      );
    });
  };

  return (
    <div className="menu-permission panel">
      {/* 시안(6227:69268)에서 메뉴권한도 다른 패널과 같은 32px 헤더를 쓴다 —
          제목 왼쪽, 인쇄 아이콘 오른쪽 */}
      <PanelHeader title="메뉴권한" />
      <div className="menu-permission__body">
        <TreeList
          className="menu-permission__treelist"
          dataSource={data}
          keyExpr="mdlId"
          parentIdExpr="prntMdlId"
          rootValue={null}
          showBorders
          /* 시안(6227:69277)의 메뉴권한 헤더에는 컬럼 필터 아이콘이 없다 —
             전역 기본값(devextreme-defaults)으로 켜지므로 여기서 끈다 */
          headerFilter={{ visible: false }}
          autoExpandAll={false}
          columnAutoWidth={false}
          // 패널의 남은 높이 — 예전에는 400 고정이라 상세정보 패널 밖으로 넘쳤다
          height="100%"
          showRowLines
        >
          {/* 시안(6227:69277) — 두 칸이 반씩 (505 / 505) */}
          <Column dataField="mdlNm" caption="메뉴" width="50%" minWidth={160} />
          <Column
            caption="메뉴 사용"
            alignment="center"
            width="50%"
            allowResizing={false}
            cellRender={({ data }) => (
              <SwitchButton
                value={data.allowed}
                onChange={(value) => onToggle(data.mdlId, value)}
              />
            )}
          />
        </TreeList>
      </div>
    </div>
  );
};
