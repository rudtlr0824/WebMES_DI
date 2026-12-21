import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { extractApiErrorMessage } from "@/shared/lib";
import {
  getMtrlCalcDtlList,
  getMtrlCalcMstList,
  getSlMstList,
  postMtrlMrpCalc,
} from "./api.service";
import type {
  MtrlCalcDtlListItem,
  MtrlCalcDtlListParams,
  MtrlCalcMstListItem,
  MtrlMrpCalcPayload,
  MtrlMrpCalcResult,
  SlMstListItem,
  SlMstListParams,
} from "./types";

export const mtrlCalcKeys = {
  all: ["pur-mtrl-calc"] as const,
  orders: (params: SlMstListParams) =>
    [...mtrlCalcKeys.all, "orders", params] as const,
  mst: (slRlseNo: string) => [...mtrlCalcKeys.all, "mst", slRlseNo] as const,
  dtl: (params: MtrlCalcDtlListParams) =>
    [...mtrlCalcKeys.all, "dtl", params] as const,
};

/** 필터의 `수주번호` 옵션 — 조회 기간 안의 수주 마스터 */
export const useSlMstListQuery = (params: SlMstListParams) => {
  const enabled =
    Boolean(params.fm_dt?.trim()) && Boolean(params.to_dt?.trim());
  return useQuery<SlMstListItem[]>({
    queryKey: mtrlCalcKeys.orders(params),
    queryFn: () => getSlMstList(params),
    enabled,
  });
};

/** 수주 목록 — 수주번호 한 건의 품목 행들 */
export const useMtrlCalcMstListQuery = (slRlseNo: string | null) => {
  return useQuery<MtrlCalcMstListItem[]>({
    queryKey: mtrlCalcKeys.mst(slRlseNo ?? ""),
    queryFn: () => getMtrlCalcMstList(slRlseNo as string),
    enabled: Boolean(slRlseNo),
  });
};

/**
 * 자재 소요량 현황 — 고른 수주 행(순번)에 저장된 계산 결과. 계산을 다시
 * 누르지 않아도 기존 결과가 보인다 (백엔드 C1, 2026-10-09). 여러 순번을
 * 함께 고르면 서버가 같은 품번을 합쳐서 돌려준다
 */
export const useMtrlCalcDtlListQuery = (
  params: MtrlCalcDtlListParams | null,
) => {
  return useQuery<MtrlCalcDtlListItem[]>({
    queryKey: mtrlCalcKeys.dtl(params ?? { sl_rlse_no: "" }),
    queryFn: () => getMtrlCalcDtlList(params as MtrlCalcDtlListParams),
    enabled: Boolean(params?.sl_rlse_no),
  });
};

/**
 * `POST /pur/mtrl/mrp/calc` 의 성공 코드. 테스트 서버에서 확인한 값은 `OK` 지만
 * 스펙에 적혀 있지 않아 흔히 쓰는 성공 코드도 함께 성공으로 보고,
 * 그 밖의 코드만 rtn_msg 와 함께 오류로 알린다.
 */
const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(
    String(code ?? "")
      .trim()
      .toUpperCase(),
  );

/** 순번 하나의 계산 결과 — 실패한 순번만 골라 다시 돌릴 수 있게 */
export type MtrlMrpCalcOutcome = {
  payload: MtrlMrpCalcPayload;
  ok: boolean;
  message: string;
};

/**
 * 선택한 수주 행마다 소요량을 계산한다. 엔드포인트가 한 번에 한 행(BOM 최상위
 * 품목 + 수량)만 받으므로 선택 행 수만큼 순차로 호출한다 — 같은 수주에 대한
 * 계산이라 서버에서 겹치지 않게 하려고 병렬로 보내지 않는다.
 * 한 순번이 실패해도 나머지는 계속 돌리고, 순번별 성공·실패를 돌려준다
 * (백엔드 C1, 2026-10-09). 서버는 실패도 HTTP 200 + rtn_cd/rtn_msg 로 알린다.
 */
export const useMtrlMrpCalcMutation = () => {
  const qc = useQueryClient();
  return useMutation<MtrlMrpCalcOutcome[], Error, MtrlMrpCalcPayload[]>({
    mutationFn: async (payloads) => {
      const outcomes: MtrlMrpCalcOutcome[] = [];
      for (const payload of payloads) {
        try {
          const result: MtrlMrpCalcResult = await postMtrlMrpCalc(payload);
          outcomes.push({
            payload,
            ok: isSuccessCode(result.rtn_cd),
            message: result.rtn_msg,
          });
        } catch (error) {
          outcomes.push({
            payload,
            ok: false,
            message: extractApiErrorMessage(error, "소요량 계산에 실패했습니다."),
          });
        }
      }
      return outcomes;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: mtrlCalcKeys.all });
    },
  });
};
