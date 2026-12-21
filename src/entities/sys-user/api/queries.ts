import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getSysUserList,
  getSysUserDetail,
  createSysUserGroup,
  updateSysUserGroup,
  deleteSysUserGroup,
  createSysUser,
  updateSysUser,
  getUserProgramList,
  updateUserProgram,
} from "./api.service";
import { queryKeys } from "./query-keys";
import type {
  SysUserListItem,
  SysUserDetail,
  CreateGroupPayload,
  CreateUserPayload,
  CreateGroupResponse,
  UpdateGroupPayload,
  DeleteGroupPayload,
  UserProgramItem,
  UpdateUserProgramItem,
} from "../model/types";
import type { BaseResponse } from "@/shared/types/base-response";

function mapCreatedGroupToListItem(
  payload: CreateGroupPayload,
  response: CreateGroupResponse | null | undefined,
): SysUserListItem | null {
  const grpId = response?.grpId?.trim();
  if (!grpId) return null;

  return {
    grpId,
    grpNm: response?.grpNm ?? payload.grpNm,
    grpDesc: response?.grpDesc ?? payload.grpDesc,
    prntGrpId: response?.prntGrpId ?? payload.prntGrpId,
    prntGrpNm: response?.prntGrpNm ?? "",
    usrId: null,
    usrN1stNm: response?.usrN1stNm ?? `${grpId} ${response?.grpNm ?? payload.grpNm}`,
    isGroup: response?.isGroup ?? "G",
    deltFlg: response?.deltFlg ?? "",
    chnlCd: response?.chnlCd ?? "",
  };
}

function appendGroupToListCache(
  previous: BaseResponse<SysUserListItem[]> | undefined,
  group: SysUserListItem,
): BaseResponse<SysUserListItem[]> | undefined {
  if (!previous) return previous;
  if (previous.data?.some((item) => item.grpId === group.grpId)) return previous;
  return {
    ...previous,
    data: [...(previous.data ?? []), group],
  };
}

export const useSysUserList = () => {
  return useQuery<BaseResponse<SysUserListItem[]>, Error, SysUserListItem[]>({
    queryKey: queryKeys.list(),
    queryFn: () => getSysUserList(),
    select: (data) => data.data ?? [],
  });
};

export const useSysUserDetail = (usrId: string | undefined) => {
  return useQuery<
    BaseResponse<SysUserDetail>,
    Error,
    SysUserDetail | null
  >({
    queryKey: queryKeys.detail(usrId ?? ""),
    queryFn: () => getSysUserDetail(usrId!),
    enabled: Boolean(usrId),
    select: (data) => data.data ?? null,
  });
};

export const useCreateSysUserGroup = (options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateGroupPayload) => createSysUserGroup(payload),
    onSuccess: async (response, payload) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.list() });
      await queryClient.refetchQueries({
        queryKey: queryKeys.list(),
        type: "active",
      });
      const createdGroup = mapCreatedGroupToListItem(payload, response.data);
      if (createdGroup) {
        queryClient.setQueryData<BaseResponse<SysUserListItem[]>>(
          queryKeys.list(),
          (previous) => appendGroupToListCache(previous, createdGroup),
        );
      }
      options?.onSuccess?.();
    },
    onError: options?.onError,
  });
};

export const useUpdateSysUserGroup = (options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateGroupPayload) => updateSysUserGroup(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.list() });
      await queryClient.refetchQueries({
        queryKey: queryKeys.list(),
        type: "active",
      });
      options?.onSuccess?.();
    },
    onError: options?.onError,
  });
};

export const useDeleteSysUserGroup = (options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: DeleteGroupPayload) => deleteSysUserGroup(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.list() });
      await queryClient.refetchQueries({
        queryKey: queryKeys.list(),
        type: "active",
      });
      options?.onSuccess?.();
    },
    onError: options?.onError,
  });
};

export const useCreateSysUser = (options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateUserPayload) => createSysUser(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.list() });
      await queryClient.refetchQueries({
        queryKey: queryKeys.list(),
        type: "active",
      });
      options?.onSuccess?.();
    },
    onError: options?.onError,
  });
};

export const useUpdateSysUser = (options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: {
      usrId: string;
      body: Omit<CreateUserPayload, "usrId">;
    }) => updateSysUser(variables.usrId, variables.body),
    onSuccess: async (_response, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.list() });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.detail(variables.usrId),
      });
      await queryClient.refetchQueries({
        queryKey: queryKeys.list(),
        type: "active",
      });
      options?.onSuccess?.();
    },
    onError: options?.onError,
  });
};

export const useUserProgramList = (params: {
  grpId?: string | null;
  usrId?: string | null;
}) => {
  return useQuery<UserProgramItem[], Error>({
    queryKey: queryKeys.userProgram(params),
    queryFn: () => getUserProgramList(params),
    enabled: Boolean(params.grpId || params.usrId),
  });
};

export const useUpdateUserProgram = (options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateUserProgramItem[]) => updateUserProgram(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.all });
      options?.onSuccess?.();
    },
    onError: options?.onError,
  });
};
