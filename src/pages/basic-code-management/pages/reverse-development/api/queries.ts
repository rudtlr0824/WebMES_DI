import { useQuery } from "@tanstack/react-query";
import { getBomExplosion } from "./api.service";
import type {
  BomExplosionItem,
  BomExplosionParams,
  ExplosionMode,
} from "./types";

export const bomExplosionKeys = {
  all: ["bom-explosion"] as const,
  list: (params: BomExplosionParams | null, modes: ExplosionMode[]) =>
    [
      ...bomExplosionKeys.all,
      "list",
      params,
      modes.map((m) => `${m.direction}:${m.depth}`).sort(),
    ] as const,
};

/** 전개 결과 한 줄 — 어떤 조합에서 왔는지 함께 들고 다닌다 */
export type BomExplosionResult = BomExplosionItem & { mode: ExplosionMode };

/**
 * 고른 전개 방식(정전개/역전개 × 단단계/다단계)을 모두 조회해서 이어 붙인다.
 * 품목과 기준수량은 API 필수라 값이 없으면 조회하지 않는다.
 */
export const useBomExplosionQuery = (
  params: BomExplosionParams | null,
  modes: ExplosionMode[],
) => {
  return useQuery<BomExplosionResult[]>({
    queryKey: bomExplosionKeys.list(params, modes),
    queryFn: async () => {
      const lists = await Promise.all(
        modes.map((mode) =>
          getBomExplosion(mode, params as BomExplosionParams).then((rows) =>
            rows.map((row) => ({ ...row, mode })),
          ),
        ),
      );
      return lists.flat();
    },
    enabled: Boolean(params?.itm_cd) && modes.length > 0,
  });
};
