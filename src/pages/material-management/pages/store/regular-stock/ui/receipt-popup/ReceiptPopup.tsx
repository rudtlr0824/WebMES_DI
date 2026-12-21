import { useMemo, useState } from "react";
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
 * VER.3 [1601] 입고 팝업 — [1600] 가입고와 같은 형태.
 *
 * 2026-07-28 에는 정입고 등록 API 가 없어 모양만 있었다(창고는 시안 문구 한 줄,
 * 확인은 닫기만). 이제 `POST /inaud/rgu` 가 있어 값을 실제로 쓴다.
 * - 입고일자는 열 때마다 오늘로 채운다.
 * - 창고는 코드 목록에서 받고 기본값은 `본사창고` 다 (2026-10-05 확인 —
 *   가입고는 `가입고창고`, 정입고는 본사 창고로 들어간다).
 */
export const ReceiptPopup = ({
  open,
  onClose,
  onSubmit,
  submitting = false,
}: ReceiptPopupProps) => {
  // 열 때마다 새로 마운트된다(Page 의 key) — 오늘 날짜와 기본 창고로 시작한다.
  // 앞서 고른 값이 남으면 다른 날짜로 등록될 수 있다
  const [receiptDate, setReceiptDate] = useState(() =>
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
