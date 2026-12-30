import { useCancelEntry } from "./useCancelEntry";
import { useState } from "react";
import dayjs from "dayjs";
import { Picker } from "./Picker";
import { display, type Mutation, type Row, type View } from "./model";
import { summary, type Line } from "./sales-order/model";

type Props = { data:View; row:Row | null; close:()=>void; busy:boolean; error:string;
  save:(change:Mutation)=>void };

export function Issue({data,row,close,busy,error,save}:Props) {
  const v = row?.values;
  const headers = data.headers ?? [];
  const ordered = !!data.headers;
  const old = headers.find(h=>h.code===v?.order_no);
  const [headerId, setHeader] = useState(old?.id || "");
  const [lineId, setLine] = useState(old?.lines.find(l=>l.seq===v?.order_line)?.id || "");
  const [version, setVersion] = useState(old?.version);
  const header = headers.find(h=>h.id===headerId);
  const line = header?.lines.find(l=>l.id===lineId);
  const [product,setProduct] = useState(String(v?.product || ""));
  const [tool,setTool] = useState(String(v?.tool || ""));
  const [qty,setQty] = useState(String(v?.qty || ""));
  const [owner,setOwner] = useState(String(v?.owner || data.user));
  const [lot,setLot] = useState(String(v?.lot_no || ""));
  const [route,setRoute] = useState(String(v?.route || "CNC"));
  const [memo,setMemo] = useState(String(v?.memo || ""));
  const today = dayjs().format("YYYY-MM-DD");
  const [received,setReceived] = useState(String(v?.received || today));
  const [due,setDue] = useState(String(v?.due || today));
  const signature = JSON.stringify([headerId,lineId,product,tool,qty,owner,lot,route,memo,received,due]);
  const [initial] = useState(signature);
  const {ref,cancel} = useCancelEntry(true,signature!==initial,busy,close);
  const options = (key:string) => data.fields.find(f=>f.key===key)?.options ?? [];
  const tools = (id:string) => options("tool").filter(t=>t.parent===id);
  const available = (line?.remaining ?? 0) + Number(v?.qty || 0);
  const chooseProduct = (id:string) => {
    setProduct(id);
    const choices = tools(id);
    setTool(choices.length===1 ? choices[0].value : "");
  };
  const chooseLine = (l?:Line) => {
    setLine(l?.id || ""); chooseProduct(l?.product || ""); setQty(String(l?.remaining || ""));
  };
  const stale = ordered && headerId && (!header || header.version!==version);
  return <form ref={ref} className="di-entry di-issue" aria-label="입력 행" onSubmit={e=>{
    e.preventDefault();
    if (busy || stale) return;
    save({action:row?"update":"create",id:row?.id,version:row?.version,
      values:{lot_no:lot,tool,qty,owner,route,memo,...(ordered ? {line_id:lineId,header_version:version ?? null}
        : {product,received,due})}});
  }} onKeyDown={e=>{if(e.key==="Enter" && (e.target as HTMLElement).closest(".dx-selectbox"))e.preventDefault();}}>
    <div className="di-entry-head"><strong>{ordered ? "수주 작업지시" : "독립 작업지시"}</strong>
      {line && <>수주 {display(line.qty)}장　지시 누계 {display(line.issued)}장　발행 가능 {display(available)}장　
        {Number(qty)>available ? "지시 가능 수량 초과" : "저장 후 잔량 "+display(available-Number(qty))+"장"}</>}
      <div className="di-entry-actions">
        <button type="button" disabled={busy} onClick={cancel}>취소</button>
        <button type="submit" className="di-primary" disabled={busy || !!stale || !product || !tool || !owner ||
          (ordered && !line)}>저장</button>
      </div>
    </div>
    <fieldset disabled={busy}>
      {ordered ? <>
        <div className="di-ref"><span>수주번호 *</span>
          <Picker label="수주번호" disabled={!!row || busy} options={headers.filter(h=>h===old || summary(h).remaining>0)
            .map(h=>({value:h.id!,label:[h.code,h.customer,"잔량 "+summary(h).remaining+"장"].join(" · ")}))}
            value={headerId} placeholder="수주번호 · 고객사 검색" change={id=>{
              const h=headers.find(x=>x.id===id);
              setHeader(id); setVersion(h?.version);
              const lines=h?.lines.filter(l=>l.remaining>0);
              chooseLine(lines?.length===1 ? lines[0] : undefined);
            }}/></div>
        <div className="di-ref"><span>수주 상세 *</span>
          <Picker label="수주 상세" disabled={!!row || !header || busy} value={lineId}
            options={(header?.lines ?? []).filter(l=>l.remaining>0 || l.id===lineId).map(l=>({value:l.id!,
              label:l.seq+" · "+l.label+" · 잔량 "+l.remaining+"장 · "+l.due}))}
            placeholder="순번 · 제품 선택" change={id=>chooseLine(header?.lines.find(l=>l.id===id))}/></div>
        <div><span>수주 접수일</span><input readOnly value={header?.day || ""}/></div>
        <div><span>납기일</span><input readOnly value={line?.due || ""}/></div>
      </> : <>
        <div className="di-ref"><span>제품 *</span><Picker label="제품" value={product}
          disabled={busy} options={options("product")} change={chooseProduct}/></div>
        <div><span>지시일 *</span><input aria-label="지시일" required type="date" value={received}
          onChange={e=>setReceived(e.target.value)}/></div>
        <div><span>목표일 *</span><input aria-label="목표일" required type="date" min={received} value={due}
          onChange={e=>setDue(e.target.value)}/></div>
      </>}
      <div className="di-ref"><span>툴 번호 / 레이어 *</span><Picker label="툴 번호 / 레이어" options={tools(product)}
        value={tool} disabled={!product || busy} change={setTool}/></div>
    </fieldset>
    <fieldset disabled={busy}>
      <div className="di-ref"><span>LOT 번호 (생산 묶음)</span><input aria-label="LOT 번호" value={lot} maxLength={80}
        readOnly={!!row} placeholder="비우면 자동 발행" onChange={e=>setLot(e.target.value)}/></div>
      <div><span>지시 수량 (장) *</span><input aria-label="지시 수량 (장)" type="number" required min={1}
        max={ordered ? available:2000000000} value={qty} onChange={e=>setQty(e.target.value)}/></div>
      <div><span>작업 경로 *</span><select aria-label="작업 경로" value={route} onChange={e=>setRoute(e.target.value)}>
        {data.fields.find(f=>f.key==="route")!.choices.map(k=><option key={k}>{k}</option>)}</select></div>
      <div><span>담당자 *</span><Picker label="담당자" value={owner} options={options("owner")} disabled={busy}
        change={setOwner}/></div>
      <div><span>비고</span><input aria-label="비고" maxLength={500} value={memo} onChange={e=>setMemo(e.target.value)}/></div>
    </fieldset>
    <aside>작업지시번호는 LOT 번호 앞에 WO-를 붙입니다. 실적등록에서는 LOT 번호로 조회하세요.</aside>
    {ordered && !row && !headers.some(h=>summary(h).remaining) && <aside>미지시 잔량이 없습니다. 수주등록(대일)에서 수주를 등록하세요.</aside>}
    {product && !tools(product).length && <aside>제품등록관리에서 해당 제품의 툴을 먼저 등록하세요.</aside>}
    {stale && <aside>수주가 변경되었습니다. 취소 후 다시 선택하세요.</aside>}
    {error && <div role="alert" className="di-error">{error}</div>}
  </form>;
}
