import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCoList, postCo, putCo } from "./api.service";
import { coKeys } from "./query-keys";
import type { CoWritePayload } from "./types";

export const useCoListQuery = (coNo?: string) => {
  return useQuery({
    queryKey: coKeys.list(coNo),
    queryFn: () => getCoList(coNo),
  });
};

export const useCoInsertMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CoWritePayload) => postCo(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: coKeys.all });
    },
  });
};

export const useCoUpdateMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CoWritePayload) => putCo(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: coKeys.all });
    },
  });
};
