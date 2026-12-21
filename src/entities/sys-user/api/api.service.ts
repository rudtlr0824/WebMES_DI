import { apiClient } from "@/shared/lib";
import { type BaseResponse } from "@/shared/types/base-response";
import type {
  SysUserListItem,
  SysUserDetail,
  CreateGroupPayload,
  CreateGroupResponse,
  UpdateGroupPayload,
  DeleteGroupPayload,
  CreateUserPayload,
  UserProgramItem,
  UpdateUserProgramItem,
} from "../model/types";

/** POST /sys/user/group — Insert Group */
export const createSysUserGroup = async (
  payload: CreateGroupPayload,
): Promise<BaseResponse<CreateGroupResponse | null>> => {
  const response = await apiClient.post("/sys/user/group", payload);
  return response.data;
};

/** PUT /sys/group — Update Group */
export const updateSysUserGroup = async (
  payload: UpdateGroupPayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put("/sys/group", payload);
  return response.data;
};

/** DELETE /sys/group — Delete Group */
export const deleteSysUserGroup = async (
  payload: DeleteGroupPayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.delete("/sys/group", { data: payload });
  return response.data;
};

/** POST /sys/user — Insert User */
export const createSysUser = async (
  payload: CreateUserPayload,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.post("/sys/user", payload);
  return response.data;
};

/** PUT /sys/user/{usr_id} — Update User (usr_id is in the path, not the body) */
export const updateSysUser = async (
  usrId: string,
  payload: Omit<CreateUserPayload, "usrId">,
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put(
    `/sys/user/${encodeURIComponent(usrId)}`,
    payload,
  );
  return response.data;
};

/** GET /sys/user — Get User List */
export const getSysUserList = async (): Promise<
  BaseResponse<SysUserListItem[]>
> => {
  const response = await apiClient.get("/sys/user");
  return response.data;
};

/** GET /sys/user/{usr_id} — Get User Detail */
export const getSysUserDetail = async (
  usrId: string,
): Promise<BaseResponse<SysUserDetail>> => {
  const response = await apiClient.get(`/sys/user/${encodeURIComponent(usrId)}`);
  return response.data;
};

/** GET /sys/user-program — Get User Program (menu permission) List.
 * This endpoint returns a raw array (not the usual BaseResponse wrapper), so
 * normalize both shapes here. */
export const getUserProgramList = async (params: {
  grpId?: string | null;
  usrId?: string | null;
}): Promise<UserProgramItem[]> => {
  const response = await apiClient.get<unknown>("/sys/user-program", {
    params: {
      grpId: params.grpId || undefined,
      usrId: params.usrId || undefined,
    },
  });
  const body = response.data;
  if (Array.isArray(body)) return body as UserProgramItem[];
  if (body && typeof body === "object" && "data" in body) {
    const d = (body as BaseResponse<UserProgramItem[]>).data;
    return Array.isArray(d) ? d : [];
  }
  return [];
};

/** PUT /sys/user-program — Update User Program (menu permission); array body */
export const updateUserProgram = async (
  payload: UpdateUserProgramItem[],
): Promise<BaseResponse<unknown>> => {
  const response = await apiClient.put("/sys/user-program", payload);
  return response.data;
};
