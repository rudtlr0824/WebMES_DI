import { apiClient } from "@/shared/lib";
import type { BaseResponse } from "@/shared/types/base-response";
import type {
  ManInaudSaveBody,
  ManInaudSaveResponse,
  ManJbDeleteParams,
  ManJbInsertBody,
  ManJbInsertResponse,
  ManJbMaterial,
  ManJbMaterialHistory,
  ManJbMaterialHistoryParams,
  ManJbMaterialListParams,
  ManJbMutationResponse,
  ManJbPerformanceHistory,
  ManJbPerformanceHistoryParams,
  ManJbRoute,
  ManJbRouteListParams,
  ManJbUpdateBody,
  ManProdBadCreateBody,
  ManProdBadDeleteBody,
  ManProdBadRow,
  ManProdBadUpdateBody,
  ManProdIdleCreateBody,
  ManProdIdleDeleteBody,
  ManProdIdleRow,
  ManProdIdleUpdateBody,
  ManProdListResponse,
  ManProdMoldCreateBody,
  ManProdMoldDeleteBody,
  ManProdMoldRow,
  ManProdMoldUpdateBody,
  ManProdMutationResponse,
  ManProdStatusListParams,
} from "../model/types";

const buildRouteListParams = ({ prodOrdNo, procLotNo }: ManJbRouteListParams) => {
  const trimmedProcLotNo = procLotNo?.trim();

  return {
    prodOrdNo,
    ...(trimmedProcLotNo ? { procLotNo: trimmedProcLotNo } : {}),
  };
};

const buildMaterialListParams = ({ lotDivNo }: ManJbMaterialListParams) => ({
  lotDivNo,
});

const buildMaterialHistoryParams = ({ ordNo }: ManJbMaterialHistoryParams) => ({
  ordNo,
});

const buildPerformanceHistoryParams = ({
  prodOrdNo,
  routCd,
  procLotNo,
}: ManJbPerformanceHistoryParams) => {
  const trimmedProcLotNo = procLotNo?.trim();

  return {
    prodOrdNo,
    routCd,
    ...(trimmedProcLotNo ? { procLotNo: trimmedProcLotNo } : {}),
  };
};

/** GET /man/jb/rout/list — Get production order route list */
export const getManJbRouteList = async (
  params: ManJbRouteListParams,
): Promise<BaseResponse<ManJbRoute[]>> => {
  const response = await apiClient.get("/man/jb/rout/list", {
    params: buildRouteListParams(params),
  });

  return response.data;
};

/** GET /man/jb/list — Get production performance history list */
export const getManJbPerformanceHistory = async (
  params: ManJbPerformanceHistoryParams,
): Promise<BaseResponse<ManJbPerformanceHistory[]>> => {
  const response = await apiClient.get("/man/jb/list", {
    params: buildPerformanceHistoryParams(params),
  });

  return response.data;
};

/** GET /man/jb/mtrl-list — Get input material list */
export const getManJbMaterialList = async (
  params: ManJbMaterialListParams,
): Promise<BaseResponse<ManJbMaterial[]>> => {
  const response = await apiClient.get("/man/jb/mtrl-list", {
    params: buildMaterialListParams(params),
  });

  return response.data;
};

/** GET /man/jb/mtrl-his — Get input material history */
export const getManJbMaterialHistory = async (
  params: ManJbMaterialHistoryParams,
): Promise<BaseResponse<ManJbMaterialHistory[]>> => {
  const response = await apiClient.get("/man/jb/mtrl-his", {
    params: buildMaterialHistoryParams(params),
  });

  return response.data;
};

/** POST /man/jb/insert — Create performance record */
export const insertManJb = async (
  body: ManJbInsertBody,
): Promise<ManJbInsertResponse> => {
  const response = await apiClient.post("/man/jb/insert", body);

  return response.data;
};

