import {
  Column,
  DataGrid,
  LoadPanel,
} from "devextreme-react/data-grid";
import { PanelHeader } from "@/shared";
import { useEffect } from "react";

import { useRoutList } from "@/entities/rout";
import { useMappingRowStore } from "@/features/process-transfer/model/store";
import { useProductMasterStore } from "../model/store";

export const ProcessTypePanel = () => {
  const { data: routs, isLoading, isError } = useRoutList();
  const { selectedProduct } = useProductMasterStore();

  const {
    processTypes,
    setProcessTypes,
    selectedProcessType,
    setSelectedProcessType,
    setSelectedMapping,
  } = useMappingRowStore();

  // 품번 전환 또는 목록 변경 시 공정유형 풀을 다시 채움
  useEffect(() => {
    if (routs) {
      setProcessTypes(routs);
    }
  }, [routs, selectedProduct?.itmCd, setProcessTypes]);

  return (
    <div className="product-master__panel">
      {/* 리스트 헤더 — 제목 | 전체 N건 + 인쇄 (유진선 2026-08-07) */}
      {/* 시안 머리글: 검색 + 인쇄 (4867:30218) */}
      <PanelHeader
        title="공정유형"
        count={processTypes.length}
        onSearch={() => {}}
      />

      {isError && (
        <p className="product-master__panel-error" role="alert">
          공정 목록을 불러오지 못했습니다.
        </p>
      )}

      <div className="product-master__panel-scroll">
        <DataGrid
          className="product-master__table"
          dataSource={processTypes}
          keyExpr="routCd"
          showColumnLines
          allowColumnResizing
          height="100%"
          paging={{ enabled: false }}
          selectedRowKeys={
            selectedProcessType ? [selectedProcessType.routCd] : []
          }
          selection={{ mode: "single" }}
          onRowClick={(e) => {
            setSelectedProcessType(e.data);
            setSelectedMapping(null);
          }}
        >
          <LoadPanel enabled={isLoading} />

          {/* [1109] 왼쪽 20px 손잡이 열 — 이 목록은 순서를 옮기지 않아 비어 있다 */}
          <Column
            name="row-handle"
            caption=""
            width={20}
            cssClass="product-master__row-handle"
            allowResizing={false}
            allowSorting={false}
            allowReordering={false}
            cellRender={() => null}
          />

          {/* [1109]: 공정코드 200, 나머지는 남은 폭을 나눈다 */}
          <Column
            dataField="routCd"
            caption="공정코드"
            alignment="center"
            width={200}
          />

          <Column
            dataField="routNm"
            caption="공정명"
            alignment="left"
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />

          {/* 시안 공정유형 표는 공정코드 200 · 공정명 두 칸 — 작업장은 오른쪽 맵핑 표에 있다 (2026-10-14) */}
        </DataGrid>
      </div>
    </div>
  );
};
