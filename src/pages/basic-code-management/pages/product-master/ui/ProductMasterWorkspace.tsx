import { ResizableLayout } from "@/shared";
import { ProductListPanel } from "./ProductListPanel";
import { BomPanel } from "./BomPanel";
import { ProcessTypePanel } from "./ProcessTypePanel";
import { MappingPanel } from "./MappingPanel";
import { ProcessTransferControls } from "../../../../../features/process-transfer/ui/ProcessTransferControls";

type ProductMasterWorkspaceProps = {
  /** 조회 조건 구분 — "" = 전체(제품+반제품), "G" = 제품, "W" = 반제품 */
  productType: string;
};

/** 시안 [1109] 줄 높이 288.5 · 288.5 · 303 — 처음 나눌 때의 비율 */
const PRODUCT_LIST_RATIO = 288.5 / (288.5 + 288.5 + 303);
const BOM_RATIO = 288.5 / (288.5 + 303);
/** 끌어서 줄일 수 있는 한 줄의 최소 높이 — 표 헤더 아래로 행이 4 줄쯤 남는다 */
const MIN_ROW_HEIGHT = 150;

export const ProductMasterWorkspace = ({
  productType,
}: ProductMasterWorkspaceProps) => {
  return (
    <div className="product-master__workspace">
      {/* VER.3 [1109] — 제품목록 · BOM 은 한 줄씩 전체 폭, 아래 줄에 공정유형 | 이동 | 맵핑.
          줄 사이 스플리터로 표 높이를 바꾼다 (검수4 #36) */}
      <ResizableLayout
        axis="y"
        initialRatio={PRODUCT_LIST_RATIO}
        minFirstSize={MIN_ROW_HEIGHT}
        minSecondSize={MIN_ROW_HEIGHT * 2}
        first={
          <div className="product-master__row product-master__row--full">
            <ProductListPanel productType={productType} />
          </div>
        }
        second={
          <ResizableLayout
            axis="y"
            initialRatio={BOM_RATIO}
            minFirstSize={MIN_ROW_HEIGHT}
            minSecondSize={MIN_ROW_HEIGHT}
            first={
              <div className="product-master__row product-master__row--full">
                <BomPanel />
              </div>
            }
            second={
              <div className="product-master__row product-master__row--bottom">
                <ProcessTypePanel />
                <ProcessTransferControls />
                <MappingPanel />
              </div>
            }
          />
        }
      />
    </div>
  );
};
