import { apiClient } from "@/shared/lib";
import type {
  CdItemDetailItem,
  CdItemImageResponse,
  CdItemGroupDetailItem,
  CdItemGroupListItem,
  CdItemListItem,
  CdItemRepItem,
  CdItemWritePayload,
} from "./types";

const ITEM_PATH = "/cd/item";
/** 이미지는 품목 본문과 따로 저장된다 — `ItmInsRequest` 에 `img` 필드가 없다 */
const ITEM_IMAGE_PATH = "/cd/item/image";
const ITEM_GROUP_PATH = "/cd/item-group";
const ITEM_GROUP_DETAIL_PATH = "/cd/item-group-detail";

function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) {
    return body as T[];
  }
  if (
    body &&
    typeof body === "object" &&
    "data" in body &&
    Array.isArray((body as { data: unknown }).data)
  ) {
    return (body as { data: T[] }).data;
  }
  return [];
}

function unwrapDetailList(body: unknown): CdItemDetailItem[] {
  if (Array.isArray(body)) {
    return body as CdItemDetailItem[];
  }
  if (
    body &&
    typeof body === "object" &&
    "data" in body &&
    Array.isArray((body as { data: unknown }).data)
  ) {
    return (body as { data: CdItemDetailItem[] }).data;
  }
  return [];
}

/**
 * GET `/cd/item` — 품목 목록.
 * `itmGrpClssCd` 쿼리 파라미터(선택). 비우면 전체(M+G…) 반환.
 */
export const getItemList = async (
  itmGrpClssCd = "",
): Promise<CdItemListItem[]> => {
  const clss = itmGrpClssCd.trim();
  const response = await apiClient.get<unknown>(ITEM_PATH, {
    params: clss ? { itmGrpClssCd: clss } : undefined,
  });
  return unwrapList<CdItemListItem>(response.data);
};

export const getItemDetail = async (
  itmCd: string,
): Promise<CdItemDetailItem | null> => {
  const response = await apiClient.get<unknown>(
    `${ITEM_PATH}/detail/${encodeURIComponent(itmCd)}`,
  );
  const body = response.data;
  const rows = unwrapDetailList(body);
  if (rows.length > 0) return rows[0];
  // 백엔드 재배포 후 detail 이 배열이 아닌 단건 객체로 반환됨
  if (body && typeof body === "object" && "itmCd" in body) {
    return body as CdItemDetailItem;
  }
  return null;
};

export const getItemRepList = async (): Promise<CdItemRepItem[]> => {
  const response = await apiClient.get<unknown>("/cd/item-rep");
  return unwrapList<CdItemRepItem>(response.data);
};

/** GET `/cd/item-group` — 물품대그룹 (분류 `itmGrpClssCd` bo‘yicha) */
export const getItemGroupList = async (
  itmGrpClssCd: string,
): Promise<CdItemGroupListItem[]> => {
  const response = await apiClient.get<unknown>(ITEM_GROUP_PATH, {
    params: { itmGrpClssCd },
  });
  return unwrapList<CdItemGroupListItem>(response.data);
};

/** GET `/cd/item-group-detail/{n1stItmGrpCd}` — 물품중그룹 */
export const getItemGroupDetailList = async (
  n1stItmGrpCd: string,
  itmGrpClssCd: string,
): Promise<CdItemGroupDetailItem[]> => {
  const response = await apiClient.get<unknown>(
    `${ITEM_GROUP_DETAIL_PATH}/${encodeURIComponent(n1stItmGrpCd)}`,
    { params: { itmGrpClssCd } },
  );
  return unwrapList<CdItemGroupDetailItem>(response.data);
};

export const postItem = async (
  payload: CdItemWritePayload,
): Promise<unknown> => {
  const response = await apiClient.post(ITEM_PATH, payload);
  return response.data;
};

export const putItem = async (
  payload: CdItemWritePayload,
): Promise<unknown> => {
  const response = await apiClient.put(ITEM_PATH, payload);
  return response.data;
};

/**
 * `GET /cd/item/image/{itm_cd}` — 등록된 품목 이미지(base64).
 * 이미지가 없으면 404 가 날 수 있어 실패는 "이미지 없음" 으로 본다.
 */
export const getItemImage = async (itmCd: string): Promise<string> => {
  try {
    const response = await apiClient.get<CdItemImageResponse>(
      `${ITEM_IMAGE_PATH}/${encodeURIComponent(itmCd)}`,
    );
    return response.data?.img?.trim() ? String(response.data.img) : "";
  } catch {
    return "";
  }
};

/**
 * 파일 업로드 요청 헤더.
 *
 * `apiClient` 는 모든 요청에 `Content-Type: application/json` 을 깔아 둔다.
 * axios 는 본문이 FormData 여도 헤더가 JSON 이면 FormData 를 JSON 으로
 * 바꿔 보낸다 (axios `lib/defaults/index.js` transformRequest) — 이때 File 은
 * `{}` 가 되어 서버는 `{"img":{}}` 를 받고 422 "Field required" 로 거절했다.
 *
 * multipart 로 덮어쓰면 FormData 가 그대로 남고, 브라우저 어댑터가 이 헤더를
 * 지운 뒤 boundary 가 붙은 올바른 값을 스스로 채운다.
 */
const MULTIPART_HEADERS = { "Content-Type": "multipart/form-data" };

/** `POST /cd/item/image` — multipart/form-data (`itm_cd`, `img`) */
export const postItemImage = async (
  itmCd: string,
  file: File,
): Promise<unknown> => {
  const body = new FormData();
  body.append("itm_cd", itmCd);
  body.append("img", file);
  const response = await apiClient.post(ITEM_IMAGE_PATH, body, {
    headers: MULTIPART_HEADERS,
  });
  return response.data;
};

/** `PUT /cd/item/image/{itm_cd}` — multipart/form-data (`img`) */
export const putItemImage = async (
  itmCd: string,
  file: File,
): Promise<unknown> => {
  const body = new FormData();
  body.append("img", file);
  const response = await apiClient.put(
    `${ITEM_IMAGE_PATH}/${encodeURIComponent(itmCd)}`,
    body,
    { headers: MULTIPART_HEADERS },
  );
  return response.data;
};

/** `DELETE /cd/item/image/{itm_cd}` */
export const deleteItemImage = async (itmCd: string): Promise<unknown> => {
  const response = await apiClient.delete(
    `${ITEM_IMAGE_PATH}/${encodeURIComponent(itmCd)}`,
  );
  return response.data;
};
