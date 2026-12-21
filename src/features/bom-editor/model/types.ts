export interface BomRow {
  /**
   * 그리드 행 키 — 행을 지우거나 옮겨도 바뀌지 않는다. 순번(`rn`)을 키로 쓰면 지울 때
   * 번호가 다시 매겨져, 저장 전 편집값(batch)이 다른 행에 붙었다: 새 행 둘 중 앞의 것을
   * 지우면 남은 행에 지운 행의 값이 보이고 그 값이 저장됐다 (2026-11-18)
   */
  rowKey: string;
  /** 순번 — 표시용. 지우거나 옮기면 다시 매긴다 */
  rn: number;
  /** 서버 행의 자재 순번 — 수정/삭제 API 의 키. 새 행에는 없다 */
  mtrl_itm_seq?: number;
  mtrl_itm_cd: string;
  mtrl_itm_nm: string;
  itm_sz_nm: string;
  use_qty: number;
  rout_cd: string;
  rowStatus?: "created" | "updated" | "deleted";
}