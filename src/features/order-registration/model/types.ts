import type { FormikProps } from "formik";
import type { Ref } from "react";

export type OrderRegistryEntries = {
  orderNumber: string;
  workplace: string;
  orderReceiptDate: string;
  dueDate: string;
  customer: string;
  address: string;
  phoneNumber: string;
  email: string;
  note: string;
};

export type OrderRegistryFormProps = {
  formRef: Ref<FormikProps<OrderRegistryEntries>> | undefined;
  onSubmit?: (values: OrderRegistryEntries) => void | Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
  showRequiredErrors?: boolean;
  /**
   * 폼에 채울 값. 바뀌면 폼을 이 값으로 다시 시작한다(`enableReinitialize`).
   * 폼이 스플리터 안에서 늦게 마운트돼도 값이 비지 않는다.
   */
  initialValues?: OrderRegistryEntries;
};
