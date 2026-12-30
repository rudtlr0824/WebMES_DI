import type { Option } from "../model";

export type Line = {
  id?: string; seq: number; product: string; label: string; qty: number | string;
  due: string; memo: string | null; issued: number; remaining: number;
};
export type Header = {
  id?: string; version?: number; code: string; customer: string; day: string; due: string;
  owner: string; memo: string | null; lines: Line[];
};
export type Sales = {
  headers: Header[]; products: Option[]; customers: Option[]; owners: Option[]; user: string; editable: boolean;
};
export const emptyLine = (due: string, seq: number): Line => ({
  seq, due, product: "", qty: "", memo: "", label: "", issued: 0, remaining: 0,
});
export const summary = (h: Header) => {
  const qty = h.lines.reduce((n,l) => n + Number(l.qty), 0);
  const issued = h.lines.reduce((n,l) => n + l.issued, 0);
  const remaining = qty - issued;
  return {qty, issued, remaining, state: issued === 0 ? "미지시" : remaining ? "부분 지시" : "지시 완료"};
};
