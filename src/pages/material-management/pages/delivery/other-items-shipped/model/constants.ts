/**
 * 정우현 2026-08-13 답변 (품목 기타입고와 같은 엔드포인트를 쓴다).
 * - 수불유형 코드 목록은 `L-007`
 * - 입고 화면은 `R` 로 시작하는 유형만, 출고 화면은 `I` 로 시작하는 유형만
 * - 행추가 기본 창고는 `100`(본사창고)
 */

/** `GET /sys/code/{clss_tp_cd}` — 수불유형 */
export const INAUD_TYPE_CLSS_TP_CD = "L-007";

/** `GET /sys/code/{clss_tp_cd}` — 창고 */
export const WAREHOUSE_CLSS_TP_CD = "L-100";

/** 출고 화면에서 보여줄 수불유형 코드의 접두사 */
export const OUTBOUND_CODE_PREFIX = "I";

/** 행추가 기본 창고 — 본사창고 */
export const DEFAULT_LOC_CD = "100";
