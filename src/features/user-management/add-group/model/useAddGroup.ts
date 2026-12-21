import type { AddGroupFormValues } from "./types";
import {
  useCreateSysUserGroup,
  useUpdateSysUserGroup,
} from "@/entities/sys-user/api/queries";

export const useAddGroup = (options?: {
  onSuccess?: () => void;
  mode?: "create" | "update";
  groupId?: string;
}) => {
  const { mutateAsync: createGroup, isPending } = useCreateSysUserGroup({
    onSuccess: options?.onSuccess,
  });
  const { mutateAsync: updateGroup, isPending: isUpdating } =
    useUpdateSysUserGroup({
      onSuccess: options?.onSuccess,
    });

  const addGroup = async (values: AddGroupFormValues) => {
    const payload = {
      prntGrpId: values.parentGroup || null,
      grpNm: values.groupName,
      grpDesc: values.groupDesc || "",
      grpTpCd: "G",
      grpRollId: null,
    };

    if (options?.mode === "update" && options.groupId) {
      await updateGroup({
        ...payload,
        grpId: options.groupId,
      });
      return;
    }

    await createGroup(payload);
  };

  return { addGroup, isPending: isPending || isUpdating };
};
