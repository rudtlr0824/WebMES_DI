import { useEffect, useMemo, useRef, useState } from "react";
import { ConfirmPopup, PanelHeader, toCodeOptions } from "@/shared";
import { Input, Select } from "@/shared";
import {
  Formik,
  Field,
  Form,
  useFormikContext,
  type FieldProps,
  type FormikHelpers,
} from "formik";
import { DateBox } from "devextreme-react";
import "./styles.scss";
import type { FormValues } from "../model/types";
import { validationSchema } from "../model/schema";
import { useSysCodeByClass } from "@/entities/sys-code";
import { isSysUserGroup, useSysUserList } from "@/entities/sys-user";
import { useItemDetail } from "@/entities/item";
import { useEqListQuery } from "@/pages/basic-code-management/pages/equipment-code/api";
import { useMoldListQuery } from "@/pages/basic-code-management/pages/mold-code-management/api";
import type { ManJbPerformanceHistory, ManJbRoute } from "@/entities/man-jb";
import {
  useDeleteManJbMutation,
  useInsertManJbMutation,
  useUpdateManJbMutation,
} from "@/entities/man-jb";
import lockIcon from "@/shared/assets/images/icons/lock.svg";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { extractApiErrorMessage, focusFormField } from "@/shared/lib";

type PopupType =
  | "none"
  | "delete-confirm"
  | "delete-done"
  | "delete-error"
  | "save-done"
  | "save-error"
  | "no-route";

/**
 * 실적 추가 · 삭제 · 저장 — VER.3 [1402] 에는 패널 안 버튼이 없고 리본의
 * 행추가 · 행삭제 · 저장이 맡는다 (Figma 6128:61413). 폼이 동작을 올려 주면
 * 화면이 리본에 연결한다.
 */
export type PerformanceEntryActions = {
  /** 새 실적 — 폼을 비우고 시작시간을 지금으로 */
  add: () => void;
  /** 고른 실적 삭제 (확인 팝업을 거친다) */
  remove: () => void;
  /** 폼 저장 (새 실적이면 등록) */
  save: () => void;
  canAdd: boolean;
  canDelete: boolean;
  /** 고친 값이 있을 때만 — 리본 저장이 투입자재 저장과 함께 쓰므로 빈 폼은 저장하지 않는다 */
  canSave: boolean;
};

export type PerformanceEntryFormProps = {
  selectedRecord: ManJbPerformanceHistory | null;
  selectedRoute: ManJbRoute | null;
  onRecordCleared: () => void;
  /**
   * 새 실적을 저장했다 — 서버가 매긴 실적 번호(procLotNo). 화면이 그 실적을
   * 이력에서 골라 폼을 수정 모드로 바꾼다
   */
  onRecordSaved?: (procLotNo: string) => void;
  /** 바코드로 작지를 불러오기 전에는 입력을 막는다 (2-test) */
  disabled?: boolean;
  /** 리본에 붙일 추가 · 삭제 · 저장 동작 */
  onActionsChange?: (actions: PerformanceEntryActions | null) => void;
};

const DEFAULT_INITIAL_VALUES: FormValues = {
  productName: "",
  workspace: "",
  worker: "",
  equipment: "",
  mold: "",
  quantity: "",
  startTime: "",
  endTime: "",
  remark: "",
};

const toDatetimeLocal = (dt: string): string =>
  dt ? dt.replace(" ", "T").slice(0, 16) : "";

const datetimeLocalToDate = (value: string): Date | null =>
  value ? new Date(value) : null;

