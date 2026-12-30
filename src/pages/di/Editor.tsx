import { useCancelEntry } from "./useCancelEntry";
import { useState } from "react";
import dayjs from "dayjs";
import { toast } from "sonner";
import type { Field, Mutation, Option, Row, Values, View } from "./model";
import { display } from "./model";
import { PackageLookup } from "./PackageLookup";
import { Picker } from "./Picker";

type Props = {
  data: View; sheet: string; row: Row | null; product: string; close: () => void;
  save: (change: Mutation) => void; busy: boolean; error: string;
};
const compatible = (lot: Option | undefined, stage?: string) =>
  !lot || !!stage && !!lot.route?.includes(stage === "스택" ? "CNC" : stage);
export function Editor({ data, sheet, row, product, close, save, busy, error }: Props) {
  const [values, setValues] = useState<Values>(() => {
    if (row?.values) return row.values;
    const v: Values = Object.fromEntries(data.fields.map(f => [f.key, f.default ||
      (f.kind === "date" && f.required ? dayjs().format("YYYY-MM-DD") : "")]));
    if (product) v.product = product;
    return v;
  });
  const [scan, setScan] = useState("");
  const [invalid, setInvalid] = useState("");
  const [dirty, setDirty] = useState(false);
  const options = (key:string) => data.fields.find(f => f.key === key)?.options ?? [];
  const selected = (key:string, v = values) => options(key).find(o => o.value === v[key]);
  const lot = data.fields.find(f => f.ref === "orders");
  const current = selected("lot");
  const material = selected("item");
  const speed = current?.speeds?.[String(values.machine)];
  const isPart = ["items","products"].includes(sheet);
  const {ref,cancel} = useCancelEntry(true,dirty || !!scan,busy,close);
  function choices(f: Field, v = values) {
    const order = selected("lot", v);
    const list = (f.options ?? []).filter(o => {
      if (f.ref === "tools") return o.parent === v.product;
      if (f.ref === "machines" && order) {
        if (!compatible(order, o.stage)) return false;
        return true;
      }
      if (f.ref === "orders") {
        if (sheet === "shipments") return o.passed && !!o.remaining;
        if (["plans","runs","finals","checks"].includes(sheet) && o.passed) return false;
        if (sheet === "moves" && v.customer && v.customer !== o.customer) return false;
      }
      if (f.ref === "requests") return !o.used;
      if (f.ref === "purchases") return sheet === "incoming" ? !!o.untested :
        !!o.available && (!v.item || v.item === o.item);
      return true;
    });
    if (row && row.values?.[f.key] && v[f.key] === row.values[f.key] && !list.some(o => o.value === v[f.key])) {
      const old = String(v[f.key]);
      list.push(f.options?.find(o => o.value === old) ?? {value:old,label:old});
    }
    return list;
  }
  function change(f: Field, value: string) {
    setDirty(true);
    setInvalid("");
    const v: Values = { ...values, [f.key]: value };
    const found = selected(f.key, v);
    const order = selected("lot", v);
    if (f.key === "code" && isPart) {
      v.name = found?.name || "";
      v.spec = found?.spec || "";
      if (sheet === "items") v.unit = found?.unit || "";
    }
    if (f.key === "product" && "tool" in v) v.tool = "";
    if (sheet === "moves" && f.key === "item" && found?.kind !== "비트" &&
        ["연마출고","재입고","연마폐기"].includes(String(v.action))) v.action = "사용";
    if (f.key === "item" && sheet === "requests") v.price = found?.price ?? "";
    if (f.key === "request" && found?.due) v.due = found.due;
    if (f.key === "purchase" && found) {
      if (sheet === "moves") Object.assign(v,{item:found.item, action:"입고", qty:found.available, customer:"", deduct:"",lot:""});
      if (sheet === "incoming") v.qty = found.untested ?? "";
    }
    if (sheet === "moves" && ["item","action","customer"].includes(f.key)) {
      if (f.key === "item" && v.purchase) v.qty = "";
      if (f.key === "item" || v.action !== "입고") v.purchase = "";
      if (selected("item",v)?.kind !== "원판사급") v.customer = "";
      if (!v.customer || v.action !== "사용") v.deduct = "";
      if (v.customer && order && v.customer !== order.customer) v.lot = "";
    }
    if (f.key === "lot") {
      const first = order?.route?.split(" → ")[0];
      if ("stage" in v) v.stage = first ?? "";
      if ("process" in v) v.process = Object.keys(order?.made || {}).find(k => Number(order?.made?.[k]) > 0) ?? first ?? "";
      if ("machine" in v && (!v.machine || !compatible(order, selected("machine", v)?.stage) || sheet === "runs")) {
        const field = data.fields.find(x => x.key === "machine")!;
        const list = choices(field,v);
        v.machine = list.length === 1 ? list[0].value : "";
      }
      if (["finals","checks"].includes(sheet)) v.qty = order?.qty ?? "";
      if (sheet === "shipments") v.qty = order?.remaining ?? "";
      if (sheet === "moves" && material?.kind === "원판사급") v.customer = order?.customer ?? "";
    }
    if (order && sheet === "runs" && ["lot","machine"].includes(f.key)) {
      const stage = selected("machine",v)?.stage;
      const used = (order.runs ?? []).filter(r=>r.id!==row?.id &&
        options("machine").find(m=>m.value===r.machine)?.stage===stage).reduce((n,r)=>n+r.qty,0);
      v.qty = stage ? Math.max(0,Number(order.qty)-used) || "" : "";
    }
    if (sheet === "completions" && ["lot","process"].includes(f.key)) v.qty = order?.made?.[String(v.process)] || "";
    if (sheet === "finals" && f.key === "defect" && Number(value)>0) v.result = "불합격";
    setValues(v);
  }

  const fields = data.fields.filter(f => {
    if (sheet === "moves") {
      if (f.key === "purchase") return values.action === "입고" && material?.kind !== "원판사급";
      if (f.key === "customer") return material?.kind === "원판사급";
      if (f.key === "deduct") return material?.kind === "원판사급" && values.action === "사용";
    }
    return !product || f.key !== "product";
  });
  const label = (f:Field) => isPart && f.key === "code" ? "품목코드" : f.label;
  function field(f: Field) {
    const props = {
      name: f.key, "aria-label": label(f), required: f.required, value: values[f.key] ?? "",
      onChange: (e: { target: { value: string } }) => change(f, e.target.value),
    };
    if (f.options) {
      const list = choices(f);
      return <Picker label={label(f)} options={list} value={String(props.value)} disabled={busy}
        change={val => change(f,val)} placeholder={f.ref === "tools" && !values.product ? "제품 먼저 선택" :
          list.length ? "검색 또는 선택" : "선택 가능 항목 없음"} />;
    }
    if (f.kind === "choice") {
      const list = f.choices.filter(k => {
        if (f.key === "process" && current) return current.route?.includes(k);
        if (f.key === "stage") return compatible(current, k);
        if (sheet === "moves" && f.key === "action" && material?.kind !== "비트") return !["재입고","연마출고","연마폐기"].includes(k);
        return true;
      });
      return <select {...props}>{list.map(k => <option key={k}>{k}</option>)}</select>;
    }
    if (["date","time"].includes(f.kind)) return <input type={f.kind} {...props} />;
    if (f.kind !== "text") {
      const integer = f.kind === "count" || f.kind === "integer";
      const min = f.kind === "signed" ? undefined : f.kind === "positive" ? 0.000001 : f.kind === "count" ? 1 : 0;
      return <input type="number" step={integer ? 1 : "0.000001"} min={min} {...props} />;
    }
    return <input type="text" readOnly={isPart && f.key === "name" && !!selected("code")?.name}
      maxLength={["memo","issue","action","reason","caution"].includes(f.key) ? 500 : 80} {...props} />;
  }
  return <form ref={ref} className="di-entry" aria-label="입력 행" onSubmit={e => {
    e.preventDefault();
    if (busy) return;
    const missingField = fields.find(f => f.required && f.options && !values[f.key]);
    if (missingField) {
      setInvalid(label(missingField) + " 항목을 목록에서 선택하세요.");
      e.currentTarget.querySelector<HTMLInputElement>('input[aria-label="' + label(missingField) + '"]')?.focus();
      return;
    }
    const clean = Object.fromEntries(fields.map(f => [f.key, values[f.key] ?? ""]));
    if (product) clean.product = product;
    save({action:row ? "update":"create",values:clean,id:row?.id,version:row?.version});
  }}>
    <div className="di-entry-head">
      <strong>{row ? "선택 행 수정" : "새 행 추가"}</strong>
      {sheet === "moves" && values.action === "입고" && material?.kind !== "원판사급" &&
        <span>발주 입고는 발주번호를 먼저 선택하세요. 품목과 합격 잔량이 자동 입력됩니다.</span>}
      {lot && <input type="search" aria-label="LOT 바코드" placeholder="LOT 번호를 스캔하거나 입력 후 Enter" value={scan}
        onChange={e=>setScan(e.target.value)} onKeyDown={e=>{
          if (e.key !== "Enter") return;
          e.preventDefault();
          const found = choices(lot).find(o=>o.label.split(" · ")[0].toUpperCase() === scan.trim().toUpperCase());
          if (!found) {toast.error("지금 선택할 수 있는 LOT가 아닙니다."); return;}
          change(lot, found.value);
          setScan("");
        }} />}
      {sheet === "requests" && <strong>청구액 {display(Number(values.qty)*Number(values.price))}원</strong>}
      {sheet === "runs" && !!speed && <span>설비 기준 {display(speed)}장/시간
        {Number(values.qty)>0 && " · 예상 " + Math.ceil(Number(values.qty)*60/speed) + "분"}</span>}
      {current && sheet === "completions" && <span>매출 등록 가능 {current.made?.[String(values.process)] || 0}장</span>}
      <div className="di-entry-actions">
        <button type="button" disabled={busy} onClick={cancel}>취소</button>
        <button type="submit" className="di-primary" disabled={busy}>{busy ? "처리 중" : "저장"}</button>
      </div>
    </div>
    {!row && sheet === "machines" && <PackageLookup copy={source=>{
      setDirty(true); setValues({...values,...source});
    }} />}
    <fieldset disabled={busy} onKeyDown={e => {
      if (e.key === "Enter" && (e.target as HTMLElement).closest(".dx-selectbox")) e.preventDefault();
    }}>
      {fields.map(f => <div key={f.key} className={f.options ? "di-ref" : ""}>
        <span>{label(f)}{f.required && <b> *</b>}</span>{field(f)}
      </div>)}
    </fieldset>
    {(invalid || error) && <div className="di-error" role="alert">{invalid || error}</div>}
  </form>;
}
