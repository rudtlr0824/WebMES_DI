/** 리본(Ribbon) 버튼 종류 — UI GUIDE 03. Ribbon 기준 */
export type RibbonKey =
  | "add" // 추가 (Master 행 추가)
  | "delete" // 삭제 (Master 행 삭제)
  | "rowAdd" // 행추가 (Detail 행 추가)
  | "rowDelete" // 행삭제 (Detail 행 삭제)
  | "edit" // 수정 (게시글 작성형 화면)
  | "print" // 인쇄
  | "save" // 저장 (변경 시 활성화)
  /**
   * 화면 고유 버튼 — 기본 7종에 없는 동작.
   * 아이콘 없이 텍스트만 표시한다 ([1402] 실적등록 방식,
   * 디자이너 2026-07-23 "TEXT 형태로 리본에 배치").
   */
  | "custom";

/** 리본 버튼 클릭 시 뜨는 드롭다운 항목 (대상 선택용) */
export type RibbonMenuItem = {
  label: string;
  onClick: () => void;
};

/** 화면이 리본에 등록하는 버튼 하나의 설정 */
export type RibbonButton = {
  key: RibbonKey;
  /**
   * key 가 "custom" 일 때 버튼을 구분하는 값 — 한 화면에 여러 개 둘 수 있다.
   * 기본 7종은 key 자체가 고유하므로 생략한다.
   */
  id?: string;
  /** 기본 라벨 대신 표시할 문구. key 가 "custom" 이면 필수 */
  label?: string;
  /**
   * 라벨이 길어 기본 58px 타일에 들어가지 않을 때 96px 타일을 쓴다.
   * 어느 버튼이 넓은지는 디자이너가 지정한다 (예: [1201] 거래명세서 발행).
   */
  wide?: boolean;
  onClick: () => void;
  /** 비활성화 (예: 선택 행 없음, 저장할 변경 없음) */
  disabled?: boolean;
  /** 숨김 (해당 화면에 없는 버튼) */
  hidden?: boolean;
  /**
   * 있으면 클릭 시 onClick 대신 드롭다운으로 대상을 먼저 고른다.
   * (예: [1802] 도면관리 — 디테일 리스트가 2개라 행추가 대상 선택)
   */
  menu?: RibbonMenuItem[];
};
