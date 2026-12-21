import { apiClient } from "@/shared/lib";
import type {
  BomExplosionItem,
  BomExplosionParams,
  ExplosionMode,
} from "./types";

/** 방향·깊이 조합별 엔드포인트 */
const PATHS: Record<string, string> = {
  "forward:single": "/cd/jjg/dan",
  "forward:multi": "/cd/jjg/da",
  "reverse:single": "/cd/yjg/dan",
  "reverse:multi": "/cd/yjg/da",
};

/** 응답이 배열 그대로 오거나 `{items|data: [...]}` 로 온다 */
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (!body || typeof body !== "object") return [];
  const rec = body as { items?: unknown; data?: unknown };
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (Array.isArray(rec.data)) return rec.data as T[];
  return [];
}

export const getBomExplosion = async (
  mode: ExplosionMode,
  params: BomExplosionParams,
): Promise<BomExplosionItem[]> => {
  const path = PATHS[`${mode.direction}:${mode.depth}`];
  const response = await apiClient.get<unknown>(path, { params });
  return unwrapList<BomExplosionItem>(response.data);
};
