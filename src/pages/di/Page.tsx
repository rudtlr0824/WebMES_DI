// performance-status/Page.tsx 기반. 대일전자 폼과 조회 상태는 패키지 화면과 분리한다.
import { useState, type ReactNode } from "react";
import "@/features/filter/ui/filter.scss";
import searchIcon from "@/features/filter/ui/search-icon.svg";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RibbonActions, useRegisterRibbon, useRibbonCollapse } from "@/features/ribbon";
import { apiClient } from "@/shared/lib/base";
import { ResizableLayout } from "@/shared";
import { defaultPeriod } from "@/shared/utils/defaultPeriod";
import { Issue } from "./Issue";
import { ProductDetails } from "./ProductDetails";
import { Editor } from "./Editor";
import { Bulk } from "./Bulk";
import { ControlChart } from "./ControlChart";
import { Overview, Table } from "./Table";
import type { Action, Mutation, Row, View } from "./model";
import { message } from "./model";
import "./styles.scss";

type Props = { page: string; sheet?: string; original?: ReactNode };
type Filter = { start: string; end: string; search: string };
const defaultFilter = ():Filter => ({...defaultPeriod(), search:""});

export default function Page({ page, sheet = "", original }: Props) {
  const [legacy, showLegacy] = useState(false);
  const [full, setFull] = useState(false);
  return <section className={"di-root" + (full ? " di-fullscreen" : "")}>
    {legacy ? <>
      <button type="button" className="di-return" onClick={() => showLegacy(false)}>대일전자 화면</button>
      <div className="di-package">{original}</div>
    </> : <Sheet page={page} sheet={sheet} full={full} toggleFull={() => setFull(!full)}
      openOriginal={original ? () => showLegacy(true) : undefined} />}
  </section>;
}

