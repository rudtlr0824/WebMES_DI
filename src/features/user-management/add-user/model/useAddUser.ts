import type { AddUserFormValues } from "./types";
import {
  useCreateSysUser,
  useUpdateSysUser,
} from "@/entities/sys-user/api/queries";
import type { CreateUserPayload } from "@/entities/sys-user/model/types";

function toApiDate(value: string): string | undefined {
  if (!value?.trim()) return undefined;
  return value.trim();
}

function toUserPayload(values: AddUserFormValues): CreateUserPayload {
  return {
    usrId: values.userId,
    usrPwd: values.password || undefined,
    usrN1stNm: values.name || undefined,
    grpId: values.department,
    empLocCd: values.workplace || undefined,
    joinCoDt: toApiDate(values.joiningDate),
    resgnCoDt: values.retired ? toApiDate(values.quitDate) : undefined,
    deltFlg: values.retired ? "Y" : "N",
    ofcPsnCd: values.position || undefined,
    emlId: values.email || undefined,
    cellPhnNo: values.cellPhone || undefined,
    addr: values.address || undefined,
    phnNo: values.phoneNumber || undefined,
  };
}

export const useAddUser = () => {
  // No onSuccess here: the form orchestrates the create/update → permission
  // sequence and closes the form only after the whole flow completes. The
  // mutations still invalidate caches internally.
  const { mutateAsync: createUser, isPending: isCreating } = useCreateSysUser();
  const { mutateAsync: updateUser, isPending: isUpdating } = useUpdateSysUser();

  const addUser = async (values: AddUserFormValues) => {
    await createUser(toUserPayload(values));
  };

  const editUser = async (values: AddUserFormValues) => {
    const { usrId, ...body } = toUserPayload(values);
    await updateUser({ usrId, body });
  };

  return { addUser, editUser, isPending: isCreating || isUpdating };
};
