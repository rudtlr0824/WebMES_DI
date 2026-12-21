import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFormikContext } from "formik";
import { FormikInput, Select, toCodeOptions } from "@/shared";
import { apiClient } from "@/shared/lib";
import type { OrderRegistryEntries } from "../../model";

type CoCallItem = {
  coNo?: string;
  coNm?: string;
};

type CoCallResponse = {
  data?: CoCallItem[];
};

const getCoList = async (): Promise<CoCallItem[]> => {
  const response = await apiClient.get<CoCallResponse>("/cd/co-call");
  return response.data.data ?? [];
};

export const CustomerInfoForm = ({
  showRequiredErrors = false,
}: {
  showRequiredErrors?: boolean;
}) => {
  const { values, initialValues, setFieldValue } =
    useFormikContext<OrderRegistryEntries>();

  const { data: companies = [] } = useQuery({
    queryKey: ["cd-co-list"],
    queryFn: getCoList,
    staleTime: 5 * 60 * 1000,
  });

  // A안: 매출처 콤보 — 코드(coNo)+코드명(coNm) 2컬럼 드롭다운
  const companyOptions = useMemo(
    () => toCodeOptions(companies, { code: "coNo", name: "coNm" }),
    [companies],
  );

  const handleCompanySelect = (coNo: string) => {
    void setFieldValue("customer", coNo ?? "");
  };

  const fieldClass = (name: keyof OrderRegistryEntries, required = false) =>
    "custom-input__shadow" +
    (values[name] !== initialValues[name] ? " field-state--edited" : "") +
    (required && showRequiredErrors && !String(values[name] ?? "").trim()
      ? " field-state--required-error"
      : "");

  // 표의 세 줄 — [1301] 순서 그대로 (매출처 · 주소 / 전화번호 · 이메일 / 비고).
  // 주소 · 전화번호 · 이메일은 매출처(거래처관리)의 값을 보여 줄 뿐 수주 저장 때 보내지
  // 않는다 — 고쳐도 저장되지 않으므로 막는다 (검수3 #53 비고 "주소, 전화번호, 이메일 수정안되게")
  return (
    <>
      <div className="board-detail__row">
        <div className="board-detail__label">매출처</div>
        <div className="board-detail__value">
          {/* co-select-box — 추가 직후 커서를 이 칸에 둔다 (MasterDetails) */}
          <Select
            className={`co-select-box ${fieldClass("customer", true)}`}
            data={companyOptions}
            value={values.customer || ""}
            onChange={handleCompanySelect}
            placeholder="매출처를 선택하세요"
          />
        </div>
        <div className="board-detail__label">주소</div>
        <div className="board-detail__value">
          <FormikInput
            className={fieldClass("address")}
            label=""
            name="address"
            disabled
          />
        </div>
      </div>
      <div className="board-detail__row">
        <div className="board-detail__label">전화번호</div>
        <div className="board-detail__value">
          <FormikInput
            className={fieldClass("phoneNumber")}
            label=""
            name="phoneNumber"
            disabled
          />
        </div>
        <div className="board-detail__label">이메일</div>
        <div className="board-detail__value">
          <FormikInput
            className={fieldClass("email")}
            label=""
            name="email"
            disabled
          />
        </div>
      </div>
      <div className="board-detail__row">
        <div className="board-detail__label">비고</div>
        <div className="board-detail__value">
          <FormikInput className={fieldClass("note")} label="" name="note" />
        </div>
      </div>
    </>
  );
};
