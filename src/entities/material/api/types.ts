export type MaterialItemsResponse = {
  items: Material[];
  count: number;
};

export type Material = {
  rn: number;
  chnl_cd: string;
  itm_cd: string;
  mtrl_itm_seq: number;
  mtrl_itm_cd: string;
  mtrl_itm_nm: string;
  itm_sz_nm: string;
  use_qty: number;
  rout_cd: string;
  cre_usr_id: string;
  upd_usr_id: string;
};
