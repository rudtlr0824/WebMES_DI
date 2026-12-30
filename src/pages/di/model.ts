export type Scalar = string | number | null;
export type Values = Record<string, Scalar>;
export type Option = { value: string; label: string; parent?: string; price?: number; kind?: string;
  name?: string; spec?: string; unit?: string; stage?: string; qty?: number; route?: string; customer?: string;
  speeds?: Record<string,number>; runs?: Assignment[]; made?: Record<string, number>; passed?: boolean;
  remaining?: number; item?: string; untested?: number; available?: number; used?: boolean; due?: string;
};
type Assignment = {id:string; machine:string; qty:number};
export type Field = {
  key: string; label: string; kind: string; required: boolean; choices: string[];
  default: string; ref: string; options?: Option[];
};
export type Row = {
  productId?: string; id: string; cells: Values; values?: Values; version?: number; canDecide?: boolean;
};
export type View = {
  headers?: import("./sales-order/model").Header[];
  bulk?: boolean;
  series?: import("./ControlChart").Series[];
  title: string; tabs: {key: string; title: string}[]; fields: Field[]; columns: string[];
  note: string; rows: Row[]; dateLabel: string | null; editable: boolean; user: string;
  metrics: {label: string; value: Scalar; unit: string; target?: number}[];
  chart?: [string, string];
};
export type Action = "create" | "update" | "delete" | "approve" | "reject";
export type Mutation = { action: Action; values?: Values; id?: string; version?: number };

const fmt = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 6 });
export const display = (value: Scalar) => typeof value === "number" ? fmt.format(value) : value ?? "—";
export const message = (e: unknown) => {
  const detail = (e as { response?: {data?: {detail?: unknown}} })?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return e instanceof Error ? e.message : "처리하지 못했습니다. 연결을 확인하세요.";
};
