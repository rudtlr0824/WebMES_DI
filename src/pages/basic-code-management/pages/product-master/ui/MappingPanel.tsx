import {
  Column,
  DataGrid,
  LoadPanel,
  RowDragging,
} from "devextreme-react/data-grid";
import { PanelHeader } from "@/shared";

import type { DataGridRef } from "devextreme-react/data-grid";

import { useEffect, useRef } from "react";

import { useItemRoutList } from "@/entities/item";
import { useMappingRowStore } from "@/features/process-transfer/model/store";
import { useProductMasterStore } from "../model/store";

export const MappingPanel = () => {
  const gridRef = useRef<DataGridRef>(null);
  const { selectedProduct } = useProductMasterStore();

  const { data, isLoading, isError } = useItemRoutList(
    selectedProduct?.itmCd as string,
    {
      enabled: !!selectedProduct?.itmCd,
    },
  );

  const {
    mappings,
    setMappings,
    selectedMapping,
    setSelectedMapping,
    setSelectedProcessType,
    reorderMapping,
  } = useMappingRowStore();

  useEffect(() => {
    if (data?.items) {
      setMappings(data.items);
    }
  }, [data?.items, setMappings]);

  return (
    <div className="product-master__panel">
      {/* 리스트 헤더 — 제목 | 전체 N건 + 인쇄 (유진선 2026-08-07) */}
      {/* 시안 머리글: 검색 + 인쇄. 시안 제목은 `BOM` 이지만 가운데 BOM 표와 이름이 겹쳐
          지금 이름을 둔다 (2026-10-14 결정) */}
      <PanelHeader
        title="제품&유형 맵핑"
        count={mappings.length}
        onSearch={() => {}}
      />

      {isError && (
        <p className="product-master__panel-error" role="alert">
          맵핑 목록을 불러오지 못했습니다.
        </p>
      )}

      <div className="product-master__panel-scroll">
        <DataGrid
          ref={gridRef}
          className="product-master__table"
          dataSource={mappings}
          keyExpr="rout_cd"
          showColumnLines
          allowColumnResizing
          height="100%"
          paging={{ enabled: false }}
          selection={{ mode: "single" }}
          selectedRowKeys={selectedMapping ? [selectedMapping.rout_cd] : []}
          onRowClick={(e) => {
            setSelectedMapping(e.data);
            setSelectedProcessType(null);
          }}
        >
          <LoadPanel enabled={isLoading} />

          {/* VER.3 D-1: 행 드래그로 공정 순서 변경 — [1109] 시안대로 왼쪽 20px
              손잡이(••/••/••) 열을 잡아 옮긴다 */}
          <RowDragging
            allowReordering
            showDragIcons
            onReorder={(e) => {
              // 필터가 걸리면 화면 인덱스 ≠ 데이터 인덱스 — 키로 되짚어 계산한다
              const visibleRows =
                gridRef.current?.instance().getVisibleRows() ?? [];
              const fromIndex = mappings.findIndex(
                (item) => item.rout_cd === e.itemData?.rout_cd,
              );
              const toIndex = mappings.findIndex(
                (item) =>
                  item.rout_cd === visibleRows[e.toIndex]?.data?.rout_cd,
              );
              if (fromIndex === -1 || toIndex === -1) return;
              reorderMapping(fromIndex, toIndex);
            }}
          />

          <Column
            type="drag"
            width={20}
            cellRender={() => (
              <span className="product-master__drag-dots" aria-hidden>
                ••
                <br />
                ••
                <br />
                ••
              </span>
            )}
          />

          {/* [1109]: 순번 80, 나머지 네 열은 같은 폭 */}
          <Column
            dataField="rn"
            caption="순번"
            alignment="center"
            width={80}
            dataType="number"
          />

          <Column
            dataField="rout_cd"
            caption="공정코드"
            alignment="center"
          />

          <Column
            dataField="rout_nm"
            caption="공정명"
            // 시안 맵핑 표(4867:30284)는 공정명도 가운데
            alignment="center"
          />

          <Column
            dataField="prod_clss_nm"
            caption="생산구분"
            alignment="center"
          />

          <Column
            dataField="loc_cd"
            caption="작업장"
            alignment="center"
          />
        </DataGrid>
      </div>
    </div>
  );
};
