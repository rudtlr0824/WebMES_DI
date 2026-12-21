import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteEq,
  getEqList,
  postEq,
  putEq,
} from "./api.service";
import { mapApiItemToRow, rowToWritePayload } from "./map";
import { equipmentCodeQueryKeys } from "./query-keys";
import type { EquipmentCode } from "../model/types";

export const useEqListQuery = () => {
  return useQuery({
    queryKey: equipmentCodeQueryKeys.list(),
    queryFn: getEqList,
    staleTime: 5 * 60 * 1000,
    select: (items) => items.map(mapApiItemToRow),
  });
};

export const useEqSaveMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: EquipmentCode) => {
      const payload = rowToWritePayload(row);
      if (row.isNew) {
        return postEq(payload);
      }
      return putEq(payload);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: equipmentCodeQueryKeys.list() });
    },
  });
};

export const useEqDeleteMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (prodEqNo: string) => deleteEq(prodEqNo),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: equipmentCodeQueryKeys.list() });
    },
  });
};