const dateToDatetimeLocal = (date: Date | null): string => {
  if (!date) return "";

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** 추가할 때 시작시간 기본값 — 누른 시각 (2-test) */
const nowDatetimeLocal = (): string => dateToDatetimeLocal(new Date());

const recordToFormValues = (record: ManJbPerformanceHistory): FormValues => ({
  productName: record.itmNm,
  workspace: record.locCd,
  worker: record.makeUsrId,
  equipment: record.eqNo,
  mold: record.moldNo,
  quantity: String(record.itmQty),
  startTime: toDatetimeLocal(record.makeDt),
  endTime: toDatetimeLocal(record.makeEndDt),
  remark: record.n2ndRoutRmk ?? "",
});

/** 새 실적은 제품명을 서버가 채우므로(작지의 품목) 그 칸은 검사하지 않는다 */
const newRecordValidationSchema = validationSchema.omit(["productName"]);

/** 폼 값 → `PUT /man/jb/update` 의 실적 칸 */
const toUpdateFields = (values: FormValues) => ({
  makeDt: values.startTime.replace("T", " "),
  makeEndDt: values.endTime.replace("T", " "),
  makeUsrId: values.worker,
  itmQty: Number(values.quantity),
  eqNo: values.equipment,
  moldNo: values.mold,
  n2ndRoutRmk: values.remark,
  locCd: values.workspace,
});

/** 새 실적의 제품명 — 품목명이 늦게 와도 이미 적은 값은 건드리지 않고 그 칸만 채운다 */
const NewRecordProductNameBridge = ({ productName }: { productName: string }) => {
  const { values, setFieldValue } = useFormikContext<FormValues>();
  useEffect(() => {
    if (values.productName !== productName) {
      void setFieldValue("productName", productName, false);
    }
  }, [productName, values.productName, setFieldValue]);
  return null;
};

/** Formik 바깥(리본)에서 저장을 누를 수 있게 submitForm 을 꺼내 둔다 */
const FormikSubmitBridge = ({
  submitRef,
}: {
  submitRef: { current: () => void };
}) => {
  const { submitForm } = useFormikContext<FormValues>();
  submitRef.current = () => void submitForm();
  return null;
};

const FormikDirtyBridge = ({
  onDirtyChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
}) => {
  // 제품명은 화면이 채우는 값이라(새 실적은 작지 품목명) 사용자가 고친 것으로
  // 보지 않는다 — 그대로 dirty 를 쓰면 새 실적을 고르기만 해도 리본 저장이
  // 켜지고, 누르면 빈 폼을 저장하려다 필수값 오류가 났다
  const { values, initialValues } = useFormikContext<FormValues>();
  const dirty = (Object.keys(values) as (keyof FormValues)[]).some(
    (key) => key !== "productName" && values[key] !== initialValues[key],
  );
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  return null;
};

export const PerformanceEntryForm = ({
  selectedRecord,
  selectedRoute,
  onRecordCleared,
  onRecordSaved,
  disabled = false,
  onActionsChange,
}: PerformanceEntryFormProps) => {
  const { data: workshops } = useSysCodeByClass("L-999");
  const { data: sysUsers } = useSysUserList();
  const { data: eqList } = useEqListQuery();
  const { data: moldList } = useMoldListQuery();

  const insertMutation = useInsertManJbMutation();
  const updateMutation = useUpdateManJbMutation();
  const deleteMutation = useDeleteManJbMutation();

  const [popup, setPopup] = useState<PopupType>("none");
  /** 저장·삭제 실패 팝업 문구 — 서버가 준 사유(detail)가 있으면 그것을 보여 준다 */
  const [errorMessage, setErrorMessage] = useState("");
  const [formDirty, setFormDirty] = useState(false);

  useUnsavedChangesRegistration(formDirty && Boolean(selectedRecord));

  /*
   * 2-test "제품명 들어오지 않고있음": 새 실적은 아직 행이 없어 제품명이 비어
   * 있었다. 제품명은 작지의 품목이다 — 공정 행의 routItmCd 는
   * `{routCd}-{itmCd}` 이므로 품목코드를 떼어 품목명을 불러온다.
   */
  const routeItmCd =
    selectedRoute?.routItmCd?.startsWith(`${selectedRoute.routCd}-`)
      ? selectedRoute.routItmCd.slice(selectedRoute.routCd.length + 1)
      : "";
  const { data: routeItem } = useItemDetail(selectedRecord ? "" : routeItmCd);
  const newRecordProductName = routeItem?.itmNm ?? "";

  // 추가를 누를 때마다 새로 그린다 — 이미 빈 폼이어도 시작시간이 그 시각으로 바뀐다
  const [addedAt, setAddedAt] = useState(0);

  const formInitialValues = useMemo<FormValues>(
    () =>
      selectedRecord
        ? recordToFormValues(selectedRecord)
        : { ...DEFAULT_INITIAL_VALUES, startTime: nowDatetimeLocal() },
    // addedAt 은 값을 쓰지 않고 다시 계산하는 신호로만 쓴다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedRecord, addedAt],
  );

  const handleSubmit = async (
    values: FormValues,
    { resetForm }: FormikHelpers<FormValues>,
  ) => {
    if (selectedRecord) {
      try {
        await updateMutation.mutateAsync({
          prodOrdNo: selectedRecord.prodOrdNo,
          procLotNo: selectedRecord.procLotNo,
          prodOrdSeq: selectedRecord.prodOrdSeq,
          ...toUpdateFields(values),
          clzFlg: selectedRecord.clzFlg,
        });
        resetForm({ values });
        setFormDirty(false);
        setPopup("save-done");
      } catch (error) {
        setErrorMessage(extractApiErrorMessage(error, "저장에 실패했습니다."));
        setPopup("save-error");
      }
    } else {
      if (!selectedRoute) {
        setPopup("no-route");
        return;
      }
      /*
       * 새 실적은 insert 한 번으로 저장한다 (B2, 2026-10-09 백엔드).
       * 예전(#367)에는 `POST /man/jb/insert` 가 작지번호·공정품목만 받아 빈
       * 실적을 만들고 응답에 새 실적 키도 없어서, 저장 전후 실적 목록을 비교해
       * 새 행을 찾은 뒤 `PUT /man/jb/update` 로 폼 값을 채웠다 (요청 4번).
       * 이제 insert 가 폼 값을 함께 받고 새 실적 번호(`data.procLotNo`)를 준다.
       */
      try {
        const inserted = await insertMutation.mutateAsync({
          prodOrdNo: selectedRoute.prodOrdNo,
          routItmCd: selectedRoute.routItmCd,
          ...toUpdateFields(values),
        });
        if (inserted.rtnCd && inserted.rtnCd !== "OK") {
          throw new Error(inserted.rtnMsg || "저장에 실패했습니다.");
        }
        resetForm({ values });
        setFormDirty(false);
        setPopup("save-done");
        // 저장한 실적을 이력에서 골라 수정 모드로 연다. 그대로 새 실적 폼에
        // 두면 값을 고쳐 다시 저장할 때 같은 실적이 하나 더 생겼다
        const procLotNo = inserted.data?.procLotNo;
        if (procLotNo) onRecordSaved?.(procLotNo);
      } catch (error) {
        setErrorMessage(extractApiErrorMessage(error, "저장에 실패했습니다."));
        setPopup("save-error");
      }
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!selectedRecord) return;
    try {
      await deleteMutation.mutateAsync({
        procLotNo: selectedRecord.procLotNo,
        routItmCd: selectedRecord.routItmCd,
      });
      onRecordCleared();
      setPopup("delete-done");
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error, "삭제에 실패했습니다."));
      setPopup("delete-error");
    }
  };

  const isSaving = insertMutation.isPending || updateMutation.isPending;
  const isDeleting = deleteMutation.isPending;

  const submitRef = useRef<() => void>(() => {});
  const formRootRef = useRef<HTMLElement>(null);
  const onRecordClearedRef = useRef(onRecordCleared);
  onRecordClearedRef.current = onRecordCleared;
  const canAdd = !disabled;
  const canDelete = !disabled && Boolean(selectedRecord) && !isDeleting;
  const canSave = !disabled && !isSaving && formDirty;
  useEffect(() => {
    onActionsChange?.({
      add: () => {
        setAddedAt(Date.now());
        onRecordClearedRef.current();
        // 비운 폼의 첫 입력 칸에 커서를 둔다 (10-07 Q4)
        focusFormField(() => formRootRef.current);
      },
      remove: () => setPopup("delete-confirm"),
      save: () => {
        submitRef.current();
        // 검증에 걸리면 빨갛게 표시된 첫 칸으로 간다 — 통과하면 표시가 없어
        // 아무 일도 하지 않는다
        focusFormField(() => formRootRef.current, { invalid: true });
      },
      canAdd,
      canDelete,
      canSave,
    });
  }, [onActionsChange, canAdd, canDelete, canSave]);
  useEffect(() => () => onActionsChange?.(null), [onActionsChange]);

  return (
    <section className="entry-form panel" ref={formRootRef}>
      <Formik
        initialValues={formInitialValues}
        onSubmit={handleSubmit}
        validationSchema={
          selectedRecord ? validationSchema : newRecordValidationSchema
        }
        validateOnBlur
        validateOnChange
        enableReinitialize
      >
        {({ values, initialValues, submitCount }) => {
          const fieldClass = (
            name: keyof FormValues,
            required = false,
          ) =>
            // 제품명은 읽기 전용 — 화면이 채운 값이라 "수정됨"으로 칠하지 않는다
            (name !== "productName" && values[name] !== initialValues[name]
              ? " field-state--edited"
              : "") +
            (required &&
            submitCount > 0 &&
            !String(values[name] ?? "").trim()
              ? " field-state--required-error"
              : "");

          return (
          <>
          <FormikDirtyBridge onDirtyChange={setFormDirty} />
          <FormikSubmitBridge submitRef={submitRef} />
          {!selectedRecord && (
            <NewRecordProductNameBridge productName={newRecordProductName} />
          )}
          <Form className="entry-form__body">
          {/* VER.3 [1402]: 리스트 헤더와 같은 32px 헤더 — 추가·삭제·저장은 리본으로 */}
          <PanelHeader title="실적등록" />
          <div className="entry-form__grid">
            <label className="entry-form__field">
              <span className="entry-form__label">제품명</span>
              <div className="entry-form__readonly-control">
                <Field name="productName">
                  {({ field, meta }: FieldProps) => (
                    <Input
                      className={`entry-form__input entry-form__input--readonly custom-input__shadow${fieldClass("productName", true)}`}
                      error={Boolean(meta.touched && meta.error)}
                      disabled
                      {...field}
                    />
                  )}
                </Field>
                <img
                  className="entry-form__lock-icon"
                  src={lockIcon}
                  alt=""
                  aria-hidden
                />
              </div>
            </label>
            <label className="entry-form__field">
              <span className="entry-form__label">작업장</span>
              <Field name="workspace">
                {({ meta, field, form }: FieldProps) => (
                  <Select
                    className={fieldClass("workspace", true)}
                    value={field.value}
                    error={Boolean(meta.touched && meta.error)}
                    onChange={(value) => {
                      form.setFieldValue(field.name, value);
                    }}
                    onBlur={() => form.setFieldTouched(field.name, true)}
                    disabled={disabled}
                    data={toCodeOptions(workshops, {
                      code: "clssCd",
                      name: "clssDesc",
                    })}
                  />
                )}
              </Field>
            </label>
            <label className="entry-form__field">
              <span className="entry-form__label">작업자</span>
              <Field name="worker">
                {({ field, meta, form }: FieldProps) => (
                  <Select
                    className={fieldClass("worker", true)}
                    value={field.value}
                    error={Boolean(meta.touched && meta.error)}
                    onChange={(value) => form.setFieldValue(field.name, value)}
                    onBlur={() => form.setFieldTouched(field.name, true)}
                    disabled={disabled}
                    data={toCodeOptions(
                      sysUsers?.filter(
                        (el) => !isSysUserGroup(el) && Boolean(el.usrId),
                      ),
                      { code: "usrId", name: "usrN1stNm" },
                    )}
                  />
                )}
              </Field>
            </label>
            <label className="entry-form__field">
              <span className="entry-form__label">설비</span>
              <Field name="equipment">
                {({ meta, field, form }: FieldProps) => (
                  <Select
                    className={fieldClass("equipment", true)}
                    value={field.value}
                    error={Boolean(meta.touched && meta.error)}
                    onChange={(value) => form.setFieldValue(field.name, value)}
                    onBlur={() => form.setFieldTouched(field.name, true)}
                    disabled={disabled}
                    data={toCodeOptions(eqList, {
                      code: "prodEqNo",
                      name: "eqNm",
                    })}
                  />
                )}
              </Field>
            </label>
            <label className="entry-form__field">
              <span className="entry-form__label">금형</span>
              <Field name="mold">
                {({ field, meta, form }: FieldProps) => (
                  <Select
                    className={fieldClass("mold", true)}
                    value={field.value}
                    error={Boolean(meta.touched && meta.error)}
                    onChange={(value) => form.setFieldValue(field.name, value)}
                    onBlur={() => form.setFieldTouched(field.name, true)}
                    disabled={disabled}
                    data={toCodeOptions(moldList, {
                      code: "moldNo",
                      name: "moldNm",
                    })}
                  />
                )}
              </Field>
            </label>
            <label className="entry-form__field">
              <span className="entry-form__label">실적수량</span>
              <Field name="quantity">
                {({ meta, field }: FieldProps) => (
                  <Input
                    type="number"
                    className={`entry-form__input custom-input__shadow${fieldClass("quantity", true)}`}
                    error={Boolean(meta.touched && meta.error)}
                    disabled={disabled}
                    {...field}
                  />
                )}
              </Field>
            </label>
            <label className="entry-form__field">
              <span className="entry-form__label">시작시간</span>
              <Field name="startTime">
                {({ meta, field, form }: FieldProps) => (
                  <DateBox
                    type="datetime"
                    useMaskBehavior
                    displayFormat="yyyy-MM-dd HH:mm"
                    disabled={disabled}
                    value={datetimeLocalToDate(field.value)}
                    className={`entry-form__input custom-input__shadow${fieldClass("startTime", true)} ${meta.touched && meta.error ? "error" : ""}`}
                    onValueChanged={(e) => form.setFieldValue(field.name, dateToDatetimeLocal(e.value ?? null))}
                    onFocusOut={() => form.setFieldTouched(field.name, true)}
                  />
                )}
              </Field>
            </label>
            <label className="entry-form__field">
              <span className="entry-form__label">완료시간</span>
              <Field name="endTime">
                {({ meta, field, form }: FieldProps) => (
                  <DateBox
                    type="datetime"
                    useMaskBehavior
                    displayFormat="yyyy-MM-dd HH:mm"
                    disabled={disabled}
                    value={datetimeLocalToDate(field.value)}
                    className={`entry-form__input custom-input__shadow${fieldClass("endTime", true)} ${meta.touched && meta.error ? "error" : ""}`}
                    onValueChanged={(e) => form.setFieldValue(field.name, dateToDatetimeLocal(e.value ?? null))}
                    onFocusOut={() => form.setFieldTouched(field.name, true)}
                  />
                )}
              </Field>
            </label>
          </div>
          <label className="entry-form__field entry-form__field--full">
            <span className="entry-form__label">비고</span>
            <Field name="remark">
              {({ field, meta }: FieldProps) => (
                <textarea
                  className={`entry-form__textarea custom-input__shadow${fieldClass("remark")} ${
                    meta.touched && meta.error ? "entry-form__textarea--error" : ""
                  }`}
                  rows={2}
                  disabled={disabled}
                  {...field}
                />
              )}
            </Field>
          </label>
          </Form>
          </>
          );
        }}
      </Formik>

      {popup === "delete-confirm" && (
        <ConfirmPopup
          isOpen
          text="삭제하시겠습니까?"
          btnCount="double"
          cancelText="취소"
          okText="확인"
          onCancel={() => setPopup("none")}
          onConfirm={async () => {
            setPopup("none");
            await handleDeleteConfirmed();
          }}
        />
      )}

      {popup === "delete-done" && (
        <ConfirmPopup
          isOpen
          text="삭제되었습니다."
          btnCount="single"
          okText="확인"
          onCancel={() => setPopup("none")}
          onConfirm={() => setPopup("none")}
        />
      )}

      {popup === "save-done" && (
        <ConfirmPopup
          isOpen
          text="저장되었습니다."
          btnCount="single"
          okText="확인"
          onCancel={() => setPopup("none")}
          onConfirm={() => setPopup("none")}
        />
      )}

      {(popup === "save-error" || popup === "delete-error") && (
        <ConfirmPopup
          isOpen
          text={errorMessage}
          btnCount="single"
          okText="확인"
          onCancel={() => setPopup("none")}
          onConfirm={() => setPopup("none")}
        />
      )}

      {popup === "no-route" && (
        <ConfirmPopup
          isOpen
          text="공정을 먼저 선택해주세요."
          btnCount="single"
          okText="확인"
          onCancel={() => setPopup("none")}
          onConfirm={() => setPopup("none")}
        />
      )}
    </section>
  );
};
