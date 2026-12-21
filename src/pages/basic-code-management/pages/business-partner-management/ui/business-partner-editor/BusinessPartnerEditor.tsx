import { useEffect, useMemo, useRef, useState } from "react";
import { useCreateBusinessPartnerStore } from "@/features/business-partner/create/model/store";
import "./styles.scss";
import { ConfirmPopup, PanelHeader, SelectPrompt, toCodeOptions } from "@/shared";
import { useRegisterRibbon } from "@/features/ribbon";
import { useUpdateBusinessPartnerStore } from "@/features/business-partner/update/model";
import { Formik, Form, useFormikContext, type FormikProps } from "formik";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { FormikInput } from "@/shared/ui/formik-input/FormikInput";
import { Select } from "@/shared/ui/select";
import { useSysCodeByClass } from "@/entities/sys-code";
import type { BusinessPartnerFormValues } from "../../model/types";
import { useCoInsertMutation, useCoUpdateMutation } from "../../api/queries";
import { formToCoPayload } from "../../api/map";
import { extractApiErrorMessage, focusFormField } from "@/shared/lib";

/** 업태 = S-002, 업종 = S-003, 거래분류 = L-014 (Figma 스펙) */
const BIZ_COND_CLASS = "S-002";
const BZTP_CLASS = "S-003";
const TRD_CATE_CLASS = "L-014";

/** Formik dirty 상태를 바깥(리본/이탈 경고)으로 올리는 브리지 — D-3 */
const FormikDirtyBridge = ({
  onDirtyChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
}) => {
  const { dirty } = useFormikContext();
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  return null;
};

const initialValues: BusinessPartnerFormValues = {
  usageStatus: "사용",
  businessPartnerCode: "",
  businessPartnerName: "",
  businessRegistrationNumber: "",
  corporateRegistrationNumber: "",
  representativeName: "",
  representativePhone: "",
  businessType: "",
  industryType: "",
  transactionClassification: "",
  homepage: "",
  remarks: "",
};

