export type EquipmentRow = {
  id: string;
  /** 설비유형 */
  eqType: string;
  /** 설비번호 */
  eqNo: string;
  /** 설비명 */
  eqNm: string;
};

export type MoldRow = {
  id: string;
  /** 금형번호 */
  moldNo: string;
  /** 차수 */
  moldSeq: number;
  /** 금형명 */
  moldNm: string;
  /** 제작업체 */
  maker: string;
};

export type LinkTreeItem = {
  id: string;
  text: string;
  expanded?: boolean;
  items?: LinkTreeItem[];
  nodeType?: "equipment" | "mold";
};
