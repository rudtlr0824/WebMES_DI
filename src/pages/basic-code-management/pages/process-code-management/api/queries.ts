import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProcessCode } from "../model/types";
import { deleteRout, getRoutList, postRout, putRout } from "./api.service";
import {
  mapRoutApiToRow,
  rowToRoutUpdatePayload,
  rowToRoutWritePayload,
} from "./map";
import { processCodeQueryKeys } from "./query-keys";
import type { CdRoutListItem } from "./types";

export const useRoutListQuery = () => {
  return useQuery<CdRoutListItem[], Error, ProcessCode[]>({
    queryKey: processCodeQueryKeys.routList(),
    queryFn: getRoutList,
    select: (items) => items.map(mapRoutApiToRow),
  });
};

const invalidateRoutList = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: processCodeQueryKeys.routList() });
};

/**
 * `POST /cd/rout` — `docs/basic-code.md` → **Rout insert** (yangi qator, `isNew`).
 */
export const useRoutCreateMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (row: ProcessCode) => postRout(rowToRoutWritePayload(row)),
    onSuccess: () => invalidateRoutList(qc),
  });
};

/**
 * `PUT /cd/rout` — `docs/basic-code.md` → **Rout update** (mavjud qator).
 * Body: `routOrdSeq`, `routCd`, `routNm`, `locCd`, `routRmk`, `deltFlg` (masalan `"N"`).
 */
export const useRoutUpdateMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (row: ProcessCode) => putRout(rowToRoutUpdatePayload(row)),
    onSuccess: () => invalidateRoutList(qc),
  });
};

/**
 * Jadval **저장**: `isNew` bo‘lsa create, aks holda update (`PUT` + `deltFlg`).
 */
export const useRoutSaveMutation = () => {
  const createMutation = useRoutCreateMutation();
  const updateMutation = useRoutUpdateMutation();
  return useMutation({
    mutationFn: async (row: ProcessCode) =>
      row.isNew
        ? createMutation.mutateAsync(row)
        : updateMutation.mutateAsync(row),
  });
};

/**
 * `DELETE /cd/rout/{rout_cd}` — `docs/basic-code.md` → **Rout delete**.
 * Path: `rout_cd` = jadvaldagi `공정코드` (`routCd`).
 */
export const useRoutDeleteMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (routCd: string) => deleteRout(routCd),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: processCodeQueryKeys.routList() });
    },
  });
};
