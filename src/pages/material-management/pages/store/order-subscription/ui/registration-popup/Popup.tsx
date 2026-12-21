import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { Popup } from "devextreme-react/popup";
import {
  DataGrid,
  Column,
  Selection,
  type DataGridRef,
} from "devextreme-react/data-grid";
import { Close16Icon } from "@/shared/assets/images/icons";
import { toast } from "sonner";
import { Button, ConfirmPopup, DatePicker, Select } from "@/shared";
import { useTmpDeleteMutation } from "../../api";
import {
  mapInaudTmpHistoryItem,
  useInaudTmpHistoryQuery,
} from "@/entities/inaud";
import type { RegistrationDetailsProps } from "./types";

import { POPUP_MAX_HEIGHT, POPUP_MAX_WIDTH } from "@/shared/config";
import "@/shared/assets/styles/registration-popup.scss";
import { extractApiErrorMessage } from "@/shared/lib";

const ALL = "";

/** 쓰기 응답의 성공 코드 — 테스트 서버가 돌려주는 값은 `OK` */
const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(String(code ?? "").trim().toUpperCase());

/**
 * [1600] 가입고 내역 팝업.
 *
 * 2026-07-28 에는 쓰기·조회 API 가 없어 모양만 만들어 두었다 — 표는 빈 줄 하나,
 * 건수는 `전체 123건` 이라는 글자, 조회·삭제 버튼은 아무 일도 하지 않았다.
 * 그래서 가입고를 등록해도 이 창에는 아무것도 보이지 않았다 (하산 2026-09-09).
 *
 * - 조회  `GET /inaud/tmp/history`   기간으로 부른다
 *
 * 삭제 흐름은 김연식 2026-09-14 답변대로다 — "삭제한 행을 최종적으로 삭제
 * 처리하는 API 동작이 (저장에서) 이뤄져야 한다. 표에서 수정은 이뤄지지 않는다."
 * 그래서 `삭제` 는 고른 행에 삭제 표시만 하고, 실제
 * `DELETE /inaud/tmp/{번호}/{순번}` 은 `저장` 에서 부른다. 저장하기 전에 창을
 * 닫으면 표시는 그냥 사라진다 — 잘못 눌러도 되돌릴 수 있다.
 *
 * 표는 읽기 전용이다 (같은 답변) — 편집 가능한 컬럼은 두지 않는다.
 */
