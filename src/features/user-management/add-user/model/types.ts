import type { FormikProps } from "formik";
import type { ReactNode, Ref } from "react";

export type AddUserFormProps = {
  formRef: Ref<FormikProps<AddUserFormValues>> | undefined;
  /** When editing a user, pass their current values */
  initialValues?: Partial<AddUserFormValues>;
  /** Options for 부서 (department) — value = grpId, label = grpNm */
  groupOptions?: { value: string; label: string }[];
  /** Options for 사업장 (workplace) — value = empLocCd, label = display name */
  workplaceOptions?: { value: string; label: string }[];
  /** Options for 직책 (position) — 시스템분류코드 G-001 */
  positionOptions?: { value: string; label: string }[];
  /** Called after user is created successfully */
  /**
   * 저장이 끝난 뒤 불린다. `passwordChanged` 는 비밀번호가 실제로 바뀐 경우만
   * true — 저장 문구를 "변경되었습니다" 로 바꾸는 데 쓴다.
   */
  onSuccess?: (result?: { passwordChanged: boolean }) => void;
  isEdit?: boolean;
  /**
   * 유저 정보 패널 맨 위에 그릴 머리 (상세정보 헤더 · 유저명 줄) — 시안(6227:68883)은
   * 유저 정보와 메뉴권한을 두 패널로 나누므로, 첫 패널의 머리는 화면이 넘겨준다
   */
  header?: ReactNode;
  onPendingChange?: (isPending: boolean) => void;
};

export type AddUserFormValues = {
  userId: string;
  password: string;
  workplace: string;
  department: string;
  joiningDate: string;
  /** 퇴사 여부. true이면 퇴사일 활성화 및 기본값 오늘 날짜 */
  retired: boolean;
  quitDate: string;
  name: string;
  position: string;
  email: string;
  cellPhone: string;
  address: string;
  phoneNumber: string;
  /** VER.3 [1003] 시안(6227:69263)에 추가된 항목. 백엔드에 대응 필드가 없어
      저장 payload 에는 아직 넣지 않는다 — 디자이너 확인 후 연결 예정 */
  memo: string;
};
