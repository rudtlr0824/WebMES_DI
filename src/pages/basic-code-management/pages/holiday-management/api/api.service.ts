import { apiClient } from "@/shared/lib";
import type {
  DayOffDeletePayload,
  DayOffItem,
  DayOffWritePayload,
} from "./types";

const DAY_OFF_PATH = "/cd/day-off";

function unwrapItems(body: unknown): DayOffItem[] {
  if (Array.isArray(body)) return body as DayOffItem[];
  if (body && typeof body === "object") {
    const rec = body as Record<string, unknown>;
    if (Array.isArray(rec.items)) return rec.items as DayOffItem[];
    if (Array.isArray(rec.data)) return rec.data as DayOffItem[];
  }
  return [];
}

/** GET `/cd/day-off` — 전체 휴무일 목록 */
export const getDayOffList = async (): Promise<DayOffItem[]> => {
  const res = await apiClient.get<unknown>(DAY_OFF_PATH);
  return unwrapItems(res.data);
};

export const postDayOff = async (
  payload: DayOffWritePayload,
): Promise<unknown> => {
  const res = await apiClient.post(DAY_OFF_PATH, payload);
  return res.data;
};

export const putDayOff = async (
  payload: DayOffWritePayload,
): Promise<unknown> => {
  const res = await apiClient.put(DAY_OFF_PATH, payload);
  return res.data;
};

export const deleteDayOff = async (
  payload: DayOffDeletePayload,
): Promise<unknown> => {
  const res = await apiClient.delete(DAY_OFF_PATH, { data: payload });
  return res.data;
};
