import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { PanelHeader } from "@/shared";
import { apiClient } from "@/shared/lib/base";
import { Editor } from "./Editor";
import { Bulk } from "./Bulk";
import { display, message, type Mutation, type Row, type View } from "./model";

type Lock = {editing:string; start:(sheet:string)=>void};
export function ProductDetails({product,...lock}:{product:Row} & Lock) {
  return <section className="di-product-details">
    <strong>{product.cells["코드"]}　{product.cells["명칭"]}　·　{product.cells["고객사 코드"]}</strong>
    <div><Detail sheet="tools" product={product.id} {...lock}/><Detail sheet="capacity" product={product.id} {...lock}/></div>
  </section>;
}

function Detail({sheet,product,editing:active,start}:{sheet:string;product:string} & Lock) {
  const client = useQueryClient();
  const [editing,edit] = useState<Row|null>();
  const query = useQuery({queryKey:["di","product",sheet,"detail"],
    queryFn:async()=> (await apiClient.get<{data:View}>("/di/product",{params:{sheet}})).data.data});
  const change = useMutation({
    mutationFn:(payload:Mutation)=>apiClient.post("/di/product/"+sheet,payload),
    onSuccess:async()=>{
      edit(undefined); start("");
      await client.invalidateQueries({queryKey:["di"]});
      toast.success("처리했습니다.");
    },
    onError:error=>{if(editing===undefined)toast.error(message(error));},
  });
  const data=query.data;
  if(query.error) return <div className="di-error">{message(query.error)}</div>;
  if(!data) return <p>조회 중</p>;
  const rows = data.rows.filter(r=>r.productId===product);
  const columns = data.columns.filter(c=>c!=="제품");
  const open = (r:Row|null)=>{change.reset();start(sheet);edit(r);};
  return <section className="di-product-pane">
    <PanelHeader title={data.title} count={rows.length} printable={false}>
      {data.editable && !active && <div className="di-entry-actions">
        {data.bulk && <Bulk data={data} sheet={sheet} page="product"/>}
        <button type="button" className="di-primary" onClick={()=>open(null)}>{sheet==="tools"?"툴":"생산능력"} 추가</button>
      </div>}
    </PanelHeader>
    {editing!==undefined && <Editor data={data} sheet={sheet} row={editing} product={product}
      close={()=>{edit(undefined);start("");}} save={change.mutate} busy={change.isPending} error={change.error?message(change.error):""}/>}
    <div className="di-sales-scroll">
      <table><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}{data.editable && <th>관리</th>}</tr></thead>
        <tbody>{rows.map(r=><tr key={r.id}>{columns.map(c=><td key={c}>{display(r.cells[c])}</td>)}
          {data.editable && <td>
            <button type="button" disabled={!!active || change.isPending} onClick={()=>open(r)}>수정</button>
            <button type="button" disabled={!!active || change.isPending}
              onClick={()=>{if(window.confirm("선택한 자료를 삭제하시겠습니까?"))
                change.mutate({action:"delete",id:r.id,version:r.version});}}>삭제</button>
          </td>}</tr>)}</tbody></table>
    </div>
  </section>;
}
