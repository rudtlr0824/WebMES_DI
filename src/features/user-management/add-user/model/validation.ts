import * as Yup from "yup";

export const getAddUserValidationSchema = (isEdit = false) => Yup.object({
  userId: Yup.string().required("아이디를 입력해주세요."),
  password: isEdit
    ? Yup.string().optional()
    : Yup.string().required("패스워드를 입력해주세요."),
  workplace: Yup.string().required("사업장을 선택해주세요."),
  department: Yup.string().required("부서를 선택해주세요."),
  joiningDate: Yup.string().required("입사일을 선택해주세요."),
  quitDate: Yup.string().when("retired", {
    is: true,
    then: (schema) => schema.required("퇴사일을 선택해주세요."),
    otherwise: (schema) => schema.optional(),
  }),
  name: Yup.string().required("이름을 입력해주세요."),
  position: Yup.string().required("직책을 입력해주세요."),
  // 이메일 · 핸드폰 · 주소 · 전화번호는 선택 입력이다 (10-06 테스트, 회의에서
  // 정함). API(UsrInsRequest / UsrUpdRequest)도 넷 다 null 을 받는다.
  // 이메일은 적었을 때만 형식을 본다 — `email()` 은 빈 문자열을 건너뛴다
  email: Yup.string().email("올바른 이메일 형식으로 입력해주세요."),
  cellPhone: Yup.string(),
  address: Yup.string(),
  phoneNumber: Yup.string(),
});

export const addUserValidationSchema = getAddUserValidationSchema();
