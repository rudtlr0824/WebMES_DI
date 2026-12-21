import {
  MenuAgentIcon,
  MenuBasicCodeIcon,
  MenuDataIcon,
  MenuFavoritesIcon,
  MenuFinanceIcon,
  MenuHomeIcon,
  MenuMaterialIcon,
  MenuMonitoringIcon,
  MenuProductionIcon,
  MenuPurchaseIcon,
  MenuQualityIcon,
  MenuSalesIcon,
  MenuSettingsIcon,
} from "@/shared/assets/images/icons/sidebar";
import type { SidebarItem } from "./types";

/**
 * 탭·즐겨찾기 목록·열린 탭 목록에 쓰는 메뉴 아이콘 (16px, currentColor).
 * Figma FilterArea(4790:39963) 의 탭 아이콘은 사이드 메뉴 1뎁스 아이콘과
 * 같은 벡터이며 색만 다르다 — 색은 쓰는 곳의 CSS 가 정한다.
 */
export const sidebarIcons = {
  agent: <MenuAgentIcon />,
  home: <MenuHomeIcon />,
  settings: <MenuSettingsIcon />,
  basicCode: <MenuBasicCodeIcon />,
  // 재무관리 그룹은 없어졌지만(2026-10-16) 그 전에 담아 둔 즐겨찾기·열린 탭은
  // type "finance" 로 저장돼 있어 아이콘을 남겨 둔다
  finance: <MenuFinanceIcon />,
  sales: <MenuSalesIcon />,
  production: <MenuProductionIcon />,
  purchase: <MenuPurchaseIcon />,
  material: <MenuMaterialIcon />,
  quality: <MenuQualityIcon />,
  data: <MenuDataIcon />,
  monitoring: <MenuMonitoringIcon />,
};

/**
 * 에이전트(AI 챗봇) — VER.4 시안 7204:73823 의 왼쪽 메뉴 순서(에이전트 → 메인홈)를 따라
 * HOME 위 1뎁스에 둔다. homeSidebarData 와 따로 둔 까닭: homeSidebarData[0](HOME)은
 * 처음 열리는 기본 탭이라 앞에 끼워 넣으면 기본 탭이 바뀐다
 */
export const agentSidebarData: SidebarItem[] = [
  {
    id: "0-1",
    name: "에이전트",
    shortName: "에이전트",
    customIcon: <MenuAgentIcon />,
    path: "/agent",
    type: "agent",
  },
];

export const homeSidebarData: SidebarItem[] = [
  // HOME 은 즐겨찾기 하위가 아니라 시스템관리·기초코드관리 같은 1뎁스 메뉴 (디자이너 확인 2026-07-14)
  {
    id: "1-1",
    name: "HOME",
    shortName: "메인홈",
    customIcon: <MenuHomeIcon />,
    path: "/home",
    type: "home",
  },
  // 즐겨찾기: 정적 하위 없음 — 즐겨찾기한 메뉴가 동적으로 주입된다 (Sidebar.tsx)
  {
    id: "1",
    name: "즐겨찾기",
    shortName: "즐겨찾기",
    customIcon: <MenuFavoritesIcon />,
    expandable: true,
    type: "home",
  },
];

const settingsSidebarData: SidebarItem[] = [
  {
    id: "2",
    name: "시스템관리",
    shortName: "시스템",
    customIcon: <MenuSettingsIcon />,
    expandable: true,
    path: "/system-management",
    type: "settings",
  },
  {
    id: "2-1",
    name: "공지사항",
    categoryId: "2",
    path: "/system-management/announcement",
    type: "settings",
  },
  {
    id: "2-2",
    name: "개발요청등록",
    categoryId: "2",
    path: "/system-management/developement-request",
    type: "settings",
  },
  {
    id: "2-3",
    name: "로그인현황",
    categoryId: "2",
    path: "/system-management/login-status",
    type: "settings",
  },
  {
    id: "2-4",
    name: "사용자관리",
    categoryId: "2",
    path: "/system-management/user-management",
    type: "settings",
  },
  {
    id: "2-5",
    name: "시스템분류코드",
    categoryId: "2",
    path: "/system-management/system-classification",
    type: "settings",
  },
];

