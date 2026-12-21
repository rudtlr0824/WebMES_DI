import "./styles.scss";
import { Popup } from "devextreme-react";
import type { CatalogProduct, OrderRegistryPopupProps, SelectedItem } from "../../model/types";
import { X } from "lucide-react";
import { TargetProductTable } from "./TargetProductTable";
import { SelectedProductTable } from "./SelectedProductTable";
import { Button } from "@/shared";
import { useState } from "react";
import { useAuthStore } from "@/entities/auth";

export const OrderRegistryPopup: React.FC<OrderRegistryPopupProps> = ({
  visible,
  slRlseNo,
  onClose,
  onConfirm,
}) => {
  const user = useAuthStore((s) => s.user);
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);

  const handleRowSelect = (product: CatalogProduct) => {
    const alreadyAdded = selectedItems.some((item) => item.productNumber === product.productNumber);
    if (alreadyAdded) return;
    setSelectedItems((prev) => [...prev, { ...product, quantity: 1, note: "" }]);
  };

  const handleItemChange = (id: number, field: "quantity" | "note", value: number | string) => {
    setSelectedItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const handleConfirm = () => {
    onConfirm(selectedItems);
    setSelectedItems([]);
  };

  const handleClose = () => {
    setSelectedItems([]);
    onClose();
  };

  return (
    <Popup
      visible={visible}
      onHiding={handleClose}
      hideOnOutsideClick
      showCloseButton={false}
      titleComponent={() => (
        <div className="order-registry-popup__header">
          <p className="order-registry-header__title">
            수주 등록 물품 관리 - [요청 번호 명 : {slRlseNo ?? ""} / {user?.usrNm ?? user?.usrN1stNm ?? ""}]
          </p>
          <X
            className="order-registry-popup__close"
            size={20}
            onClick={handleClose}
          />
        </div>
      )}
      contentComponent={() => (
        <div className="order-registry-popup__content">
          <div className="order-registry-popup__inner">
            <TargetProductTable onRowSelect={handleRowSelect} />
            <SelectedProductTable items={selectedItems} onItemChange={handleItemChange} />
          </div>
          <div className="order-registy-popup__footer">
            <Button
              className="order-registry-footer__btn"
              variant="primary"
              onClick={handleConfirm}
            >
              확인
            </Button>
            <Button className="order-registry-footer__btn" onClick={handleClose}>
              취소
            </Button>
          </div>
        </div>
      )}
    />
  );
};
