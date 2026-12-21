import "./styles.scss";
import { useMemo, useState } from "react";
import { TreeList } from "devextreme-react";
import { Column, Selection } from "devextreme-react/tree-list";
import { useBomListQuery } from "../../api/queries";
import { PanelHeader } from "@/shared";
import { useBomRegistrationStore } from "../../model/store";
import type { BomListItem } from "../../api/types";

/**
 * 조회단 `검색` — 품번 · 품명에 글자가 든 행과 그 상위 행들만 남긴다 (검수3 #66).
 * TreeList 의 searchPanel 로 거르면 검색어를 지울 때 펼침 상태가 바뀌어
 * (onExpandedRowKeysChange 로 모두 접힘이 기록돼) 루트 한 줄만 남았다
 */
function filterTreeRows(rows: BomListItem[], search: string): BomListItem[] {
  const term = search.trim().toLowerCase();
  if (!term) return rows;
  const byKey = new Map(rows.map((r) => [r.cmpoCd1, r]));
  const keep = new Set<string>();
  for (const row of rows) {
    const hay = `${row.cmpoCd ?? ""} ${row.itmDesc ?? ""}`.toLowerCase();
    if (!hay.includes(term)) continue;
    // 맞는 행에서 루트까지 올라가며 남긴다 — 이미 남긴 행을 만나면 멈춘다
    let current: BomListItem | undefined = row;
    while (current && !keep.has(current.cmpoCd1)) {
      keep.add(current.cmpoCd1);
      current = byKey.get(current.assyCd1);
    }
  }
  return rows.filter((r) => keep.has(r.cmpoCd1));
}

/** 왼쪽 — 다단계 BOM (TreeList) */
export const MultiLevelBomList = () => {
  const queriedAssyCd = useBomRegistrationStore((s) => s.queriedAssyCd);
  const setSelectedDtl = useBomRegistrationStore((s) => s.setSelectedDtl);
  const searchText = useBomRegistrationStore((s) => s.searchText);
  const { data } = useBomListQuery(queriedAssyCd || null);

  const rows = useMemo(() => data ?? [], [data]);
  const visibleRows = useMemo(
    () => filterTreeRows(rows, searchText),
    [rows, searchText],
  );

  /**
   * 펼친 행 — `autoExpandAll` 은 처음 받은 목록에만 적용된다. 그래서 오른쪽
   * 품목 목록에서 구성품을 추가·저장하면 새 하위 행이 생긴 상위 행이 접힌 채로
   * 다시 그려져, Level 0 화살표를 눌러야 보였다 (하산 2026-10-17 PPT 6쪽).
   * 그래서 하위 행이 있는 행은 모두 펼치고, 사용자가 접은 행만 기억해 접어 둔다.
   * 다른 상위품번을 조회하면 접은 기록은 버린다.
   */
  const [collapsed, setCollapsed] = useState({
    assyCd: queriedAssyCd,
    keys: [] as string[],
  });
  if (collapsed.assyCd !== queriedAssyCd) {
    setCollapsed({ assyCd: queriedAssyCd, keys: [] });
  }
  const parentKeys = useMemo(() => {
    const rowKeys = new Set(rows.map((r) => r.cmpoCd1));
    return [
      ...new Set(rows.map((r) => r.assyCd1).filter((k) => rowKeys.has(k))),
    ];
  }, [rows]);
  const expandedKeys = useMemo(
    () => parentKeys.filter((k) => !collapsed.keys.includes(k)),
    [parentKeys, collapsed.keys],
  );

  return (
    <div className="bom-item-list">
      <div className="bom-item__table-wrapper panel">
        {/* 리스트 헤더 — 디테일 리스트 위치지만 트리 구조라 검색은 넣지 않고
            인쇄만 둔다 (유진선 2026-08-07: 리스트 헤더 기본 구성) */}
        <PanelHeader title="다단계 BOM" count={visibleRows.length} />
        {/* 높이를 주지 않으면 트리가 행 수만큼 늘어나, 모두 펼친 뒤(#506) 패널(overflow
            hidden)에 다 들어가지 않는 행이 스크롤 없이 잘렸다 (10-20: 45건 중 약 20 행만
            보임). 패널의 남은 높이를 쓰고 그 안에서 스크롤한다 — 품목 목록 그리드와 같다 */}
        <TreeList<BomListItem>
          className="item-list__treelist"
          height="100%"
          dataSource={visibleRows}
          keyExpr="cmpoCd1"
          parentIdExpr="assyCd1"
          showBorders
          expandedRowKeys={expandedKeys}
          onExpandedRowKeysChange={(keys: string[]) =>
            setCollapsed({
              assyCd: queriedAssyCd,
              keys: parentKeys.filter((k) => !keys.includes(k)),
            })
          }
          columnAutoWidth={false}
          showRowLines
          onRowClick={(e) => {
            // 클릭한 행의 품번(cmpoCd) 으로 품목 목록 조회
            setSelectedDtl(e.data?.cmpoCd ?? "");
          }}
        >
          <Selection mode="single" />

          <Column
            dataField="lvl"
            caption="Level"
            width="20%"
            alignment="center"
          />
          <Column
            dataField="cmpoCd"
            caption="품번"
            alignment="center"
            width="30%"
            cellRender={({ value }) => (
              <div className="bom-item-list__cell-left">{value ?? ""}</div>
            )}
          />
          <Column
            dataField="itmDesc"
            caption="품명"
            alignment="center"
            width="50%"
            cellRender={({ value }) => (
              <div className="bom-item-list__cell-left">{value ?? ""}</div>
            )}
          />
        </TreeList>
      </div>
    </div>
  );
};
