import { Button, ResizableLayout } from "@/shared";
import { CheckIcon, UndoIcon } from "@/shared/assets/images/icons";
import { WorkOrderTable } from "./ui/work-order/Table";
import { PerformanceHistoryTable } from "./ui/table/Table";
import { InputMaterialsTable } from "./ui/input-materials/Table";
import { PerformanceEntryForm } from "@/features/performance-registry/ui/Form";
import { useCallback, useState } from "react";
import type { ManJbPerformanceHistory, ManJbRoute } from "@/entities/man-jb";
import { useAuthStore } from "@/entities/auth";
import { useItemDetail } from "@/entities/item";
import { RibbonActions, useRegisterRibbon } from "@/features/ribbon";
import { usePerformanceRibbon } from "./model/ribbon.store";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

export const PerformanceRegistration = () => {
  // 바코드 · 불러온 작지 · 고른 실적은 다른 메뉴에 갔다 와도 남는다 (검수3 #29) —
  // 고른 공정은 제품목록(WorkOrderTable)이 같은 방식으로 남긴다
  const [barcodeInput, setBarcodeInput] = useTabState("barcode", "");
  // 2-test: 화면을 열면 아무것도 조회하지 않는다 — 바코드 확인으로 작지를
  // 불러오기 전에는 바코드 확인/취소를 뺀 나머지가 모두 비활성이다
  const [prodOrdNo, setProdOrdNo] = useTabState("prodOrdNo", "");
  const hasOrder = Boolean(prodOrdNo);
  const [selectedRoute, setSelectedRoute] = useState<ManJbRoute | null>(null);
  const [selectedRecord, setSelectedRecord] = useTabState<ManJbPerformanceHistory | null>(
    "record",
    null,
  );
  /**
   * 방금 저장한 새 실적 번호 — 이력 목록이 그 행을 열면 비운다. 탭에 돌아왔을 때는 고르던
   * 실적 번호로 시작해, 이력 목록이 그 행에 다시 포커스를 둔다
   */
  const [savedProcLotNo, setSavedProcLotNo] = useState<string | null>(
    () => selectedRecord?.procLotNo ?? null,
  );
  const usrId = useAuthStore((s) => s.user?.usrId) ?? "";

  // VER.3 [1402] — 화면의 버튼을 리본으로 모은다 (Figma 6128:61572).
  // 화면 고유 버튼 4종이 왼쪽 그룹, 기본 버튼이 오른쪽 그룹이며
  // 줄바꿈 위치도 시안 그대로다.
  // 동작은 각 패널이 ribbon.store 에 올려 둔 것을 그대로 호출한다.
  // 같은 답변에서 "수정" 버튼은 게시글형 화면 외에는 필요 없다고 하여 넣지 않았다.
  // 행추가 · 행삭제 · 저장 — 시안에는 실적등록 패널 안 버튼(추가/삭제/저장)이
  // 없다. 그 동작을 리본이 맡는다: 행추가 = 새 실적, 행삭제 = 고른 실적 삭제,
  // 저장 = 실적 폼과 투입자재 중 고친 쪽을 저장 (2차 테스트 VER.3 맞춤).
  // 예전에는 행추가·행삭제가 실적 이력용 빈 함수라 눌러도 아무 일도 없었다.
  const statusCheck = usePerformanceRibbon((s) => s.statusCheck);
  const entry = usePerformanceRibbon((s) => s.entry);
  const setEntry = usePerformanceRibbon((s) => s.setEntry);
  const materials = usePerformanceRibbon((s) => s.materials);
  const canSave = Boolean(entry?.canSave || materials?.canSave);

  useRegisterRibbon([
    {
      key: "custom",
      id: "process-move-sheet",
      label: "공정\n이동표",
      disabled: !hasOrder,
      onClick: () => {},
    },
    {
      key: "custom",
      id: "self-inspection",
      label: "자주\n검사",
      disabled: !hasOrder,
      onClick: () => {},
    },
    {
      key: "custom",
      id: "performance-status",
      label: "실적현황\n확인",
      disabled: !hasOrder || !statusCheck?.canOpen,
      onClick: () => statusCheck?.open(),
    },
    {
      key: "custom",
      id: "material-history",
      label: "투입자재\n이력",
      disabled: !hasOrder || !materials,
      onClick: () => materials?.openHistory(),
    },
    {
      key: "rowAdd",
      disabled: !hasOrder || !entry?.canAdd,
      onClick: () => entry?.add(),
    },
    {
      key: "rowDelete",
      disabled: !hasOrder || !entry?.canDelete,
      onClick: () => entry?.remove(),
    },
    { key: "print", disabled: !hasOrder, onClick: () => window.print() },
    {
      key: "save",
      disabled: !hasOrder || !canSave,
      onClick: () => {
        if (entry?.canSave) entry.save();
        if (materials?.canSave) materials.save();
      },
    },
  ]);
  const selectedRecordForRoute =
    selectedRecord &&
    selectedRoute &&
    selectedRecord.prodOrdNo === selectedRoute.prodOrdNo &&
    selectedRecord.routCd === selectedRoute.routCd
      ? selectedRecord
      : null;

  const handleRouteChange = useCallback((route: ManJbRoute | null) => {
    setSelectedRoute((prev) => {
      const sameRoute =
        prev?.routCd === route?.routCd &&
        prev?.rn === route?.rn &&
        prev?.prodOrdNo === route?.prodOrdNo;
      if (sameRoute) {
        return prev;
      }
      return route;
    });
  }, []);

  const handleBarcodeConfirm = () => {
    const trimmed = barcodeInput.trim();
    if (!trimmed) {
      return;
    }
    setProdOrdNo(trimmed);
    setSelectedRoute(null);
  };

  const handleBarcodeCancel = () => {
    setBarcodeInput("");
  };

  const activeProdOrdNo = selectedRoute?.prodOrdNo ?? prodOrdNo;

  /*
   * 작지번호 줄의 품명 — 시안 [1402] 6128:61413 `작지번호: UF2604-PN1081410001 / CSS 675T`.
   * 공정 행의 routItmCd 는 `{routCd}-{itmCd}` 라 실적등록 폼의 제품명과 같은 품목을
   * 읽는다 (같은 쿼리 키라 요청이 늘지 않는다). 공정을 고르기 전에는 번호만 보인다
   */
  const orderItmCd = selectedRoute?.routItmCd?.startsWith(`${selectedRoute.routCd}-`)
    ? selectedRoute.routItmCd.slice(selectedRoute.routCd.length + 1)
    : "";
  const { data: orderItem } = useItemDetail(orderItmCd);
  const orderItmNm = prodOrdNo ? orderItem?.itmNm : undefined;

  return (
    <div className="layout">
      <div className="performance-registration-toolbar">
        <div className="performance-registration-toolbar__left">
          <span className="performance-registration-toolbar__label">
            바코드
          </span>
          <input
            className="performance-registration-toolbar__input"
            placeholder="스캔 또는 입력해주세요."
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleBarcodeConfirm();
              }
            }}
          />
          {/* Figma 6128:61570/61571 — 리본과 같은 58×60 타일에 아이콘 + 라벨 */}
          <div className="performance-registration-toolbar__actions">
            <Button
              className="performance-registration-toolbar__btn"
              onClick={handleBarcodeConfirm}
            >
              <CheckIcon />
              확인
            </Button>
            <Button
              className="performance-registration-toolbar__btn performance-registration-toolbar__btn--cancel"
              onClick={handleBarcodeCancel}
            >
              <UndoIcon />
              취소
            </Button>
          </div>
        </div>
        {/* 이 화면은 바코드 입력 때문에 FilterGroup 을 쓰지 않아
            리본이 자동으로 붙지 않는다 — 같은 자리에 직접 렌더링한다 */}
        <div className="performance-registration-toolbar__right">
          <RibbonActions />
        </div>
      </div>
      <div className="performance-registration-work-order">
        작지번호: {prodOrdNo || "-"}
        {orderItmNm ? ` / ${orderItmNm}` : ""}
      </div>
      <main className="container performance-registration">
        {/* VER.3 D-2: 위(작업지시+실적입력) / 아래(실적이력+투입자재)를 스플리터로
            나누고, 각 행의 두 패널도 가로 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          axis="y"
          first={
            <ResizableLayout
              first={
                <WorkOrderTable
                  prodOrdNo={prodOrdNo}
                  onSelectedRouteChange={handleRouteChange}
                />
              }
              second={
                <PerformanceEntryForm
                  selectedRecord={selectedRecordForRoute}
                  selectedRoute={selectedRoute}
                  onRecordCleared={() => setSelectedRecord(null)}
                  onRecordSaved={setSavedProcLotNo}
                  disabled={!hasOrder}
                  onActionsChange={setEntry}
                />
              }
              initialRatio={0.3521}
              minFirstSize={280}
              minSecondSize={360}
            />
          }
          second={
            <ResizableLayout
              first={
                <PerformanceHistoryTable
                  prodOrdNo={activeProdOrdNo}
                  routCd={selectedRoute?.routCd}
                  onRowClick={setSelectedRecord}
                  focusProcLotNo={savedProcLotNo}
                  onFocusApplied={() => setSavedProcLotNo(null)}
                />
              }
              second={
                // 자재 목록은 작지 단위 — 공정을 고르기 전에도 보인다
                <InputMaterialsTable lotDivNo={prodOrdNo} rqstEmpeId={usrId} />
              }
              initialRatio={0.3521}
              minFirstSize={280}
              minSecondSize={360}
            />
          }
          initialRatio={0.64}
          minFirstSize={220}
          minSecondSize={180}
        />
      </main>
    </div>
  );
};
