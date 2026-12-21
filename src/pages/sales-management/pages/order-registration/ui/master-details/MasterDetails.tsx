import {
  Button,
  ConfirmPopup,
  PanelHeader,
  ResizableLayout,
  SelectPrompt,
} from "@/shared/ui";
import { toast } from "sonner";
import { OrderRegistrationForm } from "@/features/order-registration/ui/form/Form";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { FormikProps } from "formik";
import { useRegisterRibbon } from "@/features/ribbon";
import {
  OrderRegistrationTable,
  type OrderRegistrationTableHandle,
} from "../order-registration-table/OrderRegistrationTable";
import "./styles.scss";
import type { MasterListRowItem } from "../../model/types";
import type { OrderRegistryEntries } from "@/features/order-registration/model";
import {
  DEFAULT_SL_AREA_CD,
  useSlDtlListQuery,
  useUpdateSlMstMutation,
  useInsertSlMstMutation,
} from "../../api";
import type { PageMode } from "../../Page";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { extractApiErrorMessage, focusFormField } from "@/shared/lib";
import { isAxiosError } from "axios";

type MasterDetailsProps = {
  selectedRow: MasterListRowItem | null;
  mode: PageMode;
  onModeChange: Dispatch<SetStateAction<PageMode>>;
  onCancel: () => void;
  /** 새 수주 등록 후 — 등록된 수주 번호 */
  onSaved?: (slRlseNo: string | null) => void;
  /** 마스터 추가 (리본 추가 버튼) — Page 가 소유한 핸들러 */
  onAdd: () => void;
};

/**
 * 상세 정보 패널의 처음 높이 — 표 폼이 스크롤 없이 다 보이는 높이.
 * 잰 값: 패널 선 1 + 헤더 31 + 그룹 줄 28 × 2 + 행 36 × 5 + 패널 선 1 = 269,
 * 스플리터 칸은 그보다 2 크게 잡아야 폼에 스크롤이 생기지 않는다
 */
const ORDER_FORM_PANEL_HEIGHT = 271;