/**
 * 기초코드관리 — tartib 2-rasmdagi dizayn bo‘yicha (2026).
 * 2026-10-16 메뉴 정리 (김경식): Level 3 을 없앤다 — `품목군` 그룹을 지우고 그 아래
 * 세 메뉴를 기초코드 바로 아래(Level 2)로 올렸다. id 는 그대로 둔다 (즐겨찾기·열린
 * 탭이 id 로 저장되어 있다 — 바뀌면 사용자가 담아 둔 즐겨찾기가 끊긴다).
 */
const basicCodeSidebarData: SidebarItem[] = [
  {
    id: "3",
    // Figma 사이드 메뉴 표기 그대로 (09.22 수정사항)
    name: "기초코드",
    shortName: "기초코드",
    customIcon: <MenuBasicCodeIcon />,
    expandable: true,
    type: "basicCode",
    path: "/basic-code-management",
  },
  {
    id: "3-1-1",
    name: "품목마스터관리",
    categoryId: "3",
    path: "/basic-code-management/product-groups/product-master-management",
    type: "basicCode",
  },
  {
    id: "3-1-2",
    name: "품목그룹관리",
    categoryId: "3",
    path: "/basic-code-management/product-groups/product-group-management",
    type: "basicCode",
  },
  {
    id: "3-1-3",
    name: "품목군 등록",
    categoryId: "3",
    path: "/basic-code-management/product-groups/product-group-registration",
    type: "basicCode",
  },
  {
    id: "3-2",
    name: "제품마스터관리",
    categoryId: "3",
    path: "/basic-code-management/product-master",
    type: "basicCode",
  },
  {
    id: "3-3",
    name: "공정코드관리",
    categoryId: "3",
    path: "/basic-code-management/process-code-management",
    type: "basicCode",
  },
  {
    id: "3-4",
    name: "설비코드관리",
    categoryId: "3",
    path: "/basic-code-management/equipment-code",
    type: "basicCode",
  },
  {
    id: "3-5",
    name: "금형코드관리",
    categoryId: "3",
    path: "/basic-code-management/mold-code-management",
    type: "basicCode",
  },
  {
    id: "3-6",
    name: "설비금형연계관리",
    categoryId: "3",
    path: "/basic-code-management/equipment-mold-link",
    type: "basicCode",
  },
  {
    id: "3-7",
    name: "거래처관리",
    categoryId: "3",
    path: "/basic-code-management/business-partner-management",
    type: "basicCode",
  },
  {
    id: "3-8",
    name: "BOM등록",
    categoryId: "3",
    path: "/basic-code-management/bom-registration",
    type: "basicCode",
  },
  {
    id: "3-9",
    name: "정전개/역전개",
    categoryId: "3",
    path: "/basic-code-management/reverse-development",
    type: "basicCode",
  },
  {
    id: "3-10",
    name: "휴무일관리",
    categoryId: "3",
    path: "/basic-code-management/holiday-management",
    type: "basicCode",
  },
];

/**
 * 영업관리 — 2026-10-16 메뉴 정리 (김경식 확인):
 * - `현황` 그룹을 지우고 수주현황·반품현황을 Level 2 로 올렸다
 * - 재무관리의 두 메뉴(제품단가 등록 · 거래명세서 발행)와 자재관리 > 반품의 두 메뉴
 *   (반품(등록)입고 · 반품 승인관리)를 이리로 옮겼다 — 재무관리·자재관리>반품 그룹은 없앴다
 * - 순서: 수주등록 → 수주현황 → 반품(등록)입고 → 반품 승인관리 → 반품현황 →
 *   제품단가관리 → 거래명세서 발행 → 수금관리 (2026-10-20 추가)
 * 화면 주소(path)와 id 는 예전 그대로다 — 메뉴 위치만 바뀌었다.
 */
