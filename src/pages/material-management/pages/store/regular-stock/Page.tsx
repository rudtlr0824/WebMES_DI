import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { ResizableLayout } from "@/shared";
import { useRegisterRibbon } from "@/features/ribbon";
import { PurchasersList } from "./ui/purchasers-list/Table";
import { OrderingInformation } from "./ui/ordering-iformation/OrderingInformation";
import { RegistrationDetailsPopup } from "./ui/registration-popup/Popup";
import { ReceiptPopup } from "./ui/receipt-popup/ReceiptPopup";
import { useRguInsertMutation } from "./api";
import type { OrderInfoRow, PurchasersListRow } from "./model/types";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** 쓰기 응답의 성공 코드 — 테스트 서버가 돌려주는 값은 `OK` */
const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(
    String(code ?? "")
      .trim()
      .toUpperCase(),
  );

export const RegularStock = () => {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);

  // 조회 조건은 `검색` 을 눌러야 스토어에 반영된다 — 날짜를 고르는 것만으로는
  // 목록을 다시 부르지 않는다 (하산 2026-08-22).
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
  const insertMutation = useRguInsertMutation();

  /**
   * 팝업의 `입고` — 체크한 발주 품목(검사가 끝난 가입고)을 정입고로 올린다.
   * 가입고와 같은 흐름이다: 올린 줄은 이 목록에서 빠지고 `정입고 내역` 에
   * 나타나며, 내역에서 지우면 다시 이 목록으로 돌아온다.
   * 2026-07-28 에는 API 가 없어 팝업만 닫혔다 — 등록이 전혀 되지 않았다.
   * `POST /inaud/rgu` 는 한 번에 한 줄만 받으므로 줄마다 부른다.
   */
  const handleReceipt = async ({
    inaudDt,
    locCd,
  }: {
    inaudDt: string;
    locCd: string;
  }) => {
    const coNo = selectedRow?.id ?? "";
    if (!coNo || checkedRows.length === 0) return;

    const failures: string[] = [];
    for (const row of checkedRows) {
      const qty = Number(row.quantityReceived);
      const price = Number(row.unitPrice);
      try {
        const result = await insertMutation.mutateAsync({
          inaudDt,
          coNo,
          locCd,
          itmCd: row.productNumber,
          inaudQty: qty,
          inaudPrc: price,
          inaudAmt: qty * price,
          inaudRmk: row.note || null,
          ordNo: row.purOrdNo,
          ordSeq: row.purOrdSeq,
          prvOrdNo: row.inaudTmpNo,
          prvOrdSeq: Number(row.inaudTmpSeq),
        });
        if (!isSuccessCode(result?.rtnCd)) {
          failures.push(result?.rtnMsg || row.productNumber);
        }
      } catch (error) {
        failures.push(extractApiErrorMessage(error, row.productNumber));
      }
    }

    setReceiptOpen(false);
    setCheckedKeys([]);
    setCheckedRows([]);
    // 잔량이 줄어 목록·내역이 달라진다
    void queryClient.invalidateQueries({ queryKey: ["regular-stock"] });

    if (failures.length > 0) {
      toast.error(`정입고 등록에 실패했습니다. (${failures[0]})`);
      return;
    }
    toast.success(`${checkedRows.length}건 정입고되었습니다`);
  };

  // VER.3 [1601] — [1600] 가입고와 같은 구성 (디자이너 2026-07-28:
  // "다른 입고 화면도 참고하여 작업 부탁드립니다").
  // 화면 고유 버튼 2종이 왼쪽 그룹, 인쇄가 오른쪽 그룹.
  useRegisterRibbon([
    {
      key: "custom",
      id: "stock-history",
      label: "정입고\n내역",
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
        // 입고수량은 표에서 고칠 수 있다 — 0 이나 잔량 초과로는 올릴 수 없다
        if (checkedRows.some((row) => !(Number(row.quantityReceived) > 0))) {
          toast.warning("입고수량을 입력해 주세요.");
          return;
        }
        if (
          checkedRows.some(
            (row) => Number(row.quantityReceived) > Number(row.remainingAmount),
          )
        ) {
          toast.warning("입고수량이 잔량보다 많습니다.");
          return;
        }
        setReceiptOpen(true);
      },
    },
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout regular-stock-page">
      {/* [1601] 2026-08-20: 상단 리본 명칭 — 작성일자 > 발주일자 */}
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
                // 거래처가 바뀌면 앞서 체크한 품목은 그 거래처의 것이 아니다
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
          // [1600] 품목 가입고와 같은 0.25 — 매입처 목록은 두 컬럼뿐이라 발주 정보에
          // 자리를 더 준다 (2-test "마스터 너무 넓음", 2026-10-16 결정)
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
        // 열 때마다 새로 마운트해 오늘 날짜·기본 창고로 시작한다
        key={receiptOpen ? "open" : "closed"}
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        onSubmit={handleReceipt}
        submitting={insertMutation.isPending}
      />
    </div>
  );
};
