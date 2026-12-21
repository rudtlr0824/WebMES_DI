import type {
  MasterListItem,
  OrderInfoValues,
} from "../../purchase-order-registration/model/types";
import type { PurMrpOrdMstListItem } from "../api";

/** 발주 마스터 정보 한 줄 — 구매발주등록의 마스터 행 + 연계 수주번호 */
export type MrpMasterRow = MasterListItem & {
  slRlseNo: string;
  /**
   * 목록이 준 발주 그대로 — 매입처가 거래처 목록에 없는 발주(`XXXXXX`)는 상세
   * (`mst/sub`)가 `{"item": null}` 이라 폼을 이 값으로 채운다
   */
  item: PurMrpOrdMstListItem;
};

/** 상세정보 폼 — 구매발주등록 값 + 시안의 대분류 · 중분류 (`pur_n1st_cd` · `pur_n2nd_cd`) */
export type MrpOrderValues = OrderInfoValues & {
  majorClass: string;
  minorClass: string;
};

/** 매입처 목록 한 줄 */
export type SupplierRow = {
  /** 그리드 키 — 매입처코드 */
  id: string;
  code: string;
  name: string;
};

/** 소요량 목록 한 줄 */
export type RequirementRow = {
  /** 그리드 키 — 품번 */
  id: string;
  productNumber: string;
  productName: string;
  standard: string;
  unitPrice: number;
  /** 총소요량 (`req_qty`) */
  totalQty: number;
  /** 구매발주량 — 이미 발주한 수량 (`rel_qty`) */
  orderedQty: number;
  /** 순소요량 — 더 발주해야 할 수량 (`inp_qty`), 발주 목록의 발주수량이 된다 */
  netQty: number;
};
