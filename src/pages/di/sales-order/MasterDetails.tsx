import type { RefObject } from "react";
import { PanelHeader, ResizableLayout } from "@/shared";
import { Picker } from "../Picker";
import { display } from "../model";
import { summary, type Line, type Header, type Sales } from "./model";

type Props = {
  data: Sales; order?: Header; edit: boolean; busy: boolean; update: (h: Header) => void;
  formRef: RefObject<HTMLFormElement|null>; focusSeq:number; focus:(seq:number)=>void;
  onCancel: () => void; onSave: () => void; error: string;
};

export function MasterDetails({data,order:h,edit,busy,update,onCancel,onSave,error,formRef,focusSeq,focus}:Props) {
  if (!h) return <section className="panel di-sales-panel"><PanelHeader title="상세정보" />
    <p>수주를 선택하거나 추가를 눌러 주세요.</p></section>;
  const totals = summary(h);
  const blocked = busy || !edit;
  const products = data.products.filter(p => p.parent === h.customer);
  const line = (i:number, patch:Partial<Line>) =>
    update({...h,lines:h.lines.map((x,j)=>i === j ? {...x,...patch} : x)});
  return <form className="di-sales-details" ref={formRef}
    onSubmit={e=>{e.preventDefault();if(!blocked) onSave();}}
    onKeyDown={e=>{if(e.key==="Enter" && (e.target as HTMLElement).closest(".dx-selectbox")) e.preventDefault();}}>
    <ResizableLayout axis="y" initialFirstSize={170} minFirstSize={118} minSecondSize={160}
      first={<section className="panel di-sales-info">
        <PanelHeader title="상세정보" printable={false}>
          {edit && <button type="button" disabled={busy} onClick={onCancel}>취소</button>}
        </PanelHeader>
        <div className="di-master-fields">
          <span>수주번호</span><div><input aria-label="수주번호" readOnly value={h.code}/></div>
          <span>고객사</span><div>
            <Picker label="고객사" value={h.customer} options={data.customers} disabled={blocked || !!totals.issued}
              change={customer=>update({...h,customer,lines:h.lines.map(l=>({...l,product:""}))})}/></div>
          <span>접수일</span><div><input aria-label="수주 접수일" type="date" required value={h.day}
            disabled={blocked || !!totals.issued} onChange={e=>update({...h,day:e.target.value})}/></div>
          <span>납기일</span><div><input aria-label="납기일" type="date" required min={h.day} value={h.due}
            disabled={blocked} onChange={e=>update({...h,due:e.target.value,lines:h.lines.map(l=>!l.issued && l.due===h.due ? {...l,due:e.target.value}:l)})}/></div>
          <span>담당자</span><div><Picker label="담당자" value={h.owner} options={data.owners}
            disabled={blocked} change={owner=>update({...h,owner})}/></div>
          <span>비고</span><div><input aria-label="수주 비고" maxLength={500} value={h.memo || ""}
            disabled={blocked} onChange={e=>update({...h,memo:e.target.value})}/></div>
        </div>
      </section>}
      second={<section className="panel di-sales-panel">
        <PanelHeader title="수주물품내역" count={h.lines.length} meta={[h.code]} />
        {edit && h.customer && !products.length && <p>제품등록관리에서 이 고객사의 제품을 먼저 등록하세요.</p>}
        {error && <div role="alert" className="di-error">{error}</div>}
        <div className="di-sales-scroll">
          <table><thead><tr><th>순번</th><th>제품</th><th>수주량</th><th>지시 누계</th><th>잔량</th>
            <th>상세 납기일</th><th>비고</th></tr></thead>
            <tbody>{h.lines.map((l,i)=><tr key={l.id || l.seq} aria-selected={l.seq===focusSeq}
              onClick={()=>focus(l.seq)} onFocus={()=>focus(l.seq)}>
              <td>{l.seq}</td><td>{edit ? <Picker label={"제품 "+l.seq} value={l.product} options={products}
                placeholder={h.customer ? "제품 선택" : "고객사 먼저 선택"}
                disabled={!h.customer || busy || !!l.issued} change={product=>line(i,{product})}/> : l.label}</td>
              <td>{edit ? <input aria-label={"수주량 "+l.seq} type="number" min={Math.max(1,l.issued)} max={2000000000}
                required disabled={busy} value={l.qty} onChange={e=>line(i,{qty:e.target.value})}/> : display(l.qty)}</td>
              <td>{display(l.issued)}</td><td>{display(Number(l.qty)-l.issued)}</td>
              <td>{edit ? <input aria-label={"상세 납기일 "+l.seq} type="date" min={h.day} required value={l.due}
                disabled={busy || !!l.issued} onChange={e=>line(i,{due:e.target.value})}/> : l.due}</td>
              <td>{edit ? <input aria-label={"상세 비고 "+l.seq} maxLength={500} value={l.memo || ""} disabled={busy}
                onChange={e=>line(i,{memo:e.target.value})}/> : l.memo}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <footer>수주 {display(totals.qty)}장　|　지시 {display(totals.issued)}장　|　미지시 잔량 <strong>{display(totals.remaining)}장</strong></footer>
      </section>}/>
  </form>;
}