const salesManagement: SidebarItem[] = [
  {
    id: "5",
    name: "영업관리",
    shortName: "영업",
    customIcon: <MenuSalesIcon />,
    expandable: true,
    type: "sales",
    path: "/sales-management",
  },
  {
    id: "5-1",
    name: "수주등록",
    categoryId: "5",
    type: "sales",
    path: "/sales-management/order-registration",
  },
  {
    id: "5-2-1",
    name: "수주현황",
    categoryId: "5",
    type: "sales",
    path: "/sales-management/order-status",
  },
  {
    id: "8-3-1",
    // [1606] 유진선 2026-10-22: `반품(등록)입고` → `반품 등록관리`
    name: "반품 등록관리",
    categoryId: "5",
    type: "sales",
    path: "/material-management/registration-receipt",
  },
  {
    id: "8-3-2",
    name: "반품 승인관리",
    categoryId: "5",
    type: "sales",
    path: "/material-management/approval-management",
  },
  {
    id: "5-2-2",
    name: "반품현황",
    categoryId: "5",
    type: "sales",
    path: "/sales-management/return-status",
  },
  {
    id: "4-1",
    // 검수3 디자인 #33 (2026-10-22): `제품단가 등록` → `제품단가관리`
    name: "제품단가관리",
    categoryId: "5",
    type: "sales",
    path: "/financial-management/product-price-registration",
  },
  {
    id: "4-2",
    name: "거래명세서 발행",
    categoryId: "5",
    type: "sales",
    path: "/financial-management/transaction-statement-issue",
  },
  // [1304] 수금관리 — 영업 흐름(수주 → 출고 → 명세서 → 수금) 끝에 둔다 (2026-10-20)
  {
    id: "5-3",
    name: "수금관리",
    categoryId: "5",
    type: "sales",
    path: "/sales-management/collection-management",
  },
  // [1305] 수금현황 — 수금관리 바로 아래 (2026-10-20)
  {
    id: "5-4",
    name: "수금현황",
    categoryId: "5",
    type: "sales",
    path: "/sales-management/collection-status",
  },
];

const productionManagement: SidebarItem[] = [
  {
    id: "6",
    name: "생산관리",
    shortName: "생산",
    customIcon: <MenuProductionIcon />,
    expandable: true,
    type: "production",
  },
  {
    id: "6-1",
    name: "계획생산 작업지시",
    categoryId: "6",
    type: "production",
    path: "production-management/planned-production",
  },
  {
    id: "6-2",
    name: "주문생산 작업지시",
    categoryId: "6",
    type: "production",
    path: "production-management/custom-production",
  },
  {
    id: "6-3",
    name: "실적등록",
    categoryId: "6",
    type: "production",
    path: "production-management/performance-registration",
  },
  {
    id: "6-4",
    name: "실적현황",
    categoryId: "6",
    type: "production",
    path: "production-management/performance-status",
  },
];

const purchaseManagement: SidebarItem[] = [
  {
    id: "7",
    name: "구매관리",
    shortName: "구매",
    customIcon: <MenuPurchaseIcon />,
    expandable: true,
    type: "purchase",
  },
  {
    id: "7-1",
    name: "구매발주등록",
    categoryId: "7",
    type: "purchase",
    path: "/purchase-management/purchase-order-registration",
  },
  {
    id: "7-2",
    name: "구매발주현황",
    categoryId: "7",
    type: "purchase",
    path: "/purchase-management/purchase-order-status",
  },
  {
    id: "7-3",
    name: "소요량 전개",
    categoryId: "7",
    type: "purchase",
    path: "/purchase-management/required-quantity-development",
  },
  // 유진선 2026-08-14 추가 화면 — [1503]/[1504]/[1505]
  {
    id: "7-4",
    name: "매입단가관리",
    categoryId: "7",
    type: "purchase",
    path: "/purchase-management/purchase-unit-price-management",
  },
  {
    id: "7-5",
    name: "매입정산마감",
    categoryId: "7",
    type: "purchase",
    path: "/purchase-management/purchase-settlement-closing",
  },
  {
    id: "7-6",
    name: "거래처별 매입현황",
    categoryId: "7",
    type: "purchase",
    path: "/purchase-management/purchase-status-by-customer",
  },
  // [1506] — 하산 2026-11-02 PPT: 탭 이름 `mrp발주등록`, 구매관리 맨 아래
  {
    id: "7-7",
    name: "MRP발주등록",
    categoryId: "7",
    type: "purchase",
    path: "/purchase-management/mrp-order-registration",
  },
];

