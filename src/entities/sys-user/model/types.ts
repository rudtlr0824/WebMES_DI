/** Payload for POST /sys/user/group (Insert Group) */
export type CreateGroupPayload = {
  prntGrpId: string | null;
  grpNm: string;
  grpDesc: string;
  grpTpCd: string;
  grpRollId: string | null;
};

export type CreateGroupResponse = Partial<SysUserListItem> & {
  grpId?: string;
};

export type UpdateGroupPayload = CreateGroupPayload & {
  grpId: string;
};

export type DeleteGroupPayload = {
  grpId: string;
};

/** Payload for POST /sys/user (Insert User) — field names per API */
export type CreateUserPayload = {
  usrId: string;
  usrPwd?: string;
  usrN1stNm?: string;
  usrLstNm?: string;
  grpId: string;
  phnNo?: string;
  cellPhnNo?: string;
  emlId?: string;
  addr?: string;
  dtlAddr?: string;
  deltFlg?: string;
  empeNo?: string;
  resdntRgstNo?: string;
  ofcPsnCd?: string;
  joinCoDt?: string;
  resgnCoDt?: string;
  lastOrdNo?: number;
  usrImg?: string;
  sgnNm?: string;
  tmPayFlg?: string;
  tmPayAmt?: number;
  empLocCd?: string;
};

/** List item from GET /sys/user (mixed groups and users) */
export type SysUserListItem = {
  grpId: string;
  grpNm: string;
  grpDesc: string | null;
  prntGrpId: string | null;
  prntGrpNm: string;
  usrId: string | null;
  usrN1stNm: string;
  isGroup: string;
  deltFlg: string;
  chnlCd: string;
};

export const isSysUserGroup = (item: Pick<SysUserListItem, "isGroup">) =>
  item.isGroup === "G" || item.isGroup === "Y" || item.isGroup === "y";

/** Item from GET /sys/user-program (menu permission list) */
export type UserProgramItem = {
  mdlId: string;
  prntMdlId: string | null;
  mdlNm: string;
  visFlg: number | string | null;
  updFlg: number | string | null;
  pgmCd?: string | null;
  chnlCd?: string | null;
  image?: string | null;
};

/** Item for PUT /sys/user-program (array body); visFlg/updFlg are "Y" | "N" */
export type UpdateUserProgramItem = {
  usrId: string;
  mdlId: string;
  visFlg: string;
  updFlg: string;
};

/** Detail from GET /sys/user/{usr_id} (field names per API/doc) */
export type SysUserDetail = {
  USR_ID?: string;
  USR_PWD?: string;
  USR_N1ST_NM?: string;
  USR_LST_NM?: string;
  GRP_ID?: string;
  GRP_NM?: string;
  PHN_NO?: string | null;
  CELL_PHN_NO?: string | null;
  EML_ID?: string | null;
  ADDR?: string | null;
  DTL_ADDR?: string | null;
  DELT_FLG?: string;
  EMPE_NO?: string | null;
  RESDNT_RGST_NO?: string | null;
  OFC_PSN_CD?: string | null;
  OFC_PSN_NM?: string | null;
  JOIN_CO_DT?: string | null;
  RESGN_CO_DT?: string | null;
  LAST_ORD_NO?: number | null;
  USR_IMG?: string | null;
  SGN_NM?: string | null;
  TM_PAY_FLG?: string | number | null;
  TM_PAY_AMT?: number | null;
  EMP_LOC_CD?: string | null;
  EMP_LOC_NM?: string | null;
  EMPE_PLC_CD?: string | null;
  EMPE_PLC_NM?: string | null;
  usrId?: string;
  usrPwd?: string;
  usrN1stNm?: string;
  usrLstNm?: string;
  grpId?: string;
  grpNm?: string;
  phnNo?: string;
  cellPhnNo?: string;
  emlId?: string;
  addr?: string;
  dtlAddr?: string;
  deltFlg?: string;
  empeNo?: string;
  resdntRgstNo?: string;
  ofcPsnCd?: string;
  ofcPsnNm?: string;
  joinCoDt?: string;
  resgnCoDt?: string;
  lastOrdNo?: number;
  usrImg?: string;
  sgnNm?: string;
  tmPayFlg?: string;
  tmPayAmt?: number;
  empLocCd?: string;
  [key: string]: unknown;
};
