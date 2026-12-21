import { useCallback, useEffect, useMemo, useState } from "react";
import { PanelHeader } from "@/shared";
import { ConfirmPopup } from "@/shared";
import { TreeView } from "devextreme-react";
import {
  Column,
  DataGrid,
  LoadPanel,
} from "devextreme-react/data-grid";
import type { ItemClickEvent } from "devextreme/ui/tree_view";
import { Folder2, SubTree } from "@/shared/assets/images";
import { useFilter } from "@/features/filter";
import { useEqListQuery } from "../../equipment-code/api/queries";
import { useMoldListQuery } from "../../mold-code-management/api/queries";
import {
  useEqMoldLinkDeleteMutation,
  useEqMoldLinkListQuery,
  useEqMoldLinkPostMutation,
} from "../api/queries";
import { isMoldLinkRow } from "../api/types";
import type { EquipmentRow, MoldRow } from "../model/types";
import {
  buildEqMoldTree,
  findEqMoldNode,
  type EqMoldTreeNode,
} from "../model/tree";
import {
  rowMatchesEquipmentSearch,
  rowMatchesMoldSearch,
} from "../model/search";
import TransferTriangle from "@/features/process-transfer/ui/transfer-triangle.svg?react";
import { useTabState } from "@/shared/hooks/useTabState";

