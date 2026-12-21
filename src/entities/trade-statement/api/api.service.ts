import { apiClient } from "@/shared/lib";
import type {
  TradeStatementListParams,
  TradeStatementListResponse,
} from "../model/types";

/** 거래명세서 목록 — [1201] 거래명세서 발행 (chnlCd 는 서버가 로그인 정보로 채운다) */
export const getTradeStatementList = async (
  params: TradeStatementListParams,
): Promise<TradeStatementListResponse> => {
  const response = await apiClient.get("/sal/trd/stmt/list", { params });
  return response.data;
};
