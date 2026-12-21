import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";

/**
 * [1400] 계획생산 작업지시 — Swagger `MAN - 계획작업지시등록` (`/man/prod/pln/*`).
 * 노션 명세는 없다 (검수3 #34 "기능개발 API 연동"). 키는 LOT 분할번호 + 순번이고,
 * 이름은 snake_case 그대로 오간다. chnlCd · 등록자는 서버가 로그인 정보로 채운다.
 */

/** `GET /man/prod/pln/list` 한 줄 */
export type ProdPlnListItem = {
  /** 작업지시번호 (LOT 분할번호) */
  lot_div_no: string;
  lot_div_seq: number;
  /** 지시일자 (생산계획일) */
  prod_pln_dt?: string | null;
  make_st_dt?: string | null;
  /** 작업예정일 — 등록할 때 보내는 날짜. 지금 데이터는 지시일자와 같다 */
  wrk_expt_dt?: string | null;
  itm_cd?: string | null;
  itm_nm?: string | null;
  itm_sz_nm?: string | null;
  /** 작업수량 */
  lot_div_qty?: number | null;
  uom_nm?: string | null;
  /** 작업담당자 ID · 이름 */
  wrk_man_cd?: string | null;
  usr_n1st_nm?: string | null;
  mm_rmk?: string | null;
};

export type ProdPlnListParams = { fm_dt: string; to_dt: string };

/**
 * `POST /man/prod/pln/create` — 지시일자는 생산계획일(prod_pln_dt)로 보낸다. 예전에는 이 칸이
 * 없어 작업예정일(wrk_expt_dt)로만 보냈는데, 2026-11-05 백엔드가 prod_pln_dt 를 넣고 필수로
 * 바꿨다 (정우현 답변). 작업예정일도 여전히 필수다
 */
export type ProdPlnCreateBody = {
  /** 작업장 (L-999) */
  area_cd: string;
  itm_cd: string;
  lot_div_qty: number;
  prod_pln_dt: string;
  wrk_expt_dt: string;
  wrk_man_cd: string;
  mm_rmk: string | null;
};

/**
 * `PUT /man/prod/pln/update` — 품목(itm_cd)도 고친 값을 보낸다 (검수3 #60 — `*` 칸은 모두
 * 수정 가능). 주야간을 비우면 서버가 기존 값을 둔다
 */
export type ProdPlnUpdateBody = {
  lot_div_no: string;
  lot_div_seq: number;
  itm_cd: string;
  lot_div_qty: number;
  prod_pln_dt: string;
  make_end_dt: string;
  wrk_man_cd: string;
  mm_rmk: string | null;
};

export type ProdPlnKey = { lot_div_no: string; lot_div_seq: number };

export type ProdPlnWriteResponse = {
  rtn_cd?: string;
  rtn_msg?: string;
  lot_div_no?: string;
  lot_div_seq?: number;
};

export const plannedProductionKeys = {
  all: ["planned-production"] as const,
  list: (params: ProdPlnListParams) =>
    [...plannedProductionKeys.all, "list", params] as const,
};

/** 응답이 `{items, count}` — 다른 모양이 와도 목록만 꺼낸다 */
function unwrapItems(body: unknown): ProdPlnListItem[] {
  if (Array.isArray(body)) return body as ProdPlnListItem[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as ProdPlnListItem[];
  if (Array.isArray(rec.data)) return rec.data as ProdPlnListItem[];
  return [];
}

export const useProdPlnListQuery = (params: ProdPlnListParams, enabled = true) =>
  useQuery<ProdPlnListItem[]>({
    queryKey: plannedProductionKeys.list(params),
    queryFn: async () => {
      const response = await apiClient.get<unknown>("/man/prod/pln/list", {
        params,
      });
      return unwrapItems(response.data);
    },
    // 두 날짜 모두 필수다 (Swagger)
    enabled: enabled && Boolean(params.fm_dt) && Boolean(params.to_dt),
  });

/** 쓰기는 성공하든 실패하든 목록을 다시 받는다 — 일부만 저장됐을 수 있다 */
const useInvalidateList = () => {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: plannedProductionKeys.all });
};

export const useCreateProdPlnMutation = () => {
  const invalidate = useInvalidateList();
  return useMutation({
    mutationFn: async (body: ProdPlnCreateBody) =>
      (await apiClient.post<ProdPlnWriteResponse>("/man/prod/pln/create", body))
        .data,
    onSettled: invalidate,
  });
};

export const useUpdateProdPlnMutation = () => {
  const invalidate = useInvalidateList();
  return useMutation({
    mutationFn: async (body: ProdPlnUpdateBody) =>
      (await apiClient.put<ProdPlnWriteResponse>("/man/prod/pln/update", body))
        .data,
    onSettled: invalidate,
  });
};

/** 삭제는 본문(lot_div_no, lot_div_seq)으로 대상을 받는다 */
export const useDeleteProdPlnMutation = () => {
  const invalidate = useInvalidateList();
  return useMutation({
    mutationFn: async (body: ProdPlnKey) =>
      (
        await apiClient.delete<ProdPlnWriteResponse>("/man/prod/pln/delete", {
          data: body,
        })
      ).data,
    onSettled: invalidate,
  });
};
