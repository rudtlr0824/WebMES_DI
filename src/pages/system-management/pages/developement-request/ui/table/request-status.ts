export type RequestStatus = {
  /** `ntcStsCd` — 비어 있으면 아직 코드를 모르는 상태라 고를 수 없다 */
  code: string | null;
  name: string;
};

/**
 * 개발요청 상태 — `R` 신규 · `G` 진행중 · `E` 완료.
 * R·E 는 목록 데이터(2026-10-13)에서 확인했다. 진행중은 코드를 몰라 고를 수 없게
 * 막아 두었는데, 그래서 G 로는 바뀌지 않았다 — 김경식 2026-10-16: 진행중은 `G`.
 * `R` 의 이름은 `신청접수` 에서 `신규` 로 바꾼다 (하산 2026-10-21 PPT 5쪽).
 */
export const REQUEST_STATUSES: RequestStatus[] = [
  { code: "R", name: "신규" },
  { code: "G", name: "진행중" },
  { code: "E", name: "완료" },
];

/**
 * 화면에 보일 상태 이름 — 코드로 위 목록의 이름을 쓴다. 서버 이름(`ntcStsNm`)은
 * 아직 `신청접수` 라, 그대로 보이면 닫힌 칸과 펼친 목록의 이름이 달라진다.
 * 모르는 코드는 서버 이름을 그대로 보인다
 */
export const requestStatusName = (
  code: string | null | undefined,
  serverName: string | null | undefined,
): string =>
  REQUEST_STATUSES.find((status) => status.code === code)?.name ??
  serverName ??
  "";
