/** GET `/cd/co` — 거래처 목록 아이템 (백엔드 camelCase) */
export type CoListItem = {
  coNo?: string;
  coNm?: string;
  coRgstNo?: string;
  /** 법인등록번호 — 백엔드 API 반영 예정 (corpCd) */
  corpCd?: string;
  prsdNm?: string;
  hdqtrPhnNo?: string;
  deltFlg?: string;
  /** 업태 (S-002) */
  n1stBizCondCd?: string;
  n1stBizCondNm?: string;
  /** 업종 (S-003) */
  n1stBztpCd?: string;
  n1stBztpNm?: string;
  /** 거래분류 (L-014) */
  trdCateCd?: string;
  trdCateNm?: string;
  hmpgAddr?: string;
  coRmk?: string;
};

/** POST/PUT `/cd/co` body */
export type CoWritePayload = {
  coNo: string;
  coNm: string;
  coRgstNo?: string;
  /** 법인등록번호 — 백엔드 API 반영 예정 (corpCd) */
  corpCd?: string;
  prsdNm?: string;
  hdqtrPhnNo?: string;
  n1stBizCondCd?: string;
  n1stBztpCd?: string;
  trdCateCd?: string;
  hmpgAddr?: string;
  coRmk?: string;
  /** 사용여부 — 사용="N" / 미사용="Y" */
  deltFlg?: string;
};
