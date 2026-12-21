import { apiClient } from "@/shared/lib";
import type {
  SalesReturnApprovalItem,
  SalesReturnApprovalListParams,
  SalesReturnApprovalResult,
  SalesReturnIgsItem,
  SalesReturnIgsListParams,
  SalesReturnInsertRequest,
  SalesReturnItem,
  SalesReturnRegListParams,
  SalesReturnStatusListParams,
  SalesReturnUpdateRequest,
} from "../model/types";

/** 서버가 배열 그대로 주지만, 다른 목록처럼 `{ data }` · `{ items }` 로 와도 받는다 */
const toArray = <T>(body: unknown): T[] => {
  if (Array.isArray(body)) return body as T[];
  const record = body as { data?: unknown; items?: unknown } | null;
  if (Array.isArray(record?.items)) return record.items as T[];
  if (Array.isArray(record?.data)) return record.data as T[];
  return [];
};

/** 반품현황 — [1303] (조회 전용) */
export const getSalesReturnStatusList = async (
  params: SalesReturnStatusListParams,
): Promise<SalesReturnItem[]> => {
  const response = await apiClient.get("/inaud/sal/return/status/list", {
    params,
  });
  return toArray<SalesReturnItem>(response.data);
};

/** 반품할 판매출고 — [1606] 위 `출고 목록` */
export const getSalesReturnIgsList = async (
  params: SalesReturnIgsListParams,
): Promise<SalesReturnIgsItem[]> => {
  const response = await apiClient.get("/inaud/sal/return/igs/list", { params });
  return toArray<SalesReturnIgsItem>(response.data);
};

/** 고른 출고의 반품 — [1606] 아래 `반품 등록 내역` */
export const getSalesReturnRegList = async (
  params: SalesReturnRegListParams,
): Promise<SalesReturnItem[]> => {
  const response = await apiClient.get("/inaud/sal/return/reg/list", { params });
  return toArray<SalesReturnItem>(response.data);
};

/** 반품 신청 — 재고는 바뀌지 않는다 (승인할 때 입고) */
export const insertSalesReturn = async (body: SalesReturnInsertRequest) => {
  const response = await apiClient.post("/inaud/sal/return", body);
  return response.data;
};

/** 반품 신청 수정 — 승인대기(R)만 */
export const updateSalesReturn = async ({
  rtnNo,
  rtnSeq,
  body,
}: {
  rtnNo: string;
  rtnSeq: number;
  body: SalesReturnUpdateRequest;
}) => {
  const response = await apiClient.put(
    `/inaud/sal/return/${encodeURIComponent(rtnNo)}/${rtnSeq}`,
    body,
  );
  return response.data;
};

/** 반품 신청 취소 — 지우지 않고 신청취소(C)로 바꾼다. 승인대기(R)만 */
export const cancelSalesReturn = async ({
  rtnNo,
  rtnSeq,
}: {
  rtnNo: string;
  rtnSeq: number;
}) => {
  const response = await apiClient.delete(
    `/inaud/sal/return/${encodeURIComponent(rtnNo)}/${rtnSeq}`,
    { data: { cancelRsn: null } },
  );
  return response.data;
};

/** 반품 승인관리 — [1607]. 상태를 비우면 승인대기 · 승인완료(R · A) */
export const getSalesReturnApprovalList = async (
  params: SalesReturnApprovalListParams,
): Promise<SalesReturnApprovalItem[]> => {
  const response = await apiClient.get("/inaud/sal/return/approval/list", {
    params,
  });
  return toArray<SalesReturnApprovalItem>(response.data);
};

/** 200 이어도 rtnCd 가 `OK` 가 아니면 처리되지 않은 것 — 서버 문구로 실패시킨다 */
const ensureOk = (result: SalesReturnApprovalResult, fallback: string) => {
  if (result?.rtnCd !== "OK") throw new Error(result?.rtnMsg?.trim() || fallback);
  return result;
};

/**
 * 입고승인 — 승인대기(R) → 승인완료(A). 서버가 반품입고(RBS)를 만들고 재고를 늘린다.
 * 입고일자를 안 보내면 서버의 현재 일시
 */
export const approveSalesReturn = async ({
  rtnNo,
  rtnSeq,
}: {
  rtnNo: string;
  rtnSeq: number;
}) => {
  const response = await apiClient.post<SalesReturnApprovalResult>(
    `/inaud/sal/return/approval/${encodeURIComponent(rtnNo)}/${rtnSeq}`,
  );
  return ensureOk(response.data, "입고승인하지 못했습니다.");
};

/** 승인해제 — 승인완료(A) → 승인대기(R). 서버가 반품입고를 지우고 재고를 되돌린다 (사유 없음) */
export const undoSalesReturnApproval = async ({
  rtnNo,
  rtnSeq,
}: {
  rtnNo: string;
  rtnSeq: number;
}) => {
  const response = await apiClient.post<SalesReturnApprovalResult>(
    `/inaud/sal/return/approval/${encodeURIComponent(rtnNo)}/${rtnSeq}/cancel`,
  );
  return ensureOk(response.data, "승인해제하지 못했습니다.");
};
