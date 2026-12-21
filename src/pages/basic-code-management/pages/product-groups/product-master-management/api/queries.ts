import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteItemImage,
  getItemDetail,
  getItemImage,
  getItemGroupDetailList,
  getItemGroupList,
  getItemList,
  getItemRepList,
  postItem,
  postItemImage,
  putItem,
  putItemImage,
} from "./api.service";
import { mapCdItemToProduct } from "./map";
import { productMasterItemQueryKeys } from "./query-keys";
import type { CdItemWritePayload } from "./types";

/**
 * `GET /cd/item?itmGrpClssCd={clss}` — 품목 목록.
 * `itmGrpClssCd`가 `""`(전체)이면 파라미터 없이 전체를 한 번에 반환한다.
 */
export const useProductMasterItemListQuery = (itmGrpClssCd: string) => {
  return useQuery({
    queryKey: productMasterItemQueryKeys.list(itmGrpClssCd || "ALL"),
    queryFn: async () => {
      const raw = await getItemList(itmGrpClssCd);
      return raw.map(mapCdItemToProduct);
    },
  });
};

export const useItemDetailQuery = (itmCd: string | null) => {
  return useQuery({
    queryKey: itmCd
      ? productMasterItemQueryKeys.detail(itmCd)
      : [...productMasterItemQueryKeys.all, "detail", ""] as const,
    queryFn: () => getItemDetail(itmCd!),
    enabled: Boolean(itmCd?.trim()),
  });
};

export const useItemRepListQuery = () => {
  return useQuery({
    queryKey: productMasterItemQueryKeys.repList(),
    queryFn: getItemRepList,
  });
};

/** `GET /cd/item-group` — 분류 (`itmGrpClssCd`) tanlanganda 물품대그룹 */
export const useItemGroupListQuery = (itmGrpClssCd: string | null) => {
  const code = itmGrpClssCd?.trim() ?? "";
  return useQuery({
    queryKey: productMasterItemQueryKeys.itemGroupList(code),
    queryFn: () => getItemGroupList(code),
    enabled: Boolean(code),
  });
};

/** `GET /cd/item-group-detail/{n1stItmGrpCd}` — 대그룹 tanlanganda 물품중그룹 */
export const useItemGroupDetailQuery = (
  itmGrpClssCd: string | null,
  n1stItmGrpCd: string | null,
) => {
  const clss = itmGrpClssCd?.trim() ?? "";
  const n1st = n1stItmGrpCd?.trim() ?? "";
  return useQuery({
    queryKey: productMasterItemQueryKeys.itemGroupDetail(clss, n1st),
    queryFn: () => getItemGroupDetailList(n1st, clss),
    enabled: Boolean(clss && n1st),
  });
};

export const usePostItemMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CdItemWritePayload) => postItem(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: productMasterItemQueryKeys.all });
    },
  });
};

export const usePutItemMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CdItemWritePayload) => putItem(payload),
    onSuccess: (_data, payload) => {
      void qc.invalidateQueries({ queryKey: productMasterItemQueryKeys.all });
      void qc.invalidateQueries({
        queryKey: productMasterItemQueryKeys.detail(payload.itmCd),
      });
    },
  });
};

/**
 * `GET /cd/item/image/{itm_cd}` — 이미지는 품목 상세와 따로 조회한다
 * (`ItmDtlResponse` 에 `img` 필드가 없다).
 */
export const useItemImageQuery = (itmCd: string | null) => {
  const code = itmCd?.trim() ?? "";
  return useQuery({
    queryKey: productMasterItemQueryKeys.image(code),
    queryFn: () => getItemImage(code),
    enabled: Boolean(code),
  });
};

export type ItemImageWrite = {
  itmCd: string;
  /** 새로 고른 파일. `null` = 화면에서 이미지를 지웠다 */
  file: File | null;
  /** 저장 전에 서버에 이미지가 있었는지 — 없으면 POST, 있으면 PUT */
  hadImage: boolean;
};

/**
 * 품목 저장 뒤 이미지를 반영한다.
 * 등록/수정/삭제가 각각 다른 엔드포인트라 한 곳에서 갈라 준다.
 */
export const useSaveItemImageMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ itmCd, file, hadImage }: ItemImageWrite) => {
      if (file) {
        return hadImage
          ? await putItemImage(itmCd, file)
          : await postItemImage(itmCd, file);
      }
      if (hadImage) return await deleteItemImage(itmCd);
      return null;
    },
    onSuccess: (_data, { itmCd }) => {
      void qc.invalidateQueries({
        queryKey: productMasterItemQueryKeys.image(itmCd),
      });
    },
  });
};