export const RegistrationDetailsPopup: React.FC<RegistrationDetailsProps> = ({
  open,
  onClose,
}) => {
  // 기간은 `조회` 를 눌러야 반영된다 — 입력값과 적용값을 나눠 둔다
  const gridRef = useRef<DataGridRef>(null);
  const [fromDraft, setFromDraft] = useState("");
  const [toDraft, setToDraft] = useState("");
  const [range, setRange] = useState({ fmDt: "", toDt: "" });
  const [customer, setCustomer] = useState(ALL);
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  /** `삭제` 로 지우기로 표시한 행 — `저장` 을 눌러야 서버에서 지워진다 */
  const [markedIds, setMarkedIds] = useState<string[]>([]);
  const [confirmSave, setConfirmSave] = useState(false);

  // 열 때마다 최근 한 달로 되돌리고 바로 조회한다
  useEffect(() => {
    if (!open) return;
    const toDt = dayjs().format("YYYY-MM-DD");
    const fmDt = dayjs().subtract(1, "month").format("YYYY-MM-DD");
    setFromDraft(fmDt);
    setToDraft(toDt);
    setRange({ fmDt, toDt });
    setCustomer(ALL);
    setCheckedKeys([]);
    // 저장하지 않은 삭제 표시는 창을 닫으면 없던 일이 된다
    setMarkedIds([]);
  }, [open]);

  const historyQuery = useInaudTmpHistoryQuery(range.fmDt, range.toDt, open);
  const deleteMutation = useTmpDeleteMutation();

  const allRows = useMemo(
    () => (historyQuery.data ?? []).map(mapInaudTmpHistoryItem),
    [historyQuery.data],
  );

  /** 거래처 콤보는 조회 결과에서 만든다 — 이 창 전용 거래처 API 가 없다 */
  const customerOptions = useMemo(() => {
    const names = Array.from(
      new Set(allRows.map((r) => r.customer).filter(Boolean)),
    ).sort();
    return [
      { label: "전체", value: ALL },
      ...names.map((n) => ({ label: n, value: n })),
    ];
  }, [allRows]);

  const rows = useMemo(
    () => allRows.filter((r) => (customer ? r.customer === customer : true)),
    [allRows, customer],
  );

  const checkedRows = useMemo(
    () => rows.filter((r) => checkedKeys.includes(r.id)),
    [rows, checkedKeys],
  );

  /** 저장을 기다리는 삭제 표시 행 */
  const markedRows = useMemo(
    () => rows.filter((r) => markedIds.includes(r.id)),
    [rows, markedIds],
  );

  /** `삭제` — 서버는 건드리지 않고 고른 행에 삭제 표시만 남긴다 */
  const handleMarkForDelete = () => {
    setMarkedIds((prev) => Array.from(new Set([...prev, ...checkedKeys])));
    setCheckedKeys([]);
  };

  /** `저장` — 표시해 둔 행을 실제로 지운다. API 가 가입고번호·순번을 하나씩
      받아서 줄마다 부른다. */
  const handleSave = async () => {
    const failures: string[] = [];
    for (const row of markedRows) {
      try {
        const result = await deleteMutation.mutateAsync({
          inaudTmpNo: row.receiptNumber,
          inaudTmpSeq: row.receiptSeq,
        });
        if (!isSuccessCode(result?.rtnCd)) {
          failures.push(result?.rtnMsg || row.receiptNumber);
        }
      } catch (error) {
        failures.push(extractApiErrorMessage(error, row.receiptNumber));
      }
    }

    const total = markedRows.length;
    setConfirmSave(false);
    setCheckedKeys([]);
    setMarkedIds([]);
    historyQuery.refetch();

    if (failures.length > 0) {
      toast.error(`저장에 실패했습니다. (${failures[0]})`);
      return;
    }
    toast.success(`${total}건 삭제되었습니다`);
  };

  return (
    <Popup
      className="registartion-popup"
      visible={open}
      onHiding={onClose}
      // 열리는 애니메이션(축소 → 원래 크기)이 끝난 뒤 표 높이를 다시 잰다 — 애니메이션
      // 중에 잰 행 높이가 작게 나와, 높이가 정해진 표에 세로 스크롤이 괜히 생겼다
      onShown={() => gridRef.current?.instance().updateDimensions()}
      showTitle={false}
      hideOnOutsideClick
      // VER.3 popup.VER.3 (6543:66983) — 1523×714. 상자(r8 · 그림자 없음)는 공통 스타일의 __wrapper
      width={1523}
      height={714}
      // 화면이 작으면 둘레 24 를 남기고 줄어든다 — 표는 안에서 스크롤 (유진선 2026-10-13)
      maxWidth={POPUP_MAX_WIDTH}
      maxHeight={POPUP_MAX_HEIGHT}
      wrapperAttr={{ class: "registration-popup__wrapper" }}
    >
      <div className="registration-popup">
        <div className="registration-popup__header">
          <h4 className="registration-popup__header-title">가입고 내역</h4>
          <Close16Icon
            className="registration-popup__header-close"
            width={16}
            height={16}
            onClick={onClose}
          />
        </div>
        <div className="registration-popup__fields-wrapper">
          <span className="registration-popup__fields-label">가입고 일자</span>
          <div className="registration-popup__fields-datepickers">
            <DatePicker
              className="registration-popup__fields-datepicker"
              value={fromDraft}
              onChange={setFromDraft}
            />
            <span className="registration-popup__fields-label">~</span>
            <DatePicker
              className="registration-popup__fields-datepicker"
              value={toDraft}
              onChange={setToDraft}
            />
          </div>
          <span className="registration-popup__fields-label">거래처</span>
          <Select
            className="registration-popup__fields-select"
            data={customerOptions}
            value={customer}
            onChange={setCustomer}
            placeholder="전체"
          />
          <Button
            className="registration-popup__fields-btn"
            onClick={() => {
              setRange({ fmDt: fromDraft, toDt: toDraft });
              setCheckedKeys([]);
              // 기간을 그대로 두고 눌렀을 때도 다시 불러야 한다 — 조회 키가
              // 같으면 캐시가 그대로라 요청도, 화면 변화도 없었다
              // (하산 2026-09-09: "조회를 눌러도 아무 일도 없다")
              void historyQuery.refetch();
            }}
          >
            조회
          </Button>
          {/* 저장·삭제 — VER.3 에서는 건수 줄이 아니라 조회 줄 오른쪽 끝 (6543:67013) */}
          <div className="registration-popup__fields-actions">
            {/* 표시해 둔 삭제를 확정한다 — 표시가 없으면 할 일이 없다 */}
            <Button
              className="registration-popup__fields-action"
              disabled={markedRows.length === 0 || deleteMutation.isPending}
              onClick={() => setConfirmSave(true)}
            >
              저장
            </Button>
            <Button
              className="registration-popup__fields-action"
              disabled={checkedRows.length === 0 || deleteMutation.isPending}
              onClick={handleMarkForDelete}
            >
              삭제
            </Button>
          </div>
        </div>
        <div className="registration-popup__table">
          <div className="registration-popup__table-header">
            <p className="registration-popup__table-header-text">
              전체 {rows.length}건
            </p>
          </div>
          <div className="registration-popup__grid-wrapper">
            <DataGrid
              // 높이를 준다 — 없으면 행 높이만큼만 차지해 가로 스크롤바가 마지막 행 밑에 붙었다 (비어 있을 때만 패널을 채웠다)
              height="100%"
              ref={gridRef}
              className="registration-popup__grid"
              keyExpr={"id"}
              dataSource={rows}
              selectedRowKeys={checkedKeys}
              onSelectionChanged={(e) =>
                setCheckedKeys(e.selectedRowKeys.map(String))
              }
              showBorders
              showColumnHeaders
              showColumnLines
              showRowLines
              allowColumnResizing
              noDataText={
                historyQuery.isFetching ? "로딩 중..." : "데이터가 없습니다."
              }
              onRowPrepared={(e) => {
                if (e.rowType !== "data") return;
                // 저장 전까지는 지워질 예정이라는 표시만 남긴다
                e.rowElement.classList.toggle(
                  "row-marked-delete",
                  markedIds.includes(String(e.key)),
                );
              }}
            >
              {/* 체크는 체크박스 칸을 눌렀을 때만 — "onClick"(기본) 이면 다른 칸을 눌러도 체크가
                  바뀌고, 한 줄만 고른 동안에는 나머지 줄의 체크박스가 숨었다 (#687 과 같은 방식) */}
              <Selection mode="multiple" showCheckBoxesMode="always" />
              <Column
                caption="순번"
                dataField="turn"
                alignment="center"
                width={60}
              />
              <Column
                caption="가입고일자"
                dataField="subscriptionDate"
                alignment="center"
                minWidth={120}
              />
              <Column
                caption="가입고번호"
                dataField="stockNumber"
                alignment="center"
                minWidth={115}
              />
              <Column
                caption="거래처"
                dataField="correspondent"
                alignment="center"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                caption="품번"
                dataField="productNumber"
                alignment="center"
                minWidth={115}
              />
              <Column
                caption="품명"
                dataField="productName"
                alignment="center"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                caption="규격"
                dataField="standard"
                alignment="center"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                caption="단위"
                dataField="unit"
                alignment="center"
                minWidth={80}
              />
              <Column
                caption="발주수량"
                dataField="orderQuantity"
                alignment="center"
                dataType="number"
                minWidth={120}
                cellRender={({ value }) => (
                  <div className="custom-table-cell right">{value}</div>
                )}
              />
              <Column
                caption="가입고수량"
                dataField="subscriptionQuantity"
                alignment="center"
                dataType="number"
                minWidth={120}
                cellRender={({ value }) => (
                  <div className="custom-table-cell right">{value}</div>
                )}
              />
              <Column
                caption="잔량"
                dataField="remainingQuantity"
                alignment="center"
                dataType="number"
                minWidth={120}
                cellRender={({ value }) => (
                  <div className="custom-table-cell right">{value}</div>
                )}
              />
              <Column
                caption="단가"
                dataField="unitPrice"
                alignment="center"
                dataType="number"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell right">{value}</div>
                )}
              />
              <Column
                caption="금액"
                dataField="amount"
                alignment="center"
                dataType="number"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell right">{value}</div>
                )}
              />
              <Column
                caption="창고"
                dataField="storage"
                alignment="center"
                minWidth={115}
              />
              <Column
                caption="발주번호/순번"
                dataField="seqNumber"
                alignment="center"
                width={125}
              />
              <Column
                caption="비고"
                dataField="note"
                alignment="center"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
            </DataGrid>
          </div>
        </div>
        {/* 확인/취소가 똑같이 창만 닫고 있어 `닫기` 하나로 합쳤다
            (김연식 2026-09-14) */}
        <div className="registration-popup__footer">
          <Button
            className="registration-popup__footer-btn"
            onClick={onClose}
          >
            닫기
          </Button>
        </div>
      </div>

      {/* 되돌릴 수 없는 쪽은 삭제 표시가 아니라 저장이라 확인은 여기서 받는다 */}
      {confirmSave && (
        <ConfirmPopup
          isOpen
          btnCount="double"
          text={`삭제 표시한 ${markedRows.length}건을 삭제합니다. 저장하시겠습니까?`}
          okText="저장"
          cancelText="취소"
          confirmDisabled={deleteMutation.isPending}
          cancelDisabled={deleteMutation.isPending}
          onConfirm={handleSave}
          onCancel={() => setConfirmSave(false)}
        />
      )}
    </Popup>
  );
};