/** PUT /man/jb/update — Update performance record */
export const updateManJb = async (
  body: ManJbUpdateBody,
): Promise<ManJbMutationResponse> => {
  const response = await apiClient.put("/man/jb/update", body);

  return response.data;
};

/** POST /man/inaud/save — Save input material records */
export const saveManInaud = async (
  body: ManInaudSaveBody,
): Promise<ManInaudSaveResponse> => {
  const response = await apiClient.post("/man/inaud/save", body);

  return response.data;
};

/** DELETE /man/jb — Delete performance record */
export const deleteManJb = async (
  params: ManJbDeleteParams,
): Promise<ManJbMutationResponse> => {
  const response = await apiClient.delete("/man/jb", { params });

  return response.data;
};

// ─── Bad (불량현황) ────────────────────────────────────────────────────────────

/** GET /man/prod/bad/list */
export const getManProdBadList = async (
  params: ManProdStatusListParams,
): Promise<ManProdListResponse<ManProdBadRow>> =>
  (await apiClient.get("/man/prod/bad/list", { params: { proc_lot_no: params.procLotNo } })).data;

/** POST /man/prod/bad/create */
export const createManProdBad = async (
  body: ManProdBadCreateBody,
): Promise<ManProdMutationResponse> =>
  (await apiClient.post("/man/prod/bad/create", body)).data;

/** PUT /man/prod/bad/update */
export const updateManProdBad = async (
  body: ManProdBadUpdateBody,
): Promise<ManProdMutationResponse> =>
  (await apiClient.put("/man/prod/bad/update", body)).data;

/** DELETE /man/prod/bad/delete */
export const deleteManProdBad = async (
  body: ManProdBadDeleteBody,
): Promise<ManProdMutationResponse> =>
  (await apiClient.delete("/man/prod/bad/delete", { data: body })).data;

// ─── Idle (비가동현황) ─────────────────────────────────────────────────────────

/** GET /man/prod/idle/list */
export const getManProdIdleList = async (
  params: ManProdStatusListParams,
): Promise<ManProdListResponse<ManProdIdleRow>> =>
  (await apiClient.get("/man/prod/idle/list", { params: { proc_lot_no: params.procLotNo } })).data;

/** POST /man/prod/idle/create */
export const createManProdIdle = async (
  body: ManProdIdleCreateBody,
): Promise<ManProdMutationResponse> =>
  (await apiClient.post("/man/prod/idle/create", body)).data;

/** PUT /man/prod/idle/update */
export const updateManProdIdle = async (
  body: ManProdIdleUpdateBody,
): Promise<ManProdMutationResponse> =>
  (await apiClient.put("/man/prod/idle/update", body)).data;

/** DELETE /man/prod/idle/delete */
export const deleteManProdIdle = async (
  body: ManProdIdleDeleteBody,
): Promise<ManProdMutationResponse> =>
  (await apiClient.delete("/man/prod/idle/delete", { data: body })).data;

// ─── Mold (금형점검현황) ───────────────────────────────────────────────────────

/** GET /man/prod/mold/list */
export const getManProdMoldList = async (
  params: ManProdStatusListParams,
): Promise<ManProdListResponse<ManProdMoldRow>> =>
  (await apiClient.get("/man/prod/mold/list", { params: { proc_lot_no: params.procLotNo } })).data;

/** POST /man/prod/mold/create */
export const createManProdMold = async (
  body: ManProdMoldCreateBody,
): Promise<ManProdMutationResponse> =>
  (await apiClient.post("/man/prod/mold/create", body)).data;

/** PUT /man/prod/mold/update */
export const updateManProdMold = async (
  body: ManProdMoldUpdateBody,
): Promise<ManProdMutationResponse> =>
  (await apiClient.put("/man/prod/mold/update", body)).data;

/** DELETE /man/prod/mold/delete */
export const deleteManProdMold = async (
  body: ManProdMoldDeleteBody,
): Promise<ManProdMutationResponse> =>
  (await apiClient.delete("/man/prod/mold/delete", { data: body })).data;