const materialManagement: SidebarItem[] = [
  {
    id: "8",
    name: "자재관리",
    shortName: "자재",
    customIcon: <MenuMaterialIcon />,
    expandable: true,
    type: "material",
  },
  // 8-1
  {
    id: "8-1",
    name: "입고",
    categoryId: "8",
    expandable: true,
    type: "material",
  },
  // 8-1 childs
  {
    id: "8-1-1",
    name: "품목 가입고",
    categoryId: "8-1",
    type: "material",
    path: "/material-management/order-subscription",
  },
  {
    id: "8-1-2",
    name: "품목 정입고",
    categoryId: "8-1",
    type: "material",
    path: "/material-management/regular-stock",
  },
  {
    id: "8-1-3",
    name: "품목 기타입고",
    categoryId: "8-1",
    type: "material",
    path: "/material-management/other-items",
  },
  // 8-2
  {
    id: "8-2",
    name: "출고",
    categoryId: "8",
    expandable: true,
    type: "material",
  },
  // 8-2 childs
  {
    id: "8-2-1",
    name: "생산불출",
    categoryId: "8-2",
    type: "material",
    path: "/material-management/production-disbursement",
  },
  {
    id: "8-2-2",
    name: "판매출고",
    categoryId: "8-2",
    type: "material",
    path: "/material-management/sales-delivery",
  },
  {
    id: "8-2-3",
    name: "품목 기타출고",
    categoryId: "8-2",
    type: "material",
    path: "/material-management/other-items-shipped",
  },
  // 8-3 반품 — 2026-10-16 메뉴 정리로 두 메뉴를 영업관리로 옮기고 그룹은 없앴다
  /*
    8-4 수불관리 (재고현황 / 자재수불장 / 수불명세서) — 메뉴에서 내렸다
    (2026-08-28 요청: "이 세 개는 메뉴에서 빼 주세요").

    세 화면 모두 아직 목업이다 — `api` 폴더도, 조회 한 줄도 없이 전부
    `model/mock.ts` 를 읽는다. 그래서 메뉴에 있어도 보여 줄 것이 없었다.

    `재고현황` 은 [1617] `현황 > 현재고현황` 과 겹쳐 어느 쪽을 남길지 물어 둔
    상태였는데(유진선), 이 요청이 그 답이 된다 — 8-5 쪽이 남는다.

    항목만 내리고 라우트와 화면 코드는 그대로 둔다. 되살릴 일이 생기면
    이 블록만 풀면 된다.

  // 8-4
  {
    id: "8-4",
    name: "수불관리",
    categoryId: "8",
    expandable: true,
    type: "material",
  },
  // 8-4 childs
  {
    id: "8-4-1",
    name: "재고현황",
    categoryId: "8-4",
    type: "material",
    path: "/material-management/inventory-status",
  },
  {
    id: "8-4-2",
    name: "자재수불장",
    categoryId: "8-4",
    type: "material",
    path: "/material-management/material-receipt",
  },
  {
    id: "8-4-3",
    name: "수불명세서",
    categoryId: "8-4",
    type: "material",
    path: "/material-management/statement-payments",
  },
  */
  // 8-5
  {
    id: "8-5",
    name: "현황",
    categoryId: "8",
    expandable: true,
    type: "material",
  },
  // 8-5 childs
  {
    id: "8-5-1",
    name: "가입고현황",
    categoryId: "8-5",
    type: "material",
    path: "/material-management/membership-status",
  },
  {
    id: "8-5-2",
    name: "입고현황",
    categoryId: "8-5",
    type: "material",
    path: "/material-management/stock-status",
  },
  {
    id: "8-5-3",
    name: "출고현황",
    categoryId: "8-5",
    type: "material",
    path: "/material-management/delivery-status",
  },
  // [1617] 유진선 2026-08-26: "[007] 자재(입출고)관리에서 추가 화면 있습니다"
  {
    id: "8-5-4",
    name: "현재고현황",
    categoryId: "8-5",
    type: "material",
    path: "/material-management/current-stock-status",
  },
  // [1618] 유진선 2026-09-08 — 현황 아래에 두기로 확인받았다
  {
    id: "8-5-5",
    name: "월재고마감",
    categoryId: "8-5",
    type: "material",
    path: "/material-management/month-closing",
  },
  /*
    8-7 LOT관리 — 유진선 2026-09-08 확인: "자재관리 아래 LOT관리 그룹을 새로
    만들어 묶겠다" 는 제안에 그렇게 해달라는 답을 받았다.
    id 는 키일 뿐 순서를 정하지 않는다 (TreeView 는 배열 순서를 따른다).
    그래서 기존 `기타` 의 id 를 건드리지 않고 그 앞에 둔다.
  */
  // 8-7
  {
    id: "8-7",
    name: "LOT관리",
    categoryId: "8",
    expandable: true,
    type: "material",
  },
  // 8-7 childs
  {
    id: "8-7-1",
    name: "LOT 재고",
    categoryId: "8-7",
    type: "material",
    path: "/material-management/lot-stock",
  },
  {
    id: "8-7-2",
    name: "LOT 추적(정)",
    categoryId: "8-7",
    type: "material",
    path: "/material-management/lot-pre-track",
  },
  {
    id: "8-7-3",
    name: "LOT 추적(역)",
    categoryId: "8-7",
    type: "material",
    path: "/material-management/lot-back-track",
  },
  /*
   * 8-6 청구 — 검수4 #52: 그룹 `기타` → `청구`, 메뉴명과 순서를 바꿨다
   * (기타청구서 → 자재청구 의뢰등록 / 기타청구서 불출 → 자재청구 불출 /
   * 기타청구서 불출현황 → 자재청구 현황). id 는 그대로 둔다 — 즐겨찾기 · 최근 검색 ·
   * 열린 탭이 id 로 메뉴를 찾는다
   */
  // 8-6
  {
    id: "8-6",
    name: "청구",
    categoryId: "8",
    expandable: true,
    type: "material",
  },
  // 8-6 childs
  {
    id: "8-6-1",
    name: "자재청구 의뢰등록",
    categoryId: "8-6",
    type: "material",
    path: "/material-management/other-bills",
  },
  {
    id: "8-6-3",
    name: "자재청구 불출",
    categoryId: "8-6",
    type: "material",
    path: "/material-management/non-issued-bills",
  },
  {
    id: "8-6-2",
    name: "자재청구 현황",
    categoryId: "8-6",
    type: "material",
    path: "/material-management/non-payment-bills",
  },
];

