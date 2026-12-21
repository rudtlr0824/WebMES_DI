import * as Yup from "yup";

export const addGroupValidationSchema = Yup.object({
  parentGroup: Yup.string().optional(),
  groupName: Yup.string().required("그룹명을 입력해주세요."),
  groupDesc: Yup.string().optional(),
});