export const MasterDetails = ({
  selectedRow,
  mode,
  onModeChange,
  onCancel,
  onSaved,
  onAdd,
}: MasterDetailsProps) => {
  const formRef = useRef<FormikProps<OrderRegistryEntries>>(null);
  const tableRef = useRef<OrderRegistrationTableHandle>(null);
  /** 상세 정보 폼 패널 — 추가·저장 뒤 커서를 둘 칸을 여기서 찾는다 */
  const panelRef = useRef<HTMLDivElement>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [detailDirty, setDetailDirty] = useState(false);
  // 리본 `행삭제` 활성화 판단 — 디테일 리스트에서 선택된 행이 있는지
  const [detailHasSelection, setDetailHasSelection] = useState(false);
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const hasPendingChanges = formDirty || detailDirty;
  // 마스터를 고르거나 추가를 누르기 전에는 폼 대신 안내 문구를 보여준다
  const isEditing = mode === "create" || !!selectedRow;

  useUnsavedChangesRegistration(hasPendingChanges);

  const handleCancelClick = () => {
    if (hasPendingChanges) {
      setIsConfirmOpen(true);
    } else {
      onCancel();
    }
  };

  const dtlQuery = useSlDtlListQuery(selectedRow?.slRlseNo ?? null);
  const updateMutation = useUpdateSlMstMutation();
  const insertMutation = useInsertSlMstMutation();

  /**
   * 폼 값 — 새 수주면 오늘 날짜로 시작하고, 아니면 고른 수주로 채운다.
   * 예전에는 effect 에서 `formRef.resetForm` 으로 채웠는데, 폼이 스플리터
   * (ResizableLayout) 안에서 크기를 잰 뒤에야 마운트되면서 그때는 아직 ref 가
   * 없어 폼이 빈 채로 남았다 — 그래서 값을 폼에 직접 넘긴다.
   */
  const formValues = useMemo<OrderRegistryEntries>(() => {
    if (mode === "create") {
      const today = new Date().toISOString().split("T")[0];
      return {
        address: "",
        customer: "",
        dueDate: today,
        email: "",
        note: "",
        orderNumber: "",
        orderReceiptDate: today,
        phoneNumber: "",
        workplace: DEFAULT_SL_AREA_CD,
      };
    }
    return {
      orderNumber: selectedRow?.slRlseNo ?? "",
      workplace: selectedRow?.workplace ?? "",
      orderReceiptDate: selectedRow?.orderReceiptDate ?? "",
      dueDate: selectedRow?.dueDate ?? "",
      customer: selectedRow?.coCd ?? "",
      address: selectedRow?.address ?? "",
      phoneNumber: selectedRow?.phoneNumber ?? "",
      email: selectedRow?.email ?? "",
      note: selectedRow?.note ?? "",
    };
  }, [mode, selectedRow]);

  useEffect(() => {
    setShowRequiredErrors(false);
  }, [mode, selectedRow]);

  const handleMasterSubmit = useCallback(
    async (values: OrderRegistryEntries) => {
      const toDateStr = (v: unknown): string =>
        v instanceof Date
          ? v.toISOString().slice(0, 10)
          : String(v ?? "").split("T")[0];

      const body = {
        sl_area_cd: values.workplace || DEFAULT_SL_AREA_CD,
        sl_rlse_dt: toDateStr(values.orderReceiptDate),
        sl_co_cd: values.customer || "",
        due_dt: toDateStr(values.dueDate),
        sl_rmk: values.note || undefined,
      };

      if (mode === "create") {
        if (!body.sl_co_cd || !body.sl_rlse_dt || !body.due_dt) {
          setShowRequiredErrors(true);
          toast.warning("필수 항목을 입력해주세요");
          // 빨갛게 표시된 첫 칸에 커서를 둔다 (10-07 Q4)
          focusFormField(() => panelRef.current, { invalid: true });
          return;
        }
        setShowRequiredErrors(false);
        let res;
        try {
          res = await insertMutation.mutateAsync(body);
        } catch (error) {
          // 등록이 안 되면 폼 · 물품 내역은 그대로 둔다 — 고쳐서 다시 저장할 수 있게
          toast.error(
            error instanceof Error && !isAxiosError(error)
              ? error.message
              : extractApiErrorMessage(error, "수주를 등록하지 못했습니다."),
          );
          return;
        }
        const newSlRlseNo = res?.sl_rlse_no;
        if (newSlRlseNo) {
          await tableRef.current?.flushPendingChanges(newSlRlseNo);
        }
        formRef.current?.resetForm({ values });
        setFormDirty(false);
        setDetailDirty(false);
        onModeChange("view");
        onSaved?.(newSlRlseNo ?? null);
      } else if (selectedRow?.slRlseNo) {
        await updateMutation.mutateAsync({
          slRlseNo: selectedRow.slRlseNo,
          body,
        });
        await tableRef.current?.flushPendingChanges(selectedRow.slRlseNo);
        formRef.current?.resetForm({ values });
        setFormDirty(false);
        setDetailDirty(false);
        setShowRequiredErrors(false);
        onModeChange("view");
      }
    },
    [
      mode,
      selectedRow,
      onModeChange,
      onSaved,
      updateMutation,
      insertMutation,
      tableRef,
    ],
  );

  // VER.3: 추가(Master)/저장을 공통 리본으로 이전. 취소는 편집 컨텍스트 버튼이라 패널에 유지.
  // 유진선 2026-08-08: 수주등록 물품 내역은 디테일 항목이라 추가/삭제가
  // 리본의 행추가/행삭제가 된다. 저장은 항상 맨 오른쪽.
  const canSave = (mode === "create" || !!selectedRow) && hasPendingChanges;
  useRegisterRibbon([
    {
      key: "add",
      onClick: () => {
        onAdd();
        // 수주번호는 서버가 매기고 일자는 오늘로 차 있다 — 매출처부터 고른다
        focusFormField(() => panelRef.current, { selector: ".co-select-box" });
      },
    },
    {
      key: "rowAdd",
      onClick: () => tableRef.current?.addRow(),
      disabled: mode !== "create" && !selectedRow,
    },
    {
      key: "rowDelete",
      onClick: () => tableRef.current?.deleteRow(),
      disabled: !detailHasSelection,
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      onClick: () => void formRef.current?.submitForm(),
      disabled:
        !canSave || insertMutation.isPending || updateMutation.isPending,
    },
  ]);

  // VER.3 패널 헤더(높이 32) — 예전에는 22px 제목 + 고정 문구 `김사원` 줄 +
  // 패널 여백 16 이라 폼 위로 70px 가 넘게 비었다 (D3). 취소는 공지사항
  // 상세처럼 헤더 오른쪽 작은 버튼으로 둔다
  const header = (
    <PanelHeader title="상세정보">
      {(mode === "create" || selectedRow) && (
        <Button
          className="master-details__cancel-btn"
          onClick={handleCancelClick}
        >
          취소
        </Button>
      )}
    </PanelHeader>
  );

  return (
    <div className="master-details">
      {/* 2차 테스트: 상세 정보와 수주물품내역은 서로 다른 패널(그리드)이다.
          위 패널 = 상세 정보 제목 + 폼, 아래 패널 = 물품 내역, 사이는
          스플리터로 높이를 나눈다 (좌 마스터 · 우상 폼 · 우하 표 3분할) */}
      {isEditing ? (
        // 위 패널은 처음에 표 폼 높이만큼 연다 (D3). 예전 비율 0.6 은 폼 아래를
        // 비워 두고 물품 내역을 좁혔다. 남는 높이는 물품 내역이 쓴다
        <ResizableLayout
          axis="y"
          initialFirstSize={ORDER_FORM_PANEL_HEIGHT}
          minFirstSize={240}
          minSecondSize={180}
          first={
            <div className="master-details__panel panel" ref={panelRef}>
              {header}
              <OrderRegistrationForm
                formRef={formRef}
                initialValues={formValues}
                onSubmit={handleMasterSubmit}
                onDirtyChange={setFormDirty}
                showRequiredErrors={showRequiredErrors}
              />
            </div>
          }
          second={
            <OrderRegistrationTable
              ref={tableRef}
              data={dtlQuery.data ?? []}
              resetKey={selectedRow?.slRlseNo ?? null}
              createdAt={selectedRow?.creDt}
              updatedAt={selectedRow?.updDt}
              onDirtyChange={setDetailDirty}
              onSelectionChange={setDetailHasSelection}
            />
          }
        />
      ) : (
        // 선택 전에는 빈 입력폼 대신 안내 문구 (유진선 2026-08-08)
        <div className="master-details__panel panel">
          {header}
          <SelectPrompt />
        </div>
      )}
      <ConfirmPopup
        isOpen={isConfirmOpen}
        text="저장되지 않은 정보가 있습니다. 취소하시겠습니까?"
        btnCount="double"
        okText="확인"
        cancelText="취소"
        onConfirm={() => {
          setIsConfirmOpen(false);
          // 같은 수주를 보던 중이면 onCancel 이 선택을 바꾸지 않아 폼도
          // 물품 내역도 다시 그려지지 않았다 — 편집한 값이 그대로 남고
          // `저장되지 않은 정보` 상태도 풀리지 않았다 (2026-10-09). 여기서 직접 되돌린다
          formRef.current?.resetForm({ values: formValues });
          tableRef.current?.discardChanges();
          onCancel();
        }}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </div>
  );
};
