/**
 * 정우현 2026-08-13 답변.
 * - 수불유형 코드 목록은 `L-007`
 * - 입고 화면은 `R` 로 시작하는 유형만, 출고 화면은 `I` 로 시작하는 유형만
 * - 행추가 기본값은 `RGM`(기타입고) / 창고 `100`(본사창고)
 */

/** `GET /sys/code/{clss_tp_cd}` — 수불유형 */
export const INAUD_TYPE_CLSS_TP_CD = "L-007";

/** `GET /sys/code/{clss_tp_cd}` — 창고 */
export const WAREHOUSE_CLSS_TP_CD = "L-100";

/** 입고 화면에서 보여줄 수불유형 코드의 접두사 */
export const INBOUND_CODE_PREFIX = "R";

/** 행추가 기본 수불유형 — 기타입고 */
export const DEFAULT_INAUD_CD = "RGM";

/** 행추가 기본 창고 — 본사창고 */
export const DEFAULT_LOC_CD = "100";