const qualityControl: SidebarItem[] = [
  {
    id: "9",
    name: "품질관리",
    shortName: "품질",
    customIcon: <MenuQualityIcon />,
    expandable: true,
    type: "quality",
  },
  /*
   * 검수4 #44 품질 메뉴리스트 정리 — 자재 / 완제품 / 생산 세 묶음에 검사와 그 현황을
   * 함께 두고 `현황` 묶음은 없앤다. 화면 id 는 그대로 둔다 — 즐겨찾기 · 최근 검색 ·
   * 열린 탭이 id 로 메뉴를 찾는다
   */
  // 9-1
  {
    id: "9-1",
    name: "자재",
    categoryId: "9",
    expandable: true,
    type: "quality",
  },
  // 9-1 childs — [1700] 예전 메뉴명 자재수입검사 (검수4 #44)
  {
    id: "9-1-1",
    name: "수입검사",
    categoryId: "9-1",
    type: "quality",
    path: "/quality-control/material-import-inspection",
  },
  {
    id: "9-3-1",
    name: "수입검사 현황",
    categoryId: "9-1",
    type: "quality",
    path: "/quality-control/import-inspection-status",
  },
  // 9-2
  {
    id: "9-2",
    name: "완제품",
    categoryId: "9",
    expandable: true,
    type: "quality",
  },
  // 9-2 childs
  {
    id: "9-2-1",
    name: "출하검사",
    categoryId: "9-2",
    type: "quality",
    path: "/quality-control/shipping-inspection",
  },
  // [1702] 예전 기타작업검사 — 경식님 2026-10-27 이름 변경 (검수3 #31)
  {
    id: "9-2-2",
    name: "계획생산 작업검사",
    categoryId: "9-2",
    type: "quality",
    path: "/quality-control/other-work-inspection",
  },
  {
    id: "9-3-2",
    name: "출하검사 현황",
    categoryId: "9-2",
    type: "quality",
    path: "/quality-control/shipping-inspection-status",
  },
  // [1705] 예전 기타작업검사 현황 — 경식님 2026-10-27 이름 변경 (검수3 #32)
  {
    id: "9-3-3",
    name: "계획생산 작업검사 현황",
    categoryId: "9-2",
    type: "quality",
    path: "/quality-control/other-work-inspection-status",
  },
  // 9-6 생산
  {
    id: "9-6",
    name: "생산",
    categoryId: "9",
    expandable: true,
    type: "quality",
  },
  // 9-6 childs
  {
    id: "9-4",
    name: "자주검사",
    categoryId: "9-6",
    type: "quality",
    path: "/quality-control/frequent-inspection",
  },
  // [1707] 자주검사 항목관리
  {
    id: "9-5",
    name: "자주검사 항목관리",
    categoryId: "9-6",
    type: "quality",
    path: "/quality-control/self-inspection-item-management",
  },
  // 검수 시트 27 · 유진선 2026-10-23 시안 7380:116175 — 조회 전용 대시보드
  // (입력은 [1706] 자주검사)
  {
    id: "9-3-4",
    name: "자주검사 현황",
    categoryId: "9-6",
    type: "quality",
    path: "/quality-control/self-inspection-status",
  },
];

