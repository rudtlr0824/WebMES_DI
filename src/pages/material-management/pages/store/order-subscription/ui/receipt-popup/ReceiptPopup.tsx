import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { DatePicker, FormPopup, Select, toCodeOptions } from "@/shared";
import { useSysCodeByClass } from "@/entities/sys-code";

/** `GET /sys/code/{clss_tp_cd}` — 창고 (다른 자재 화면과 같은 분류코드) */
const WAREHOUSE_CLSS_TP_CD = "L-100";

export type ReceiptPopupProps = {
  open: boolean;
  onClose: () => void;
  /** 팝업의 `입고` — 고른 값을 그대로 넘긴다 */
  onSubmit: (values: { inaudDt: string; locCd: string }) => void;
  /** 등록이 도는 동안 버튼을 잠근다 */
  submitting?: boolean;
};

/**
 * VER.3 [1600] 입고 팝업 (Figma 6227:67970 — 402×204).
 *
 * 2026-07-28 에는 쓰기 API 가 없어 모양만 만들어 두었다 — 날짜는 빈칸,
 * 창고는 시안 문구를 그대로 적은 한 줄짜리 배열, 확인은 닫기만 했다.
 * 이제 `POST /inaud/tmp` 가 있어 값을 실제로 쓰므로,
 * - 입고일자는 열 때마다 오늘로 채우고 (하산 2026-09-09)
 * - 창고는 코드 목록에서 받아 기본값을 `가입고창고` 로 둔다.
 */
export const ReceiptPopup = ({
  open,
  onClose,
  onSubmit,
  submitting = false,
}: ReceiptPopupProps) => {
  const [receiptDate, setReceiptDate] = useState("");
  const [warehouse, setWarehouse] = useState("");

  const warehouseQuery = useSysCodeByClass(WAREHOUSE_CLSS_TP_CD);
  const warehouseOptions = useMemo(
    () =>
      toCodeOptions(warehouseQuery.data, {
        code: "clssCd",
        name: "clssDesc",
      }),
    [warehouseQuery.data],
  );

  /** 시안 기본값이 `가입고 창고` 다. 이름으로 찾고, 없으면 첫 항목 */
  const defaultWarehouse = useMemo(() => {
    const provisional = warehouseOptions.find((o) => o.name.includes("가입고"));
    return provisional?.value ?? warehouseOptions[0]?.value ?? "";
  }, [warehouseOptions]);

  // 열 때마다 오늘 날짜와 기본 창고로 되돌린다 — 앞서 고른 값이 남으면
  // 다른 날짜로 등록될 수 있다
  useEffect(() => {
    if (!open) return;
    setReceiptDate(dayjs().format("YYYY-MM-DD"));
    setWarehouse(defaultWarehouse);
  }, [open, defaultWarehouse]);

  return (
    <FormPopup
      open={open}
      title="입고"
      confirmText="입고"
      onConfirm={() => {
        if (!receiptDate || !warehouse) return;
        onSubmit({ inaudDt: receiptDate, locCd: warehouse });
      }}
      onClose={onClose}
      confirmDisabled={submitting || !receiptDate || !warehouse}
      rows={[
        {
          label: "입고일자",
          field: (
            <DatePicker
              value={receiptDate}
              onChange={setReceiptDate}
              disabled={submitting}
            />
          ),
        },
        {
          label: "창고",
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
