import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/lib";
import type { Values } from "./model";
import { message } from "./model";

type Source = { label: string; fields: Values; warning?: string };
type Props = { copy: (source: Values) => void };

export function PackageLookup({ copy }: Props) {
  const [open, show] = useState(false);
  const [query, search] = useState("");
  const list = useQuery({
    queryKey: ["di-lookup", "machines"], enabled: open, retry: false,
    queryFn: async (): Promise<Source[]> => {
      const { data } = await apiClient.get<{data: Record<string,string>[]}>("/cd/eq-call");
      return (data.data ?? []).filter(r => r.deltFlg !== "Y").map((r): Source => ({
        label: r.prodEqNo + " · " + r.eqNm, fields:{code:r.prodEqNo, name:r.eqNm, line:r.eqLocNm ?? ""},
      }));
    },
  });
  const filtered = list.data?.filter((x) => x.label.toLowerCase().includes(query.trim().toLowerCase())) ?? [];
  return <div className="di-lookup">
    <button type="button" onClick={() => show(!open)}>{open ? "조회 닫기" : "기존 MES 자료에서 복사"}</button>
    {open && <>
      <input type="search" placeholder="기존 자료에서 검색" value={query} onChange={(e) => search(e.target.value)} />
      {list.error ? <span role="alert">{message(list.error)}</span> : <select aria-label="기존 데이터 선택"
        value="" onChange={(e) => {
          if (!e.target.value) return;
          copy(filtered[Number(e.target.value)].fields);
          show(false);
        }}>
        <option value="">{list.isFetching ? "조회 중" : filtered.length ? "복사할 행을 선택하세요" : "조회된 기존 자료가 없습니다"}</option>
        {filtered.map((o,i) => <option key={i} value={i} disabled={!!o.warning}>{o.label} {o.warning}</option>)}
      </select>}
    </>}
  </div>;
}
