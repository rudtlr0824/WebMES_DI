import "./accordion.scss";
import { CustomerInfoForm } from "../form/CustomerInfoForm";
import { OrderInfoForm } from "../form/OrderInfoForm";

/**
 * 수주 정보 / 매출처 정보 — VER.3 표 폼 (D3, 2026-10-12).
 *
 * 백엔드 10/9 피드백: "수주 상세에서 위아래 간격과 빈칸이 많아 보이는 정보가
 * 한정적이다". 예전에는 [1301] v2 시안대로 라벨이 입력칸 위에 있는 카드
 * 두 개였다 — 한 줄 69px, 두 카드 합쳐 500px 가 넘어 매출처 정보가 스크롤
 * 아래로 밀렸다. 이제 VER.3 폼([1003] 유저 추가 6227:69187)처럼 왼쪽 라벨
 * 칸 120 + 값 칸, 한 줄 36px 의 표로 그린다 (공용 `.board-detail`).
 * 필드 순서와 두 쌍씩 놓는 배치는 [1301] 그대로다.
 */
export const CustomAccordion = ({
  showRequiredErrors = false,
}: {
  showRequiredErrors?: boolean;
}) => {
  return (
    <div className="board-detail order-detail-form">
      <div className="order-detail-form__group">수주 정보</div>
      <OrderInfoForm showRequiredErrors={showRequiredErrors} />
      <div className="order-detail-form__group">매출처 정보</div>
      <CustomerInfoForm showRequiredErrors={showRequiredErrors} />
    </div>
  );
};
