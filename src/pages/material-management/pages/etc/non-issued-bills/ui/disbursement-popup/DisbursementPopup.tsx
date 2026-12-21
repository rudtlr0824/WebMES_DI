import { useMemo, useState } from "react";
import dayjs from "dayjs";
import { DatePicker, FormPopup, Select, toCodeOptions } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";

/** `GET /sys/code/{clss_tp_cd}` — 창고 (다른 자재 화면과 같은 분류코드) */
const WAREHOUSE_CLSS_TP_CD = "L-100";

export type DisbursementPopupProps = {
  open: boolean;
  onClose: () => void;
  /** 팝업의 `출고` — 고른 값을 그대로 넘긴다 */
  onSubmit: (values: { inaudDt: string; locCd: string }) => void;
  /** 출고가 도는 동안 버튼을 잠근다 — 두 번 눌러 두 번 출고되지 않게 */
  submitting?: boolean;
};

/**
 * VER.3 [1616] 출고 팝업 — [1600] 가입고 · [1601] 입고 팝업과 같은 형태.
 * 2026-07-28 에는 출고 API 가 없어 모양만 있었다. 이제 `POST /comm/item/out` 의
 * 출고일자(inaudDt) · 출고위치(locCd) 로 쓴다.
 * - 출고일자는 열 때마다 오늘로 채운다 (Page 가 열 때마다 새로 그린다).
 * - 창고 기본값은 `본사창고` — 다른 출고 화면(기타출고 · 생산불출)과 같다.
 */
export const DisbursementPopup = ({
  open,
  onClose,
  onSubmit,
  submitting = false,
}: DisbursementPopupProps) => {
  const [releaseDate, setReleaseDate] = useState(() =>
    dayjs().format("YYYY-MM-DD"),
  );
  /** 고르기 전에는 기본 창고 */
  const [pickedWarehouse, setWarehouse] = useState<string | null>(null);

  const warehouseQuery = useSysCodeByClass(WAREHOUSE_CLSS_TP_CD);
  const warehouseOptions = useMemo(
    () =>
      toCodeOptions(warehouseQuery.data, {
        code: "clssCd",
        name: "clssDesc",
      }),
    [warehouseQuery.data],
  );

  /** 기본값 `본사창고` — 이름으로 찾고, 없으면 첫 항목 */
  const defaultWarehouse = useMemo(() => {
    const head = warehouseOptions.find((o) => o.name.includes("본사"));
    return head?.value ?? warehouseOptions[0]?.value ?? "";
  }, [warehouseOptions]);

  const warehouse = pickedWarehouse ?? defaultWarehouse;

  return (
    <FormPopup
      open={open}
      title="출고"
      confirmText="출고"
      onConfirm={() => {
        if (submitting || !releaseDate || !warehouse) return;
        onSubmit({ inaudDt: releaseDate, locCd: warehouse });
      }}
      onClose={onClose}
      confirmDisabled={submitting || !releaseDate || !warehouse}
      rows={[
        {
          label: "출고일자",
          field: (
            <DatePicker
              value={releaseDate}
              onChange={setReleaseDate}
              disabled={submitting}
            />
          ),
        },
        {
          label: "출고창고",
          field: (
            <Select
              data={warehouseOptions}
              value={warehouse}
              onChange={setWarehouse}
              loading={warehouseQuery.isLoading}
              disabled={submitting}
            />
          ),
        },
      ]}
    />
  );
};
