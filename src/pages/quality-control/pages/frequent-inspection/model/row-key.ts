import type { QltJajuDtl } from "@/entities/qlt-jaju/model/types";

/**
 * 하단 검사항목 한 줄의 키 — 고객품목코드 + 검사순번.
 * `jaju-dtl` 은 고객품목 그룹마다 순번을 1 부터 다시 매겨, 같은 재공품에 `""/1` 과 `ITEM001/1`
 * 이 함께 온다. 순번만 키로 쓰면 두 줄이 한 줄로 섞여 한쪽은 저장되지 않았다
 * (검수3 32 "재공품에서 신규 품목 선택 뒤 정성적/정량적 신규 등록 안 됨", 2026-10-27)
 */
export const inspRowKey = (row: Pick<QltJajuDtl, "custItmCd" | "inspSeq">) =>
  `${row.custItmCd ?? ""}|${row.inspSeq}`;

/** 표의 키 — 위와 같은 두 칸 */
export const INSP_ROW_KEY_EXPR = ["custItmCd", "inspSeq"];
