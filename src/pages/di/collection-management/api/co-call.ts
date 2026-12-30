import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";

/** `GET /di/collections/customers` — 조회단 `거래처` 콤보 ([1201] 거래명세서 · [1604] 판매출고와 같은 목록 · 같은 캐시) */
export type CoCallItem = {
  coNo?: string;
  coNm?: string;
};

const getCoCallList = async (): Promise<CoCallItem[]> => {
  const response = await apiClient.get<unknown>("/di/collections/customers");
  const body = response.data;
  if (Array.isArray(body)) return body as CoCallItem[];
  const data = (body as { data?: unknown })?.data;
  return Array.isArray(data) ? (data as CoCallItem[]) : [];
};

export const useCoCallListQuery = () =>
  useQuery<CoCallItem[]>({
    queryKey: ["di-collection", "customers"],
    queryFn: getCoCallList,
  });