const dataManagement: SidebarItem[] = [
  {
    id: "10",
    name: "자료관리",
    shortName: "자료",
    customIcon: <MenuDataIcon />,
    expandable: true,
    type: "data",
  },
  {
    id: "10-1",
    name: "게시판",
    categoryId: "10",
    type: "data",
    path: "/data-management/notice-board",
  },
  {
    id: "10-2",
    name: "품목도면관리",
    categoryId: "10",
    type: "data",
    path: "/data-management/document-management",
  },
  {
    id: "10-3",
    name: "금형도면관리",
    categoryId: "10",
    type: "data",
    path: "/data-management/drawing-management",
  },
  {
    id: "10-4",
    name: "설비도면관리",
    categoryId: "10",
    type: "data",
    path: "/data-management/equipment-management",
  },
];

/*
  11 모니터링 — 검수4 #50: "추후 개발 예정이니 주석처리 해둘 것" — 메뉴에서 내렸다.
  아직 화면이 없는 그룹이다. 되살릴 때는 이 블록과 아래 sidebarData 의
  `...monitoring` 을 함께 풀면 된다. 아이콘(위 `monitoring` 매핑)은 남겨 둔다 —
  그 전에 담아 둔 즐겨찾기·열린 탭이 type 으로 아이콘을 찾는다.

const monitoring: SidebarItem[] = [
  {
    id: "11",
    name: "모니터링",
    shortName: "모니터링",
    customIcon: <MenuMonitoringIcon />,
    expandable: true,
    type: "monitoring",
  },
  {
    id: "11-1",
    name: "한정되지 않은",
    categoryId: "11",
    type: "monitoring",
  },
];
*/

export const sidebarData: SidebarItem[] = [
  ...agentSidebarData,
  ...homeSidebarData,
  ...settingsSidebarData,
  ...basicCodeSidebarData,
  ...salesManagement,
  ...productionManagement,
  ...purchaseManagement,
  ...materialManagement,
  ...qualityControl,
  ...dataManagement,
  // ...monitoring, — 검수4 #50 (위 주석)
];
