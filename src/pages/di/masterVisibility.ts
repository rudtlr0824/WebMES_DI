// Keep historical transactions intact. Exclude only master keys created before the DI migration.
import { apiClient } from "@/shared/lib/base";

const fields: Record<string, string> = {
  "/cd/item": "itmCd", "/cd/itm-call": "itmCd", "/dwg/itm/mst/list": "itmCd",
  "/cd/co": "coNo", "/cd/co-call": "coNo", "/cd/item-rep": "carTpCd",
  "/cd/item-group": "itmGrpCd", "/cd/item-group-detail": "itmGrpCd",
  "/cd/eq": "prodEqNo", "/cd/eq-call": "prodEqNo", "/cd/rout": "routCd",
  "/cd/mold": "moldNo", "/cd/mold-call": "moldNo", "/cd/eq-mold": "moldNo",
  "/cd/day-off": "expt_dt", "/sys/notice": "creDt", "/sys/request": "creDt",
};
type Codes = Record<string, string[]>;
let cache: Promise<Codes> | undefined;
function archived() {
  return cache ??= apiClient.get<Codes>("/di/masters/hidden").then(r => r.data).catch(error => {
    cache = undefined;
    throw error;
  });
}

apiClient.interceptors.response.use(async response => {
  const { method, url } = response.config;
  const key = fields[url?.split("?")[0] ?? ""];
  if (method !== "get" || !key) return response;
  const data = response.data;
  const rows: Record<string, unknown>[] = Array.isArray(data) ? data : data?.data ?? data?.items;
  if (!Array.isArray(rows) || !rows.length) return response;
  const remove = new Set((await archived())[key]);
  const visible = rows.filter(row => {
    if (key === "creDt") {
      const stamp = String(row.creDt ?? "").replace(/\D/g, "").slice(0, 8);
      return stamp.length !== 8 || stamp >= "20261228";
    }
    const code = row[key] ?? row.itm_cd ?? row.moldCd ?? row.mold_no;
    return !remove.has(String(code ?? "").trim().toUpperCase());
  });
  if (Array.isArray(data)) response.data = visible;
  else if (Array.isArray(data.data)) data.data = visible;
  else data.items = visible;
  return response;
});
