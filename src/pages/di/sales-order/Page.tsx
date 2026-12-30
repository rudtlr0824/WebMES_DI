// 기존 order-registration/Page.tsx를 복사해 대일 전용 API와 명세 행 편집을 연결한다.
import { PanelHeader, ResizableLayout } from "@/shared";
import { useRef, useState } from "react";
import dayjs from "dayjs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/shared/lib/base";
import { FilterGroup, useFilter } from "@/features/filter";
import { defaultPeriod } from "@/shared/utils/defaultPeriod";
import { useCancelEntry } from "../useCancelEntry";
import { useRegisterRibbon } from "@/features/ribbon";
import { display, message } from "../model";
import { emptyLine, summary, type Header, type Sales } from "./model";
import { MasterDetails } from "./MasterDetails";
import "../styles.scss";

function MasterList({ rows, selected, onRowSelect, locked }: {
  rows: Header[]; selected?: string; onRowSelect: (row: Header) => void; locked: boolean;
}) {
  return <section className="panel di-sales-panel">
    <PanelHeader title="수주 목록" count={rows.length} />
    <div className="di-sales-scroll"><table>
      <thead><tr><th>수주번호 / 고객사</th><th>접수일 / 납기일</th><th>수주량</th><th>잔량</th><th>상태</th></tr></thead>
      <tbody>{rows.map(h => {
        const {qty,remaining,state} = summary(h);
        return <tr key={h.id} aria-selected={h.id === selected} onClick={() => !locked && onRowSelect(h)}>
          <td><button disabled={locked} type="button">{h.code}</button><br/>{h.customer}</td>
          <td>{h.day}<br/>{h.due}</td><td>{display(qty)}</td><td>{display(remaining)}</td><td>{state}</td>
        </tr>;
      })}</tbody>
    </table>{!rows.length && <p>조회된 수주가 없습니다. 추가를 눌러 등록하세요.</p>}</div>
  </section>;
}

