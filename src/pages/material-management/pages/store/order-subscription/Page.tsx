import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { ResizableLayout } from "@/shared";
import { useRegisterRibbon } from "@/features/ribbon";
import { OrderingInformation } from "./ui/ordering-iformation/OrderingInformation";
import { PurchasersList } from "./ui/purchasers-list/Table";
import { RegistrationDetailsPopup } from "./ui/registration-popup/Popup";
import { ReceiptPopup } from "./ui/receipt-popup/ReceiptPopup";
import { useTmpInsertMutation } from "./api";
import { inaudKeys } from "@/entities/inaud";
import type { OrderInfoRow, PurchasersListRow } from "./model/types";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** 다른 화면과 동일하게 본사 기준 (스웨거 예시도 001) */
const AREA_CD = "001";

/** 쓰기 응답의 성공 코드 — 테스트 서버가 돌려주는 값은 `OK` */
const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(String(code ?? "").trim().toUpperCase());

export const OrderSubscription = () => {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const filterValues = useFilter((s) => s.values);
  const fmDt = String(filterValues.start ?? "");
  const toDt = String(filterValues.end ?? "");
  const [searchText, setSearchText] = useState("");
  const [selectedRow, setSelectedRow] = useTabState<PurchasersListRow | null>(
    "selectedRow",
    null,
  );
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  const [checkedRows, setCheckedRows] = useState<OrderInfoRow[]>([]);

  const queryClient = useQueryClient();
  const insertMutation = useTmpInsertMutation();

  /**
   * 팝업의 `입고` — 체크한 발주 품목을 가입고로 등록한다.
   * `POST /inaud/tmp` 는 한 번에 한 줄만 받으므로 줄마다 부르고, 끝나면
   * 몇 건이 들어갔는지 알려 준다. 한 줄이라도 실패하면 그 메시지를 보여 준다.
   */
  const handleReceipt = async ({
    inaudDt,
    locCd,
  }: {
    inaudDt: string;
    locCd: string;
  }) => {
    const coCd = selectedRow?.id ?? "";
    if (!coCd || checkedRows.length === 0) return;

    const failures: string[] = [];
    for (const row of checkedRows) {
      try {
        const result = await insertMutation.mutateAsync({
          areaCd: AREA_CD,
          inaudDt,
          purOrdNo: row.purOrdNo,
          purOrdSeq: row.purOrdSeq,
          coCd,
          locCd,
          itmCd: row.productNumber,
          // 잔량만큼 받는 것이 기본이고, 표에서 고친 입고수량·단가·비고가 간다
          itmQty: row.quantityReceived,
          purInQty: row.quantityReceived,
          itmRmk: row.note || null,
          coUtPrc: row.unitPrice,
        });
        if (!isSuccessCode(result?.rtnCd)) {
          failures.push(result?.rtnMsg || `${row.productNumber}`);
        }
      } catch (error) {
        failures.push(extractApiErrorMessage(error, row.productNumber));
      }
    }

    setReceiptOpen(false);
    setCheckedKeys([]);
    setCheckedRows([]);
    // 잔량이 줄어 목록이 달라진다
    queryClient.invalidateQueries({ queryKey: ["order-subscription"] });
    queryClient.invalidateQueries({ queryKey: inaudKeys.tmpHistoryAll() });

    if (failures.length > 0) {
      toast.error(`가입고 등록에 실패했습니다. (${failures[0]})`);
      return;
    }
    toast.success(`${checkedRows.length}건 가입고되었습니다`);
  };

  // VER.3 [1600] — 화면 고유 버튼 2종이 왼쪽 그룹, 인쇄가 오른쪽 그룹
  // (Figma 6227:67412). 가입고 내역은 기존 팝업을 그대로 열고,
  // 입고는 발주 정보 헤더에 있던 입고일자·창고 입력을 팝업으로 옮긴 것이다.
  // 입고는 체크한 발주 품목을 `POST /inaud/tmp` 로 가입고 등록한다
  // (2026-07-28 에는 이 API 가 없어 팝업만 열어 두었다).
  useRegisterRibbon([
    {
      key: "custom",
      id: "receipt-history",
      // 줄바꿈 위치는 Figma 시안 그대로 (가입고 / 내역)
      label: "가입고\n내역",
      onClick: () => setHistoryOpen(true),
    },
    {
      key: "custom",
      id: "receipt",
      label: "입고",
      disabled: insertMutation.isPending,
      onClick: () => {
        // 등록 대상이 없으면 팝업을 열어도 할 일이 없다
        if (checkedRows.length === 0) {
          toast.info("발주 품목을 선택해 주세요.");
          return;
        }
        // 입고수량은 표에서 고칠 수 있다 — 0 으로는 가입고할 수 없다
        if (checkedRows.some((row) => !(Number(row.quantityReceived) > 0))) {
          toast.warning("입고수량을 입력해 주세요.");
          return;
        }
        setReceiptOpen(true);
      },
    },
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout order-subscription-page">
      {/* [1600] 2026-08-20: 리본 명칭 — 작성일자 > 발주일자 */}
      <FilterGroup
        mainLabel="발주일자"
        onSearchChange={(value) => setSearchText(value)}
      />
      <main className="page-wrapper container">
        {/* VER.3 D-2: 목록/상세 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          first={
            <PurchasersList
              fmDt={fmDt}
              toDt={toDt}
              searchText={searchText}
              selectedRowKey={selectedRow?.id ?? null}
              onRowSelect={(row) => {
                setSelectedRow(row);
                // 거래처가 바뀌면 앞서 체크한 발주 품목은 그 거래처의 것이 아니다
                setCheckedKeys([]);
                setCheckedRows([]);
              }}
            />
          }
          second={
            <OrderingInformation
              coNo={selectedRow?.id ?? null}
              fmDt={fmDt}
              toDt={toDt}
              selectedRowKeys={checkedKeys}
              onSelectionChange={(keys, rows) => {
                setCheckedKeys(keys);
                setCheckedRows(rows);
              }}
            />
          }
          // 2차 테스트 "마스터 너무 넓음": 매입처 목록은 두 컬럼뿐이라 발주 정보
          // 목록에 자리를 더 준다 — 품목마스터관리·거래처관리와 같은 0.25
          initialRatio={0.25}
          minFirstSize={320}
          minSecondSize={480}
        />
      </main>

      <RegistrationDetailsPopup
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
      />
      <ReceiptPopup
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        onSubmit={handleReceipt}
        submitting={insertMutation.isPending}
      />
    </div>
  );
};
