export type Item = {
  itmCd: string;
  prodLocCd: string;
  prodLocNm: string;
  itmNm: string;
  itmSzNm: string;
  itmGrpClssCd: string;
  itmGrpClssNm: string;
  uomCd: string;
  uomNm: string;
  uomWgt: number;
  uomRunWgt: number;
  ldTmVal: number;
  lotVal: number;
  abcCd: string;
  abcNm: string;
  gbn: string;
  sfstkQty: number;
  img: string;
  deltFlg: string;
  chnlCd: string;
  n1stItmGrpCd: string;
  n2ndItmGrpCd: string;
  n1stItmGrpNm: string;
  n2ndItmGrpNm: string;
};

export type ItemRout = {
  rn: number;
  chnl_cd: string;
  itm_cd: string;
  itm_nm: string;
  rout_cd: string;
  rout_nm: string;
  rout_seq: number;
  prod_clss_cd: string;
  prod_clss_nm: string;
  loc_cd: string;
  upd_usr_id: string;
};

export type ItemRoutRes = {
  items: ItemRout[];
  count: number;
};

/** GET /cd/item/detail/{itm_cd} — 화면에서 쓰는 칸만 */
export type ItemDetail = {
  itmCd: string;
  itmNm: string;
  itmSzNm: string | null;
};