export default function OrderRegistration() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["di", "sales-order"], staleTime: 0,
    queryFn: async () => (await apiClient.get<{data:Sales}>("/di/sales-order")).data.data });
  const data = query.data;
  const [selectedRow, setSelectedRow] = useState("");
  const [draft, setDraft] = useState<Header>();
  const [searchText, setSearchText] = useState("");
  const [range,setRange] = useState(() => defaultPeriod());
  const [focusSeq,focus] = useState(0);
  const baseline = useRef("");
  const [openOnly, setOpenOnly] = useState(false);
  const rows = data?.headers.filter(h => h.day >= range.start && h.day <= range.end && (!openOnly || summary(h).remaining > 0) &&
    [h.code,h.customer,h.day,h.due,h.owner,h.memo,...h.lines.map(l=>l.label)].join(" ")
      .toLowerCase().includes(searchText.trim().toLowerCase())) ?? [];
  const selected = rows.find(h => h.id === selectedRow) ?? rows[0];
  const order = draft ?? selected;
  const currentLine = order?.lines.find(l=>l.seq===focusSeq);
  const save = useMutation({
    mutationFn: (body:{order:Header; remove?:boolean}) => {
      const {order,remove} = body;
      return apiClient.post<{data:{id:string; code:string}}>("/di/sales-order/save", {
        ...order, action: remove ? "delete" : order.id ? "update" : "create",
        lines: remove ? [] : order.lines.map(({id,product,qty,due,memo}) => ({id,product,qty,due,memo})),
      });
    },
    onSuccess: async (res,body) => {
      setSelectedRow(body.remove ? "" : res.data.data.id);
      setSearchText(""); setOpenOnly(false);
      await client.invalidateQueries({queryKey:["di"]});
      setDraft(undefined); focus(0);
      toast.success(res.data.data.code + (body.remove ? " 삭제 완료" : " 저장 완료"));
    },
    onError: error => toast.error(message(error)),
  });
  const handleRowSelect = (h:Header) => { setSelectedRow(h.id!); focus(0); save.reset(); };
  const begin = (h:Header) => {
    save.reset();
    baseline.current = JSON.stringify(h);
    focus(0);
    setDraft(h);
  };
  const handleAdd = () => {
    const day = dayjs().format("YYYY-MM-DD");
    begin({code:"저장 시 자동 생성", customer:"", day, due:day, owner:data!.user, memo:"", lines:[emptyLine(day,1)]});
    focus(1);
  };
  const handleCancel = () => { setDraft(undefined); focus(0); save.reset(); };
  const dirty = !!draft && baseline.current !== JSON.stringify(draft);
  const {ref,cancel} = useCancelEntry(!!draft,dirty,save.isPending,handleCancel);
  const pending = save.isPending || query.isFetching;
  const busy = !!draft || pending;
  const append = () => {
    if (!order || pending) return;
    if (!draft) begin(order);
    const seq = Math.max(0,...order.lines.map(l=>l.seq))+1;
    setDraft({...order,lines:[...order.lines,emptyLine(order.due,seq)]});
    focus(seq);
    requestAnimationFrame(()=>ref.current?.querySelector("tbody tr:last-child")?.scrollIntoView({block:"nearest"}));
  };
  const removeLine = () => {
    if (!order || pending || !currentLine || currentLine.issued) return;
    if (!draft) begin(order);
    setDraft({...order,lines:order.lines.filter(l=>l.seq!==focusSeq)});
    focus(0);
  };
  const submit = () => {
    if (!draft || pending || !dirty) return;
    if (!draft.customer || !draft.owner || draft.lines.some(l=>!l.product)) {
      toast.error("고객사, 담당자와 각 행의 제품을 선택하세요.");
      return;
    }
    save.mutate({order:draft});
  };
  useRegisterRibbon([
    {key:"add", hidden:!data?.editable, disabled:busy, onClick:handleAdd},
    {key:"edit", hidden:!data?.editable, disabled:busy || !selected, onClick:()=>begin(selected)},
    {key:"delete", hidden:!data?.editable, disabled:busy || !selected || !!summary(selected).issued,
      onClick:()=>{if (selected && window.confirm(selected.code+" 수주와 상세를 모두 삭제하시겠습니까?"))
        save.mutate({order:selected,remove:true});}},
    {key:"rowAdd", hidden:!data?.editable, disabled:pending || !order || order.lines.length>=500, onClick:append},
    {key:"rowDelete", hidden:!data?.editable, disabled:pending || !currentLine || !!currentLine.issued ||
      !order || order.lines.length<=1, onClick:removeLine},
    {key:"save", hidden:!data?.editable, disabled:pending || !dirty, onClick:()=>ref.current?.requestSubmit()},
    {key:"print",onClick:()=>window.print()},
  ]);
  if (query.error) return <div className="di-error">{message(query.error)}</div>;
  if (!data) return <div className="di-loading">수주 목록 조회 중</div>;
  return (
    <div className="layout di-sales">
      <FilterGroup mainLabel="수주일자" searchPlaceholder="수주번호 · 고객사 · 품번" rememberInTab={false}
        searchTrailing={<label className="di-outstanding"><input type="checkbox" checked={openOnly}
          disabled={busy} onChange={e=>setOpenOnly(e.target.checked)}/> 미지시 잔량만</label>}
        onSearchChange={setSearchText}
        onSearchClick={()=>{
          const {start,end} = useFilter.getState().values;
          if (!start || !end || start > end) {toast.error("조회 기간을 확인하세요.");return;}
          setRange({start,end}); void query.refetch();
        }}/>
      <main className="container page-wrapper order-registration-page">
        <ResizableLayout
          className="order-registration-page__split"
          first={<MasterList rows={rows} onRowSelect={handleRowSelect} selected={order?.id} locked={busy}/>}
          second={<MasterDetails data={data} order={order} edit={!!draft} busy={save.isPending}
            update={setDraft} onCancel={cancel} onSave={submit} formRef={ref}
            focusSeq={focusSeq} focus={focus} error={save.error ? message(save.error) : ""}/>}
          initialRatio={0.3809}
          minFirstSize={360}
          minSecondSize={480}
        />
      </main>
    </div>
  );
}
