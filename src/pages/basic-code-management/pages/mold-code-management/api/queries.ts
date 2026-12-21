/**
 * 금형코드 — `docs/basic-code.md` (CRUD `/cd/mold`).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MoldCode } from "../model/types";
import { deleteMold, getCoCallList, getMoldList, postMold, putMold } from "./api.service";
import {
  mapMoldApiToRow,
  rowToMoldUpdatePayload,
  rowToMoldWritePayload,
} from "./map";
import { moldCodeQueryKeys } from "./query-keys";
import type { CdMoldListItem } from "./types";

export const useMoldListQuery = () => {
  return useQuery<CdMoldListItem[], Error, MoldCode[]>({
    queryKey: moldCodeQueryKeys.moldList(),
    queryFn: getMoldList,
    staleTime: 5 * 60 * 1000,
    select: (items) => items.map(mapMoldApiToRow),
  });
};

/** `GET /cd/co-call` — 제작업체 combo */
export const useCoCallListQuery = () => {
  return useQuery({
    queryKey: moldCodeQueryKeys.coCallList(),
    queryFn: getCoCallList,
  });
};

const invalidateMoldList = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: moldCodeQueryKeys.moldList() });
};

/** equipment-code `useEqSaveMutation` bilan bir xil tuzilma */
export const useMoldSaveMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: MoldCode) => {
      if (row.isNew) {
        return postMold(rowToMoldWritePayload(row));
      }
      return putMold(rowToMoldUpdatePayload(row));
    },
    onSuccess: () => invalidateMoldList(qc),
  });
};

export const useMoldDeleteMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (row: MoldCode) => deleteMold(row),
    onSuccess: () => invalidateMoldList(qc),
  });
};
