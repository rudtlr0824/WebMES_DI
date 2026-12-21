import type { SysUserListItem } from "./types";

/** `/sys/user` 트리에서 꺼낸 부서·사용자 이름표 */
export type SysUserNames = {
  /** 부서 ID → 부서명 */
  departments: Map<string, string>;
  /** 사용자 ID → 이름 */
  users: Map<string, string>;
  /** 사용자 ID → 소속 부서 ID */
  userDepartment: Map<string, string>;
};

/**
 * `/sys/user` 는 부서(그룹)와 사용자가 섞인 트리다.
 * - 부서: `isGroup === "G"` 행의 grpId → grpNm
 * - 사용자: usrId → 이름. 표시명(usrN1stNm)은 `"SY 시스템관리자"` 처럼 ID 가
 *   앞에 붙어 와 떼어 낸다 (반품 승인관리와 같은 처리)
 * - 사용자의 소속 부서는 prntGrpId 다 — 사용자 행의 grpId 에는 사용자 ID 가
 *   들어올 수 있어 부서로 쓰면 안 된다 (자재청구 명세 9.2)
 */
export const toSysUserNames = (list: SysUserListItem[] = []): SysUserNames => {
  const departments = new Map<string, string>();
  const users = new Map<string, string>();
  const userDepartment = new Map<string, string>();
  list.forEach((item) => {
    if (item.isGroup === "G" && item.grpId) {
      departments.set(item.grpId, item.grpNm || item.grpId);
      return;
    }
    const id = item.usrId;
    if (!id) return;
    const label = item.usrN1stNm ?? "";
    users.set(
      id,
      (label.startsWith(`${id} `) ? label.slice(id.length + 1) : label) || id,
    );
    if (item.prntGrpId) userDepartment.set(id, item.prntGrpId);
  });
  return { departments, users, userDepartment };
};
