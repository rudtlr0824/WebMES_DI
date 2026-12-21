import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSysCodeByClass } from "@/entities/sys-code";
import { queryKeys as itemQueryKeys } from "@/entities/item/api/query-keys";
import {
  postCdItmRoutCreate,
  deleteCdItmRout,
} from "@/pages/basic-code-management/pages/product-master/api/api.service";
import { useProductMasterStore } from "@/pages/basic-code-management/pages/product-master/model/store";
import { useMappingRowStore } from "../model/store";
import { Select } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import TransferTriangle from "./transfer-triangle.svg?react";

/** 생산구분 sys-code class (백엔드: 사내제작=100 / 외주=200 / 구매=300) */
const PROD_CLSS_CLASS_CODE = "A-003";
const PROD_CLSS_FALLBACK = ["사내제작", "외주", "구매"];
const PROD_CLSS_FALLBACK_CODE: Record<string, string> = {
  사내제작: "100",
  외주: "200",
  구매: "300",
};

/**
 * 공정유형 ↔ 제품&유형 맵핑 사이의 이동 버튼.
 *
 * 화살표는 화면 상태만 바꾸고 실제 반영은 BOM 패널의 `저장` 을 눌러야 이뤄졌다.
 * 하산 2026-09-10: "화살표 버튼은 바로 insert & delete 되어야 함" — 그래서
 * `POST /cd/itm/rout/create` 와 `DELETE /cd/itm/rout/delete` 를 누르는 즉시
 * 부르고, 목록은 서버 응답으로 다시 채운다.
 */
export const ProcessTransferControls = () => {
  const {
    selectedProcessType,
    selectedMapping,

    moveRight,
    moveLeft,

    productionKind,
    setProductionKind,
  } = useMappingRowStore();

  const { selectedProduct } = useProductMasterStore();
  const itmCd = selectedProduct?.itmCd ?? "";

  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const { data: prodClssCodes } = useSysCodeByClass(PROD_CLSS_CLASS_CODE);

  const selectData = useMemo(() => {
    const names =
      prodClssCodes && prodClssCodes.length > 0
        ? prodClssCodes.map((c) => c.clssDesc)
        : PROD_CLSS_FALLBACK;
    return names.map((o) => ({ label: o, value: o }));
  }, [prodClssCodes]);

  /** 화면에 보이는 생산구분 이름 → 저장용 코드 */
  const prodClssCd = useMemo(() => {
    const byName = new Map<string, string>();
    (prodClssCodes ?? []).forEach((c) => byName.set(c.clssDesc, c.clssCd));
    return (
      byName.get(productionKind) ??
      PROD_CLSS_FALLBACK_CODE[productionKind] ??
      ""
    );
  }, [prodClssCodes, productionKind]);

  const refreshMapping = () =>
    qc.invalidateQueries({ queryKey: itemQueryKeys.itemRout(itmCd) });

  const handleMoveRight = async () => {
    if (!selectedProcessType || !itmCd || busy) return;
    setBusy(true);
    try {
      await postCdItmRoutCreate({
        itmCd,
        routCd: selectedProcessType.routCd,
        prodClssCd,
      });
      // 왼쪽 목록에서 빼고 오른쪽에 붙인 뒤, 서버 값으로 다시 채운다
      moveRight();
      await refreshMapping();
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "공정 추가에 실패했습니다."));
    } finally {
      setBusy(false);
    }
  };

  const handleMoveLeft = async () => {
    if (!selectedMapping || !itmCd || busy) return;
    setBusy(true);
    try {
      await deleteCdItmRout({
        itmCd,
        routCd: selectedMapping.rout_cd,
        routSeq: selectedMapping.rn,
      });
      moveLeft();
      await refreshMapping();
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "공정 삭제에 실패했습니다."));
    } finally {
      setBusy(false);
    }
  };

  const moveRightDisabled = !selectedProcessType || !itmCd || busy;
  const moveLeftDisabled = !selectedMapping || !itmCd || busy;

  /*
   * VER.3 [1109] 제품마스터관리 (4867:30247) 는 36 폭 열에 • • • 생산구분 / ◀ 빼기 /
   * ▶ 넣기 버튼이었다. • • • 로는 지금 고른 생산구분이 보이지 않아, 위에 생산구분
   * 콤보를 두고 그 아래 ◀ ▶ 를 둔다 (검수4 #37 — VER.3 전처럼)
   */
  return (
    <div className="process-transfer process-transfer--with-kind">
      <Select
        className="process-transfer__kind"
        data={selectData}
        value={productionKind}
        onChange={(value) => setProductionKind(String(value ?? ""))}
      />

      <button
        type="button"
        className="process-transfer__btn"
        onClick={() => void handleMoveLeft()}
        disabled={moveLeftDisabled}
        aria-label="Remove from mapping"
      >
        <TransferTriangle
          className="process-transfer__triangle process-transfer__triangle--left"
          preserveAspectRatio="none"
        />
      </button>

      <button
        type="button"
        className="process-transfer__btn"
        onClick={() => void handleMoveRight()}
        disabled={moveRightDisabled}
        aria-label="Add to mapping"
      >
        <TransferTriangle
          className="process-transfer__triangle process-transfer__triangle--right"
          preserveAspectRatio="none"
        />
      </button>
    </div>
  );
};