function Sheet({page, sheet, full, toggleFull, openOriginal}: {
  page: string; sheet: string; full: boolean; toggleFull: () => void; openOriginal?: () => void;
}) {
  const client = useQueryClient();
  const [filter, setFilter] = useState<Filter>(defaultFilter);
  const [draft, setDraft] = useState<Filter>(defaultFilter);
  const [selected, setSelected] = useState<Row>();
  const [detailEditing, setDetailEditing] = useState("");
  const startDetail = (sheet:string) => { setDetailEditing(sheet); };
  const [revision, setRevision] = useState(0);
  const [editing, edit] = useState<Row | null | undefined>();
  const collapsed = useRibbonCollapse((s) => s.collapsed);
  const query = useQuery({
    queryKey: ["di", page, sheet, filter], retry: false, staleTime: 0, refetchOnWindowFocus: true,
    refetchInterval: page === "monitor" && (!sheet || sheet === "monitor") ? 30000 : false,
    queryFn: async ({ signal }) => {
      const params = Object.fromEntries(Object.entries({ ...filter, sheet }).filter(([,v]) => v));
      const response = await apiClient.get<{ data: View }>("/di/" + page, { params, signal });
      const value = response.data.data;
      if (!Array.isArray(value?.tabs)) throw new Error("대일전자 업무 API가 연결되지 않았습니다.");
      if (page === "dispatch_list") return {...value, note:"자재 출고와 부속 교체 내역입니다. 제품 판매출고는 아래 출하 내역에서 확인하세요."};
      if (page === "ledger") return {...value, note:"사급 원판은 원판사급으로 검색하세요. 입고와 출고는 품목입고·품목출고 메뉴에서 등록합니다."};
      if (sheet === "items") return {...value, note:"품목마스터의 품번을 선택하고 자재 구분, 단위, 단가와 안전 재고를 설정하세요. 사급 원판은 고객사별로 수불을 관리합니다."};
      return value;
    },
  });
  const data = query.data;
  const key = sheet || data?.tabs[0]?.key || "";
  const change = useMutation({
    mutationFn: (body: Mutation) => apiClient.post("/di/" + page + "/" + key, body),
    onSuccess: async (res, body) => {
      if (body.action === "create") {
        const initial = defaultFilter();
        setFilter(initial);
        setDraft(initial);
      }
      edit(undefined);
      setSelected(undefined);
      setRevision(n => n + 1);
      toast.success(res.data?.data?.lot ? "작업지시 저장 완료 · "+res.data.data.lot : "처리했습니다.");
      await client.invalidateQueries({queryKey: ["di"]});
    },
    onError: (error) => { if (editing === undefined) toast.error(message(error)); },
  });
  const currentProduct = page === "product" ? data?.rows.find(r=>r.id===selected?.id) ?? data?.rows[0] : undefined;
  const target = currentProduct ?? selected;
  const locked = (row?:Row|null) => key === "orders" && page === "order" && !!row &&
    !data?.headers?.some(h=>h.code===row.values?.order_no);
  const open = (row: Row | null) => {
    if (locked(row)) {toast.info("이전 방식으로 발행된 LOT는 조회 전용입니다.");return;}
    if (editing !== undefined || detailEditing || change.isPending) return;
    change.reset();
    edit(row);
    void query.refetch();
  };
  const act = (action: Action, label: string) => {
    if (!target || !window.confirm("선택한 자료를 " + label + "하시겠습니까?")) return;
    change.mutate({action, id: target.id, version: target.version});
  };
  const busy = !!detailEditing || change.isPending || query.isFetching || editing !== undefined;
  useRegisterRibbon([
    {key: "add", hidden: !data?.editable, disabled: busy, onClick: () => open(null)},
    {key: "edit", hidden: !data?.editable, disabled: !target || locked(target) || busy, onClick: () => open(target!)},
    {key: "delete", hidden: !data?.editable, disabled: !target || locked(target) || busy, onClick: () => act("delete", "삭제")},
    {key: "custom", id: "approve", label: "승인", hidden: key !== "requests",
      disabled: !selected?.canDecide || busy, onClick: () => act("approve", "승인")},
    {key: "custom", id: "reject", label: "반려", hidden: key !== "requests",
      disabled: !selected?.canDecide || busy, onClick: () => act("reject", "반려")},
    {key: "print", onClick: () => window.print()},
  ]);
  function apply(next: Filter) {
    if (busy) return;
    setSelected(undefined);
    if (next.start && next.end && next.end < next.start) { toast.error("조회 기간을 확인하세요."); return; }
    if (JSON.stringify(next) === JSON.stringify(filter)) void query.refetch();
    else setFilter(next);
  }
  if (query.error) return <div className="di-error" role="alert">{message(query.error)}
    <button type="button" onClick={() => void query.refetch()}>다시 조회</button>
    {openOriginal && <button type="button" onClick={openOriginal}>기존 화면</button>}</div>;
  if (!data) return <div className="di-loading" role="status">자료를 조회하고 있습니다.</div>;
  const editorProps = {close:()=>edit(undefined), save:change.mutate,
    busy:change.isPending, error:change.error ? message(change.error) : ""};
  const table = <Table key={revision} data={data} locked={!!detailEditing} selectedId={currentProduct?.id} select={r=>{if (!detailEditing) setSelected(r);}} edit={open}>
        {editing !== undefined && (key === "orders" ?
          <Issue data={data} row={editing} {...editorProps}/> :
          <Editor data={data} sheet={key} row={editing} product="" {...editorProps}/>)}
      </Table>;
  return <>
    {(!collapsed || full) && <div className="filter di-toolbar">
      <form className="filter__search-area" onSubmit={(e) => {e.preventDefault(); apply(draft);}}>
        <div className="filter__fields">
          {data.dateLabel && <>
            <span className="filter__label">{data.dateLabel}</span>
            <div className="filter__row-fields">
              <input type="date" aria-label="시작일" value={draft.start} onChange={e=>setDraft({...draft,start:e.target.value})}/>
              <span className="filter__label filter__label--tilde">~</span>
              <input type="date" aria-label="종료일" value={draft.end} onChange={e=>setDraft({...draft,end:e.target.value})}/>
            </div>
          </>}
          <span className="filter__label">검색</span>
          <div className="filter__row-fields">
            <input type="search" aria-label="자료 검색" placeholder={page==="order" ? "수주번호 · LOT 검색" :
              page==="product" ? "품번 · 제품명 · 고객사" : "검색어 입력"} maxLength={150}
              value={draft.search} onChange={e=>setDraft({...draft,search:e.target.value})}/>
          </div>
        </div>
        <button type="submit" className="filter__search-btn" disabled={busy}>
          <img className="filter__search-btn-icon" src={searchIcon} alt="" draggable={false}/>
          <span className="filter__search-btn-label">조회</span>
        </button>
        <button type="button" className="ribbon-actions__btn ribbon-actions__btn--text" disabled={busy}
          onClick={()=>{const initial=defaultFilter();setDraft(initial);apply(initial);}}>
          <span className="ribbon-actions__label">초기화</span>
        </button>
      </form>
      <div className="di-actions">
        {openOriginal && <button type="button" className="di-bulk" disabled={busy} onClick={openOriginal}>기존 화면</button>}
        {page === "monitor" && !sheet && <button type="button" className="di-bulk" onClick={toggleFull}>
          {full ? "전체 화면 종료" : "모니터 전체 화면"}
        </button>}
        {data.bulk && !detailEditing && editing === undefined && <Bulk data={data} sheet={key} page={page} />}
        <RibbonActions />
      </div>
    </div>}
    <main className="container di-body">
      {data.note && <aside>{data.note}</aside>}
      {filter.search && key !== "sales" && data.metrics.length > 0 && <aside>요약 수치는 조회 기간 전체 기준이며 검색어는 목록과 차트에 적용됩니다.</aside>}
      <Overview data={data} />
      {!!data.series?.length && <ControlChart series={data.series} />}
      {page === "product" ? <ResizableLayout className="di-product-split" axis="y" initialRatio={0.49}
        minFirstSize={175} minSecondSize={160} first={table}
        second={currentProduct && editing === undefined ?
          <ProductDetails key={currentProduct.id} product={currentProduct} editing={detailEditing} start={startDetail}/> :
          <div className="di-product-empty">제품을 선택하면 툴 정보와 설비 생산능력이 표시됩니다.</div>}/> : table}
      {(page === "daily" || page === "dispatch_list") && <RelatedReport
        page={page} filter={filter} updatedAt={query.dataUpdatedAt} />}
    </main>
  </>;
}

// 동일한 기간을 이용하는 보조 조회는 요청할 때만 가져온다. 편집과 리본은 본문에서만 처리한다.
function RelatedReport({page,filter,updatedAt}:{page:string;filter:Filter;updatedAt:number}) {
  const [open,setOpen] = useState(false);
  const monthly = page === "daily";
  const sheet = monthly ? "settlement" : "shipped";
  const params = Object.fromEntries(Object.entries({...filter, sheet, search:monthly ? "" : filter.search}).filter(([,v])=>v));
  const query = useQuery({
    queryKey:["di",page,sheet,params,updatedAt], enabled:open, retry:false, gcTime:0,
    queryFn: async ({signal}) => (await apiClient.get<{data:View}>("/di/"+page,{params,signal})).data.data,
  });
  return <details className="di-linked-report" open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>{monthly ? "월별 사급 정산 · 조회 기간 전체 고객사" : "출하 내역 · 제품 판매출고"}</summary>
    {open && (query.isError ? <p role="alert">{message(query.error)}</p> : query.data ?
      <Table data={query.data} select={()=>{}} edit={()=>{}}/> : <p role="status">조회 중...</p>)}
  </details>;
}
