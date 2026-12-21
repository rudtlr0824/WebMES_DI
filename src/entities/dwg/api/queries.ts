import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createDwgHistory,
  deleteDwgHistory,
  getDwgHistory,
  getDwgItmMstList,
  updateDwgHistory,
} from "./api.service";
import type { DwgHistoryCreate, DwgHistoryUpdate, DwgKind } from "../model/types";

export const dwgKeys = {
  all: ["dwg"] as const,
  history: (kind: DwgKind, owner: string) => [...dwgKeys.all, kind, owner] as const,
  itmMst: (itmGrpClssCd: string) => [...dwgKeys.all, "itmMst", itmGrpClssCd] as const,
};

/** 위 목록에서 고른 것(설비 · 품목 · 금형)이 있을 때만 그 이력을 받는다 */
export const useDwgHistory = (kind: DwgKind, owner: string | null) =>
  useQuery({
    queryKey: dwgKeys.history(kind, owner ?? ""),
    queryFn: () => getDwgHistory(kind, owner as string),
    enabled: Boolean(owner),
  });

/**
 * 저장이 도중에 실패했다 — 그 앞의 줄은 이미 서버에 들어갔다. 화면이 저장하지 못한 줄만
 * 남기도록 어디까지 들어갔는지 알려 준다 (등록은 보낸 순서대로 몇 건, 수정은 이력 순번)
 */
export class DwgSaveError extends Error {
  readonly savedCreates: number;
  readonly savedUpdateSeqs: number[];

  constructor(message: string, savedCreates: number, savedUpdateSeqs: number[]) {
    super(message);
    this.name = "DwgSaveError";
    this.savedCreates = savedCreates;
    this.savedUpdateSeqs = savedUpdateSeqs;
  }
}

/** 등록 · 수정을 한 번에 보낸 뒤 그 이력을 다시 받는다 */
export const useSaveDwgHistory = (kind: DwgKind) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      owner,
      creates,
      updates,
    }: {
      owner: string;
      creates: DwgHistoryCreate[];
      updates: DwgHistoryUpdate[];
    }) => {
      let savedCreates = 0;
      const savedUpdateSeqs: number[] = [];
      try {
        for (const body of creates) {
          await createDwgHistory(kind, owner, body);
          savedCreates += 1;
        }
        for (const patch of updates) {
          await updateDwgHistory(kind, owner, patch);
          savedUpdateSeqs.push(patch.seq);
        }
      } catch (error) {
        throw new DwgSaveError(
          error instanceof Error ? error.message : "저장하지 못했습니다.",
          savedCreates,
          savedUpdateSeqs,
        );
      }
    },
    onSettled: (_data, _error, { owner }) => {
      void queryClient.invalidateQueries({ queryKey: dwgKeys.history(kind, owner) });
    },
  });
};

export const useDeleteDwgHistory = (kind: DwgKind) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ owner, seq }: { owner: string; seq: number }) =>
      deleteDwgHistory(kind, owner, seq),
    onSuccess: (_data, { owner }) => {
      void queryClient.invalidateQueries({ queryKey: dwgKeys.history(kind, owner) });
    },
  });
};

/** [1802] 품목도면관리 위 품목 목록 — 구분 코드가 비면 전체 */
export const useDwgItmMstList = (itmGrpClssCd: string) =>
  useQuery({
    queryKey: dwgKeys.itmMst(itmGrpClssCd),
    queryFn: () => getDwgItmMstList(itmGrpClssCd || undefined),
  });