export const BusinessPartnerEditor = () => {
  const { isCreateBusinessPartnerOpen, setIsCreateBusinessPartnerOpen } =
    useCreateBusinessPartnerStore();
  const { selectedBusinessPartner, setSelectedBusinessPartner } =
    useUpdateBusinessPartnerStore();

  const insertMutation = useCoInsertMutation();
  const updateMutation = useCoUpdateMutation();

  const bizCondQuery = useSysCodeByClass(BIZ_COND_CLASS);
  const bztpQuery = useSysCodeByClass(BZTP_CLASS);
  const trdCateQuery = useSysCodeByClass(TRD_CATE_CLASS);

  const [popup, setPopup] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // D-3: 폼이 초기값에서 변경됐는지 (저장 활성화 + 미저장 이탈 경고)
  const [formDirty, setFormDirty] = useState(false);
  // D-4: 저장 시도에서 필수값이 비었을 때 해당 필드를 빨갛게 표시
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const formikRef = useRef<FormikProps<BusinessPartnerFormValues>>(null);

  const toOptions = (
    data: { clssCd: string; clssDesc: string }[] | undefined,
  ) => toCodeOptions(data, { code: "clssCd", name: "clssDesc" });

  const bizCondOptions = useMemo(
    () => toOptions(bizCondQuery.data),
    [bizCondQuery.data],
  );
  const bztpOptions = useMemo(
    () => toOptions(bztpQuery.data),
    [bztpQuery.data],
  );
  const trdCateOptions = useMemo(
    () => toOptions(trdCateQuery.data),
    [trdCateQuery.data],
  );

  const isEditMode = !!selectedBusinessPartner;
  // 스펙: 왼쪽 목록에서 행이 선택되지 않고 [추가]도 누르지 않으면
  // 오른쪽 거래처 정보창은 항상 보이되 비활성화(disabled) 상태로 둔다.
  const isActive = isCreateBusinessPartnerOpen || isEditMode;

  const computedInitialValues: BusinessPartnerFormValues = useMemo(() => {
    if (!selectedBusinessPartner) return initialValues;
    return {
      usageStatus: selectedBusinessPartner.usageStatus || "사용",
      businessPartnerCode: selectedBusinessPartner.businessPartnerCode || "",
      businessPartnerName: selectedBusinessPartner.businessPartnerName || "",
      businessRegistrationNumber:
        selectedBusinessPartner.businessRegistrationNumber || "",
      corporateRegistrationNumber:
        selectedBusinessPartner.corporateRegistrationNumber || "",
      representativeName: selectedBusinessPartner.representativeName || "",
      representativePhone: selectedBusinessPartner.representativePhone || "",
      businessType: selectedBusinessPartner.businessType || "",
      industryType: selectedBusinessPartner.industryType || "",
      transactionClassification:
        selectedBusinessPartner.transactionClassification || "",
      homepage: selectedBusinessPartner.homepage || "",
      remarks: selectedBusinessPartner.remarks || "",
    };
  }, [selectedBusinessPartner]);

  const handleSave = async (values: BusinessPartnerFormValues) => {
    if (saving) return;
    if (!values.businessPartnerCode.trim()) {
      setShowRequiredErrors(true);
      setPopup("거래처 코드를 입력해주세요.");
      focusFormField(() => wrapperRef.current, { invalid: true });
      return;
    }
    if (!values.businessPartnerName.trim()) {
      setShowRequiredErrors(true);
      setPopup("거래처 명을 입력해주세요.");
      focusFormField(() => wrapperRef.current, { invalid: true });
      return;
    }
    setShowRequiredErrors(false);
    setSaving(true);
    try {
      const payload = formToCoPayload(values);
      if (isEditMode) {
        await updateMutation.mutateAsync(payload);
      } else {
        await insertMutation.mutateAsync(payload);
      }
      setIsCreateBusinessPartnerOpen(false);
      // 저장한 거래처를 선택한 채로 남긴다 — 목록이 그 행까지 스크롤한다.
      // 예전에는 선택을 비워서, 행이 많으면 방금 저장한 거래처를 찾을 수
      // 없었다 (2026-10-02 회의). 재조회 전이므로 저장한 폼 값으로 채운다.
      setSelectedBusinessPartner({
        ...values,
        code: payload.coNo,
        codeName: payload.coNm,
        businessPartnerCode: payload.coNo,
        businessPartnerName: payload.coNm,
      });
      setPopup("저장되었습니다.");
    } catch (error) {
      setPopup(extractApiErrorMessage(error, "저장에 실패했습니다."));
    } finally {
      setSaving(false);
    }
  };

  // VER.3: 추가(거래처 추가)/저장을 공통 리본으로 이전.
  // 추가 = 목록의 [추가]와 동일하게 작성 폼 열기, 저장 = Formik 제출.
  useRegisterRibbon([
    {
      key: "add",
      onClick: () => {
        setIsCreateBusinessPartnerOpen(true);
        setSelectedBusinessPartner(null);
      },
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      // D-3: 변경된 내용이 있을 때만 저장 활성화
      onClick: () => void formikRef.current?.submitForm(),
      disabled: saving || !isActive || !formDirty,
    },
  ]);

  // D-3: 미저장 변경이 있으면 페이지 이탈 시 경고
  useUnsavedChangesRegistration(formDirty && isActive);

  /** [추가] 를 누르면 첫 입력칸(거래처 코드)에 커서가 가야 한다. */
  const wrapperRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isCreateBusinessPartnerOpen) return;
    wrapperRef.current
      ?.querySelector<HTMLInputElement>('input[name="businessPartnerCode"]')
      ?.focus();
  }, [isCreateBusinessPartnerOpen]);

  return (
    <div className="business-partner-editor panel">
      {/* 선택 전에는 빈 입력폼 대신 안내 문구 (유진선 2026-08-08) */}
      {!isActive && <SelectPrompt />}
      <div
        ref={wrapperRef}
        className={
          "business-partner-editor__wrapper" +
          (isActive ? "" : " business-partner-editor__wrapper--hidden")
        }
      >
        <Formik
          innerRef={formikRef}
          initialValues={computedInitialValues}
          enableReinitialize
          onSubmit={handleSave}
        >
          {({ values, setFieldValue }) => {
            // D-4: 초기값과 다르면 노랑(수정됨), 저장 시도에 필수값이 비면 빨강
            const fieldClass = (
              name: keyof BusinessPartnerFormValues,
              required = false,
            ) => {
              const edited = values[name] !== computedInitialValues[name];
              const requiredError =
                required &&
                showRequiredErrors &&
                !String(values[name] ?? "").trim();
              return (
                "custom-input__shadow" +
                (edited ? " field-state--edited" : "") +
                (requiredError ? " field-state--required-error" : "")
              );
            };
            const selectClass = (name: keyof BusinessPartnerFormValues) =>
              values[name] !== computedInitialValues[name]
                ? "field-state--edited"
                : "";
            return (
              <>
                <FormikDirtyBridge onDirtyChange={setFormDirty} />
                {/* VER.3 — [1100] 상세정보 틀: 32 헤더 + 인쇄, 그 아래 28 한 줄에 거래처명.
                    제목은 구버전 시안(3347:48210) 그대로 `거래처 정보` */}
                <PanelHeader
                  title={
                    isCreateBusinessPartnerOpen
                      ? "거래처 정보 - 추가"
                      : "거래처 정보"
                  }
                />
                <p className="business-partner-editor__title-desc">
                  {values.businessPartnerName.trim() || "—"}
                </p>

                {/* 표 — [1100] 과 같은 칸(라벨 120 + 값, 줄 36). 칸 배치는 구버전 시안대로
                    한 줄에 둘, 맨 위 사용여부 한 줄, 맨 아래 비고가 남은 높이를 쓴다 */}
                <Form className="business-partner-editor__content">
                  <div className="business-partner-editor__grid business-partner-editor__grid--head">
                    <div className="business-partner-editor__cell--full">
                      <span className="custom-input__label">사용여부</span>
                      <div className="business-partner-editor__radio-cell">
                        <label className="business-partner-editor__radio">
                          <input
                            type="radio"
                            name="usageStatus"
                            value="사용"
                            checked={values.usageStatus === "사용"}
                            disabled={!isActive}
                            onChange={(e) =>
                              setFieldValue("usageStatus", e.target.value)
                            }
                          />
                          <span>사용</span>
                        </label>
                        <label className="business-partner-editor__radio">
                          <input
                            type="radio"
                            name="usageStatus"
                            value="미사용"
                            checked={values.usageStatus === "미사용"}
                            disabled={!isActive}
                            onChange={(e) =>
                              setFieldValue("usageStatus", e.target.value)
                            }
                          />
                          <span>미사용</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="business-partner-editor__grid">
                    <FormikInput
                      label="거래처코드"
                      name="businessPartnerCode"
                      required
                      className={fieldClass("businessPartnerCode", true)}
                      disabled={isEditMode || !isActive}
                    />
                    <FormikInput
                      label="거래처명"
                      name="businessPartnerName"
                      required
                      className={fieldClass("businessPartnerName", true)}
                      disabled={!isActive}
                    />
                    {/* 저장된 거래처도 고칠 수 있다 — 키는 거래처코드뿐이고 `PUT /cd/co` 가
                        coRgstNo 를 받는다 (검수5 2026-11-20 4번) */}
                    <FormikInput
                      label="사업자등록번호"
                      name="businessRegistrationNumber"
                      className={fieldClass("businessRegistrationNumber")}
                      disabled={!isActive}
                    />
                    <FormikInput
                      label="법인등록번호"
                      name="corporateRegistrationNumber"
                      className={fieldClass("corporateRegistrationNumber")}
                      disabled={!isActive}
                    />
                    <FormikInput
                      label="대표자명"
                      name="representativeName"
                      className={fieldClass("representativeName")}
                      disabled={!isActive}
                    />
                    <FormikInput
                      label="대표전화"
                      name="representativePhone"
                      className={fieldClass("representativePhone")}
                      disabled={!isActive}
                    />
                    <div className="business-partner-editor__select-field">
                      <label>업태</label>
                      <Select
                        className={selectClass("businessType")}
                        value={values.businessType}
                        onChange={(val) => setFieldValue("businessType", val)}
                        data={bizCondOptions}
                        disabled={!isActive}
                        loading={bizCondQuery.isLoading}
                      />
                    </div>
                    <div className="business-partner-editor__select-field">
                      <label>업종</label>
                      <Select
                        className={selectClass("industryType")}
                        value={values.industryType}
                        onChange={(val) => setFieldValue("industryType", val)}
                        data={bztpOptions}
                        disabled={!isActive}
                        loading={bztpQuery.isLoading}
                      />
                    </div>
                    <div className="business-partner-editor__select-field">
                      <label>거래분류</label>
                      <Select
                        className={selectClass("transactionClassification")}
                        value={values.transactionClassification}
                        onChange={(val) =>
                          setFieldValue("transactionClassification", val)
                        }
                        data={trdCateOptions}
                        disabled={!isActive}
                        loading={trdCateQuery.isLoading}
                      />
                    </div>
                    <FormikInput
                      label="홈페이지"
                      name="homepage"
                      className={fieldClass("homepage")}
                      disabled={!isActive}
                    />
                  </div>

                  <div className="business-partner-editor__remarks">
                    <label
                      className="business-partner-editor__remarks-label"
                      htmlFor="business-partner-remarks"
                    >
                      비고
                    </label>
                    <textarea
                      id="business-partner-remarks"
                      name="remarks"
                      value={values.remarks}
                      disabled={!isActive}
                      onChange={(e) => setFieldValue("remarks", e.target.value)}
                      className={
                        "business-partner-editor__remarks-input " +
                        fieldClass("remarks")
                      }
                    />
                  </div>
                </Form>
              </>
            );
          }}
        </Formik>
      </div>

      {popup && (
        <ConfirmPopup
          isOpen
          text={popup}
          btnCount="single"
          okText="확인"
          onConfirm={() => setPopup(null)}
          onCancel={() => setPopup(null)}
        />
      )}
    </div>
  );
};