export const EquipmentMoldLinkWorkspace = () => {
  const filterValues = useFilter((s) => s.values);
  const searchTerm = useMemo(
    () =>
      String(filterValues.search ?? "")
        .trim()
        .toLowerCase(),
    [filterValues.search],
  );

  const { data: eqList, isLoading: eqLoading } = useEqListQuery();
  const { data: moldList, isLoading: moldLoading } = useMoldListQuery();

  const equipmentRows = useMemo(
    () =>
      (eqList ?? []).map((r): EquipmentRow => ({
        id: r.id,
        eqType: r.eqTpNm,
        eqNo: r.prodEqNo,
        eqNm: r.eqNm,
      })),
    [eqList],
  );

  const moldSourceRows = useMemo(
    () =>
      (moldList ?? []).map((r): MoldRow => ({
        id: r.id,
        moldNo: r.moldNo,
        moldSeq: r.moldSeq,
        moldNm: r.moldNm,
        maker: String(r.makeCoNm ?? ""),
      })),
    [moldList],
  );

  const moldLookup = useMemo(() => {
    const m = new Map<string, MoldRow>();
    for (const row of moldSourceRows) {
      m.set(`${row.moldNo}::${row.moldSeq}`, row);
    }
    return m;
  }, [moldSourceRows]);

  // 고른 설비는 탭에 기억한다 — 다른 메뉴에 갔다 오면 선택이 풀렸다 (하산 2026-11-10).
  // 금형 · 연결 트리에서 고른 줄은 추가 · 삭제를 위한 것이라 남기지 않는다
  const [selectedEquipmentKeys, setSelectedEquipmentKeys] = useTabState<string[]>(
    "selectedEquipmentKeys",
    [],
  );
  const [selectedMoldKeys, setSelectedMoldKeys] = useState<string[]>([]);
  const [selectedTreeKeys, setSelectedTreeKeys] = useState<string[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<
    "idle" | "add-confirm" | "delete-confirm"
  >("idle");

  const filteredEquipment = useMemo(
    () => equipmentRows.filter((r) => rowMatchesEquipmentSearch(r, searchTerm)),
    [equipmentRows, searchTerm],
  );

  const filteredMolds = useMemo(
    () => moldSourceRows.filter((r) => rowMatchesMoldSearch(r, searchTerm)),
    [moldSourceRows, searchTerm],
  );


  useEffect(() => {
    if (filteredEquipment.length === 0) {
      setSelectedEquipmentKeys([]);
      return;
    }
    setSelectedEquipmentKeys((keys) => {
      const k = keys[0];
      if (!k || !filteredEquipment.some((r) => r.id === k)) {
        return [filteredEquipment[0].id];
      }
      return keys;
    });
  }, [filteredEquipment]);

  const selectedEquipment = useMemo(() => {
    const k = selectedEquipmentKeys[0];
    if (!k) return null;
    return equipmentRows.find((r) => r.id === k) ?? null;
  }, [selectedEquipmentKeys, equipmentRows]);

  const eqNoForLink = selectedEquipment?.eqNo?.trim() || undefined;
  const { data: linkRows = [], isPending: linkPending } =
    useEqMoldLinkListQuery(eqNoForLink);

  /**
   * 응답의 첫 줄은 금형이 아니라 설비 자체다 (`moldCd` 없음, `sortNo: 0`).
   * 그대로 쓰면 설비가 트리에서 루트로 한 번, 그 아래 첫 항목으로 또 한 번
   * 나온다 — 2026-09-10 부터 "설비가 두 번 나온다" 고 지적된 현상이고,
   * 김연식 2026-09-29 확인 결과 API 가 아니라 화면에서 걸러야 하는 행이다.
   * 여기서 한 번 걸러 두면 트리·건수·금형목록 제외가 모두 함께 맞는다.
   */
  const linkItems = useMemo(() => linkRows.filter(isMoldLinkRow), [linkRows]);

  /**
   * 이미 연계된 금형은 금형목록에서 뺀다 — 제품마스터관리의 공정유형과 같은
   * 방식이다 (하산 2026-09-10). 연계 목록은 설비를 고른 뒤에 오므로,
   * 설비를 고르기 전에는 전체가 그대로 보인다.
   */
  const linkedMoldKeys = useMemo(
    () => new Set(linkItems.map((it) => `${it.moldCd}::${it.moldSeq}`)),
    [linkItems],
  );

  const availableMolds = useMemo(
    () =>
      filteredMolds.filter(
        (r) => !linkedMoldKeys.has(`${r.moldNo}::${r.moldSeq}`),
      ),
    [filteredMolds, linkedMoldKeys],
  );

  const postMutation = useEqMoldLinkPostMutation();
  const deleteMutation = useEqMoldLinkDeleteMutation();

  const treeItems = useMemo(
    () => buildEqMoldTree(selectedEquipment, linkItems, moldLookup),
    [selectedEquipment, linkItems, moldLookup],
  );

  const addConfirmMoldNm = useMemo(() => {
    const moldId = selectedMoldKeys[0];
    if (!moldId) return "";
    return moldSourceRows.find((m) => m.id === moldId)?.moldNm ?? "";
  }, [selectedMoldKeys, moldSourceRows]);

  const deleteConfirmMoldNm = useMemo(() => {
    const treeKey = selectedTreeKeys[0];
    if (!treeKey) return "";
    const node = findEqMoldNode(treeItems, treeKey);
    if (!node || node.type !== "file") return "";
    return (
      moldLookup.get(`${node.moldCd}::${node.moldSeq}`)?.moldNm ?? node.text
    );
  }, [selectedTreeKeys, treeItems, moldLookup]);

  useEffect(() => {
    setSelectedTreeKeys([]);
  }, [selectedEquipment?.id]);

  const handleTreeItemClick = useCallback(
    (e: ItemClickEvent<EqMoldTreeNode, string>) => {
      const item = e.itemData;
      if (!item || item.type === "folder") {
        setSelectedTreeKeys([]);
        return;
      }
      setSelectedTreeKeys([String(item.id)]);
    },
    [],
  );

  const handleMoveRight = useCallback(() => {
    if (!selectedEquipment || !selectedMoldKeys[0]) return;
    setConfirmDialog("add-confirm");
  }, [selectedEquipment, selectedMoldKeys]);

  const handleConfirmAdd = useCallback(async () => {
    const eq = selectedEquipment;
    const moldId = selectedMoldKeys[0];
    if (!eq || !moldId) return;
    const mold = moldSourceRows.find((m) => m.id === moldId);
    if (!mold) return;
    setConfirmDialog("idle");
    await postMutation.mutateAsync({
      eqNo: eq.eqNo,
      moldCd: mold.moldNo,
      moldSeq: mold.moldSeq,
    });
  }, [selectedEquipment, selectedMoldKeys, moldSourceRows, postMutation]);

  const handleMoveLeft = useCallback(() => {
    if (!selectedEquipment || !selectedTreeKeys[0]) return;
    const node = findEqMoldNode(treeItems, selectedTreeKeys[0]);
    if (!node || node.type !== "file") return;
    setConfirmDialog("delete-confirm");
  }, [selectedEquipment, selectedTreeKeys, treeItems]);

  const handleConfirmDelete = useCallback(async () => {
    const eq = selectedEquipment;
    const treeKey = selectedTreeKeys[0];
    if (!eq || !treeKey) return;
    const node = findEqMoldNode(treeItems, treeKey);
    if (!node || node.type !== "file" || node.moldCd === undefined) return;
    setConfirmDialog("idle");
    await deleteMutation.mutateAsync({
      eqNo: eq.eqNo,
      moldCd: node.moldCd,
      moldSeq: node.moldSeq ?? 0,
    });
    setSelectedTreeKeys([]);
  }, [selectedEquipment, selectedTreeKeys, treeItems, deleteMutation]);

  const moveRightDisabled = useMemo(() => {
    if (postMutation.isPending) return true;
    if (!selectedEquipment || !selectedMoldKeys[0]) return true;
    const mid = selectedMoldKeys[0];
    const mold = availableMolds.find((m) => m.id === mid);
    if (!mold) return true;
    const already = linkItems.some(
      (it) => it.moldCd === mold.moldNo && it.moldSeq === mold.moldSeq,
    );
    return already;
  }, [
    postMutation.isPending,
    selectedEquipment,
    selectedMoldKeys,
    availableMolds,
    linkItems,
  ]);

  const moveLeftDisabled = useMemo(() => {
    if (deleteMutation.isPending) return true;
    const treeKey = selectedTreeKeys[0];
    if (!treeKey) return true;
    const node = findEqMoldNode(treeItems, treeKey);
    return !node || node.type !== "file";
  }, [deleteMutation.isPending, selectedTreeKeys, treeItems]);

  const moldCount = availableMolds.length;
  const linkCount = linkItems.length;

  const linkBusy = Boolean(eqNoForLink) && linkPending;

  return (
    <div className="equipment-mold-link__workspace">
      <div className="equipment-mold-link__row equipment-mold-link__row--top">
        <div className="product-master__panel">
          {/* 리스트 헤더 — 제목 | 전체 N건 + 인쇄 (유진선 2026-08-07) */}
          <PanelHeader title="설비목록" count={filteredEquipment.length} />
          <div className="product-master__panel-scroll">
            {eqLoading && (
              <div className="equipment-mold-link__loading-overlay">
                불러오는 중…
              </div>
            )}
            <DataGrid
              className="product-master__table"
              dataSource={filteredEquipment}
              keyExpr="id"
              showBorders
              showRowLines
              showColumnLines
              allowColumnResizing
              height="100%"
              paging={{ enabled: false }}
              // 로딩 오버레이가 반투명이라 그 아래 "데이터가 없습니다." 가
              // 비쳐 두 문구가 겹쳐 보였다 — 불러오는 동안은 비워 둔다
              noDataText={eqLoading ? "" : "데이터가 없습니다."}
              selectedRowKeys={selectedEquipmentKeys}
              selection={{ mode: "single" }}
              onSelectionChanged={(e) => {
                setSelectedEquipmentKeys((e.selectedRowKeys ?? []) as string[]);
              }}
            >
              <LoadPanel enabled={false} />
              {/* 구버전 시안 [1111] 4555:43076 — 세 칸 같은 폭, 설비유형·설비명 왼쪽 */}
              <Column
                dataField="eqType"
                caption="설비유형"
                alignment="left"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column dataField="eqNo" caption="설비번호" alignment="center" />
              <Column
                dataField="eqNm"
                caption="설비명"
                alignment="left"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
            </DataGrid>
          </div>
        </div>
      </div>

      <div className="equipment-mold-link__row equipment-mold-link__row--bottom">
        <div className="product-master__panel">
          {/* 리스트 헤더 — 제목 | 전체 N건 + 인쇄 (유진선 2026-08-07) */}
          <PanelHeader title="금형목록" count={moldCount} />
          <div className="product-master__panel-scroll">
            {moldLoading && (
              <div className="equipment-mold-link__loading-overlay">
                불러오는 중…
              </div>
            )}
            <DataGrid
              className="product-master__table"
              dataSource={availableMolds}
              keyExpr="id"
              showBorders
              showRowLines
              showColumnLines
              allowColumnResizing
              height="100%"
              paging={{ enabled: false }}
              noDataText={moldLoading ? "" : "데이터가 없습니다."}
              selectedRowKeys={selectedMoldKeys}
              selection={{ mode: "single" }}
              onSelectionChanged={(e) => {
                setSelectedMoldKeys((e.selectedRowKeys ?? []) as string[]);
              }}
            >
              <LoadPanel enabled={false} />
              {/* 구버전 시안 — 네 칸 같은 폭 */}
              <Column
                dataField="moldNo"
                caption="금형번호"
                alignment="center"
              />
              <Column
                dataField="moldSeq"
                caption="차수"
                alignment="center"
                dataType="number"
              />
              <Column
                dataField="moldNm"
                caption="금형명"
                alignment="left"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                dataField="maker"
                caption="제작업체"
                alignment="center"
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
            </DataGrid>
          </div>
        </div>

        {/* VER.3 — 시안 [1109] 제품마스터관리 (4867:30247) 와 같은 이동 열:
            36 폭에 36×36 버튼, 간격 4, ◀ 빼기 · ▶ 넣기 순서. [1111] 전용
            VER.3 시안은 없고 v.2.2 (4555:43076) 도 ◀ 삭제 · ▶ 추가 순서다 */}
        <div className="process-transfer">
          <button
            type="button"
            className="process-transfer__btn"
            onClick={handleMoveLeft}
            disabled={moveLeftDisabled}
            aria-label="연계 해제"
          >
            <TransferTriangle
              className="process-transfer__triangle process-transfer__triangle--left"
              preserveAspectRatio="none"
            />
          </button>
          <button
            type="button"
            className="process-transfer__btn"
            onClick={handleMoveRight}
            disabled={moveRightDisabled}
            aria-label="연계 추가"
          >
            <TransferTriangle
              className="process-transfer__triangle process-transfer__triangle--right"
              preserveAspectRatio="none"
            />
          </button>
        </div>

        {/* 표가 아닌 트리 목록이라 VER.4 리스트 헤더임을 직접 표시한다 (index.scss) */}
        <div className="product-master__panel panel--list">
          {/* 리스트 헤더 — 제목 | 전체 N건 + 인쇄 (유진선 2026-08-07) */}
          <PanelHeader title="설비금형연계목록" count={linkCount} />
          <div className="product-master__panel-scroll equipment-mold-link__tree-wrap">
            {!selectedEquipment ? (
              <p className="equipment-mold-link__tree-empty">
                설비를 선택하세요.
              </p>
            ) : linkBusy ? (
              <p className="equipment-mold-link__tree-empty">불러오는 중…</p>
            ) : (
              <div className="equipment-mold-link__treeview-wrapper">
                <TreeView
                  className="equipment-mold-link__treeview"
                  items={treeItems}
                  dataStructure="tree"
                  displayExpr="text"
                  keyExpr="id"
                  expandedExpr="expanded"
                  selectedItemKeys={selectedTreeKeys}
                  selectByClick
                  selectionMode="single"
                  // 표와 같은 시안 스크롤바(굵기 20 · 양 끝 화살표) — 사용자관리 트리와 같다
                  useNativeScrolling
                  onItemClick={handleTreeItemClick}
                  itemRender={(item: EqMoldTreeNode) => (
                    <div className="tree-item">
                      <span className="tree-item__left">
                        {item.type === "folder" ? <Folder2 /> : <SubTree />}
                        <span>{item.text}</span>
                      </span>
                    </div>
                  )}
                />
              </div>
            )}
          </div>
        </div>
      </div>
      {confirmDialog === "add-confirm" && (
        <ConfirmPopup
          isOpen
          text={`[${addConfirmMoldNm}] 추가하시겠습니까?`}
          btnCount="double"
          cancelText="취소"
          okText="확인"
          onCancel={() => setConfirmDialog("idle")}
          onConfirm={() => void handleConfirmAdd()}
        />
      )}
      {confirmDialog === "delete-confirm" && (
        <ConfirmPopup
          isOpen
          text={`[${deleteConfirmMoldNm}] 삭제하시겠습니까?`}
          btnCount="double"
          cancelText="취소"
          okText="확인"
          onCancel={() => setConfirmDialog("idle")}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </div>
  );
};
