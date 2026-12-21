import type { FormikProps } from "formik";
import type { Ref } from "react";

export type AddGroupFormValues = {
  parentGroup: string;
  groupName: string;
  groupDesc: string;
};

export type AddGroupFormProps = {
  formRef: Ref<FormikProps<AddGroupFormValues>> | undefined;
  /** When editing a group, pass its current values */
  initialValues?: Partial<AddGroupFormValues>;
  /** Options for 상위 그룹 (parent group) — value = grpId, label = grpNm */
  groupOptions?: { value: string; label: string }[];
  /** Called after group is created successfully (e.g. clear selection, reset form) */
  onSuccess?: () => void;
  groupId?: string;
  mode?: "create" | "update";
  onPendingChange?: (isPending: boolean) => void;
};
