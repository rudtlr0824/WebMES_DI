import * as Yup from "yup";

export const validationSchema = Yup.object({
  productName: Yup.string()
    .required("제품명을 입력해주세요."),

  workspace: Yup.string()
    .required("작업장을 선택해주세요."),

  worker: Yup.string()
    .required("작업자를 선택해주세요."),

  equipment: Yup.string()
    .required("설비를 선택해주세요."),

  mold: Yup.string()
    .required("금형을 선택해주세요."),

  quantity: Yup.string()
    .required("실적수량을 입력해주세요."),

  startTime: Yup.string()
    .required("시작시간을 입력해주세요."),

  endTime: Yup.string()
    .required("완료시간을 입력해주세요."),

  remark: Yup.string()
    .max(500, "비고는 500자 이하로 입력해주세요."),
});