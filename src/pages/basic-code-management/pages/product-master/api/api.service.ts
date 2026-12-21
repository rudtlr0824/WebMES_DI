import { apiClient } from "@/shared/lib";
import type {
  CdRoutListItem,
  CdItmRoutCreatePayload,
  CdItmRoutDeletePayload,
  CdItmRoutListItem,
  CdItmRoutSeqUpdatePayload,
  CdItmRoutUpdatePayload,
  CdMtrlItmCreatePayload,
  CdMtrlItmDeletePayload,
  CdMtrlItmListItem,
  CdMtrlItmUpdatePayload,
} from "./types";

const MTRL_ITM_BASE = "/cd/mtrl/itm";
const ROUT_BASE = "/cd/rout";
const ITM_ROUT_BASE = "/cd/itm/rout";

/** `docs/product-master-cd-api.md` — `{ items, count }`; ba’zi backendlar `data` ichida beradi */
function unwrapItems<T>(body: unknown): T[] {
  if (Array.isArray(body)) {
    return body as T[];
  }
  if (!body || typeof body !== "object") {
    return [];
  }
  const root = body as Record<string, unknown>;
  if (Array.isArray(root.items)) {
    return root.items as T[];
  }
  const data = root.data;
  if (Array.isArray(data)) {
    return data as T[];
  }
  if (data && typeof data === "object") {
    const inner = data as Record<string, unknown>;
    if (Array.isArray(inner.items)) {
      return inner.items as T[];
    }
  }
  return [];
}

export async function getCdMtrlItmList(itmCd: string): Promise<CdMtrlItmListItem[]> {
  const { data } = await apiClient.get<unknown>(`${MTRL_ITM_BASE}/list`, {
    /** Swagger: query `itm_cd` — boshqa muhitda `itmCd` bo‘lsa, shu yerni almashtiring */
    params: { itm_cd: itmCd },
  });
  return unwrapItems<CdMtrlItmListItem>(data);
}

export async function getCdRoutList(itmCd: string): Promise<CdRoutListItem[]> {
  const { data } = await apiClient.get<unknown>(ROUT_BASE, {
    // Talab bo‘yicha: 제품목록 tanlangan qator의 품번(ITM_CD) ni har safar yuboramiz.
    params: { itm_cd: itmCd },
  });
  return unwrapItems<CdRoutListItem>(data);
}

/*
 * 쓰기 API 는 모두 snake_case 필드를 받는다 (Swagger ItmRoutInsRequest,
 * MtrlItmInsRequest …). 화면 쪽 payload 는 camelCase 라 그대로 보내면 필수값이
 * 없다고 422 가 났다 — 화살표 이동과 BOM 저장이 전부 실패했다 (2026-09-30 확인).
 * 호출부는 그대로 두고 여기서 이름만 바꿔 보낸다.
 */

export async function postCdMtrlItmCreate(
  payload: CdMtrlItmCreatePayload,
): Promise<unknown> {
  const { data } = await apiClient.post(`${MTRL_ITM_BASE}/create`, {
    itm_cd: payload.itmCd,
    mtrl_itm_cd: payload.mtrlItmCd,
    use_qty: payload.useQty,
    rout_cd: payload.routCd,
  });
  return data;
}

export async function putCdMtrlItmUpdate(
  payload: CdMtrlItmUpdatePayload,
): Promise<unknown> {
  const { data } = await apiClient.put(`${MTRL_ITM_BASE}/update`, {
    itm_cd: payload.itmCd,
    mtrl_itm_cd: payload.mtrlItmCd,
    mtrl_itm_seq: payload.mtrlItmSeq,
    use_qty: payload.useQty,
  });
  return data;
}

export async function deleteCdMtrlItm(
  payload: CdMtrlItmDeletePayload,
): Promise<unknown> {
  const { data } = await apiClient.delete(`${MTRL_ITM_BASE}/delete`, {
    data: {
      itm_cd: payload.itmCd,
      mtrl_itm_cd: payload.mtrlItmCd,
      mtrl_itm_seq: payload.mtrlItmSeq,
    },
  });
  return data;
}

export async function getCdItmRoutList(itmCd: string): Promise<CdItmRoutListItem[]> {
  const { data } = await apiClient.get<unknown>(`${ITM_ROUT_BASE}/list`, {
    params: { itm_cd: itmCd },
  });
  return unwrapItems<CdItmRoutListItem>(data);
}

export async function postCdItmRoutCreate(
  payload: CdItmRoutCreatePayload,
): Promise<unknown> {
  const { data } = await apiClient.post(`${ITM_ROUT_BASE}/create`, {
    itm_cd: payload.itmCd,
    rout_cd: payload.routCd,
    prod_clss_cd: payload.prodClssCd,
  });
  return data;
}

export async function putCdItmRoutUpdate(
  payload: CdItmRoutUpdatePayload,
): Promise<unknown> {
  const { data } = await apiClient.put(`${ITM_ROUT_BASE}/update`, {
    itm_cd: payload.itmCd,
    rout_seq: payload.routSeq,
  });
  return data;
}

export async function putCdItmRoutSeqUpdate(
  payload: CdItmRoutSeqUpdatePayload,
): Promise<unknown> {
  const { data } = await apiClient.put(`${ITM_ROUT_BASE}/seq-update`, {
    itm_cd: payload.itmCd,
    rout_cd: payload.routCd,
    rout_seq: payload.routSeq,
  });
  return data;
}

export async function deleteCdItmRout(
  payload: CdItmRoutDeletePayload,
): Promise<unknown> {
  const { data } = await apiClient.delete(`${ITM_ROUT_BASE}/delete`, {
    data: {
      itm_cd: payload.itmCd,
      rout_cd: payload.routCd,
      rout_seq: payload.routSeq,
    },
  });
  return data;
}
