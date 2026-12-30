import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";
import { message, type View } from "./model";

export function Bulk({page, sheet, data}: {page: string; sheet: string; data: View}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File>();
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: async () => {
      if (!file || file.size > 1000000) throw new Error("1MB 이하의 CSV 파일을 선택하세요.");
      const res = await apiClient.post("/di/" + page + "/" + sheet + "/batch", {content: await file.text()});
      return res.data.data.count as number;
    },
    onSuccess: () => client.invalidateQueries({queryKey:["di"]}),
  });
  const mayClose = () => !change.isPending && (!file || change.isSuccess ||
    window.confirm("선택한 파일이 아직 등록되지 않았습니다. 닫으시겠습니까?"));
  const header = data.fields.map((f) => '"' + f.label.replaceAll('"','""') + '"').join(",");
  return <>
    <button className="di-bulk" type="button" onClick={() => {
      change.reset(); setFile(undefined); modal.current?.showModal();
    }}>일괄 등록</button>
    <dialog className="di-dialog" ref={modal} onCancel={(e) => { if(!mayClose()) e.preventDefault(); }}>
      <header>{data.title} 일괄 등록</header>
      <div className="di-dialog__scroll">
        <p>열 이름을 유지한 UTF-8 CSV를 사용하세요. 최대 500행까지 등록하며 한 행이라도 잘못되면 모두 취소합니다.</p>
        <p>일자는 YYYY-MM-DD, 시각은 HH:mm으로 입력합니다. 설비와 제품은 코드, LOT는 LOT 번호,
          툴은 ‘툴 번호 · 레이어’로 입력합니다.</p>
        {data.fields.filter((f) => f.choices.length > 0).map((f) =>
          <p key={f.key}><strong>{f.label}　</strong>{f.choices.join(" / ")}</p>)}
        <a href={"data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + header + "\r\n")}
          download={data.title + ".csv"}>입력 양식 다운로드</a>
        <input type="file" accept=".csv,text/csv" aria-label="CSV 파일" onChange={(e) => {
          setFile(e.target.files?.[0]); change.reset();
        }} disabled={change.isPending} />
        {change.error && <div className="di-error" role="alert">{message(change.error)}</div>}
        {change.isSuccess && <p role="status">{change.data}건을 등록했습니다.</p>}
      </div>
      <footer><button disabled={change.isPending} onClick={() => {if(mayClose()) modal.current?.close();}}>닫기</button>
        <button className="di-primary" disabled={!file || change.isPending || change.isSuccess}
          onClick={() => change.mutate()}>등록</button></footer>
    </dialog>
  </>;
}
