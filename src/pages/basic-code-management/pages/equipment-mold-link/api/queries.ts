import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteEqMold, getEqMoldList, postEqMold } from "./api.service";
import { eqMoldLinkQueryKeys } from "./query-keys";
import type { EqMoldWriteBody } from "./types";

export function useEqMoldLinkListQuery(eqNo: string | undefined) {
  return useQuery({
    queryKey: eqMoldLinkQueryKeys.list(eqNo ?? ""),
    queryFn: () => getEqMoldList(eqNo!),
    enabled: Boolean(eqNo?.trim()),
  });
}

export function useEqMoldLinkPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: EqMoldWriteBody) => postEqMold(body),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({
        queryKey: eqMoldLinkQueryKeys.list(vars.eqNo),
      });
    },
  });
}

export function useEqMoldLinkDeleteMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: EqMoldWriteBody) => deleteEqMold(body),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({
        queryKey: eqMoldLinkQueryKeys.list(vars.eqNo),
      });
    },
  });
}
