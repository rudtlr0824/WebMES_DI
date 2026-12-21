import "./product-detail.scss";
import { Button } from "@/shared";
import { useUpdateProductStore } from "@/features/product-master/update/model";

export const ProductDetail = () => {
  const { selectedProduct } = useUpdateProductStore();
  return (
    <div className="product-details">
      <div className="product-details__header">
        <div className="product-details__header-info">
          <h4 className="product-details__header-title">
            {selectedProduct?.itemName || "상세 정보"}
          </h4>
          <div className="product-details__header-text-group">
            <p className="product-details__header-text">
              <span>작성자:</span>
              <span>관리자</span>
            </p>
            <p className="product-details__header-text">
              <span>등록일:</span>
              <span>2025-09-22 09:20</span>
            </p>
            <p className="product-details__header-text">
              <span>수정일:</span>
              <span>2025-09-22 09:23</span>
            </p>
          </div>
        </div>
        <div className="product-details__header-btns">
          <Button className="product-details__header-btn" variant="secondary">
            수정
          </Button>
          <Button className="product-details__header-btn" variant="secondary">
            삭제
          </Button>
          <Button className="product-details__header-btn" variant="secondary">
            인쇄
          </Button>
        </div>
      </div>
      <div className="product-details__content">
        <p>품목 상세 정보가 여기에 표시됩니다.</p>
      </div>
    </div>
  );
};

