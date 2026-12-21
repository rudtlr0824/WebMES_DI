import { apiClient } from "@/shared/lib";
import type { CdEqMoldLinkItem, EqMoldWriteBody } from "./types";

const EQ_MOLD_PATH = "/cd/eq-mold";

function unwrapList(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  if (body && typeof body === "object" && "data" in body) {
    const d = (body as { data: unknown }).data;
    if (Array.isArray(d)) return d;
  }
  return [];
}

function mapRawToLinkItem(raw: Record<string, unknown>): CdEqMoldLinkItem {
  const moldCd = String(
    raw.moldCd ?? raw.MOLD_CD ?? raw.moldNo ?? raw.MOLD_NO ?? "",
  );
  const moldSeq = Number(raw.moldSeq ?? raw.MOLD_SEQ ?? 0);
  const nm = String(raw.nm ?? raw.NM ?? "");
  return { nm, moldCd, moldSeq };
}

export async function getEqMoldList(eqNo: string): Promise<CdEqMoldLinkItem[]> {
  const response = await apiClient.get<unknown>(EQ_MOLD_PATH, {
    params: { eqNo },
  });
  return unwrapList(response.data).map((row) =>
    mapRawToLinkItem(row as Record<string, unknown>),
  );
}

export async function postEqMold(body: EqMoldWriteBody): Promise<void> {
  await apiClient.post(EQ_MOLD_PATH, body);
}

export async function deleteEqMold(body: EqMoldWriteBody): Promise<void> {
  await apiClient.delete(EQ_MOLD_PATH, { data: body });
}
