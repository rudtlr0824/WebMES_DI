/**
 * `GET /cd/{jjg|yjg}/{dan|da}` — 전개 조회.
 * jjg = 정전개(상위→하위), yjg = 역전개(하위→상위),
 * dan = 단단계(한 단계), da = 다단계(전 단계).
 */
export type BomExplosionParams = {
  /** 기준 품목코드 — 필수 */
  itm_cd: string;
  /** 기준수량 — 필수 */
  assy_qty: number;
};

export type BomExplosionItem = {
  /** 기준 품목 표기 — `품번 품명 규격` (화면의 `상위 품번`) */
  itmOrdCd?: string;
  /** 전개 레벨 — `1......` 처럼 점으로 깊이를 나타낸다 */
  prodLvl?: string;
  /** 순번 */
  assySeq?: number | null;
  /** 전개된 품목 — 정전개는 하위, 역전개는 상위 품목이 온다 */
  itmCd?: string;
  itmNm?: string;
  itmSzNm?: string | null;
  /** 구성수량 */
  inpQty?: number;
  /** 총수량 */
  totQty?: number;
};

/** 전개 방향 — 정전개 / 역전개 */
export type ExplosionDirection = "forward" | "reverse";

/** 전개 깊이 — 단단계 / 다단계 */
export type ExplosionDepth = "single" | "multi";

export type ExplosionMode = {
  direction: ExplosionDirection;
  depth: ExplosionDepth;
};
