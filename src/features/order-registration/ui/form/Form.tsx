import { Form, Formik, useFormikContext } from "formik";
import { useEffect } from "react";
import type { OrderRegistryEntries, OrderRegistryFormProps } from "../../model";
import { OrderAccordion } from "../..";

const FormikDirtyBridge = ({
  onDirtyChange,
}: {
  onDirtyChange?: (dirty: boolean) => void;
}) => {
  const { dirty } = useFormikContext<OrderRegistryEntries>();
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  return null;
};

export const OrderRegistrationForm: React.FC<OrderRegistryFormProps> = ({
  formRef,
  onSubmit,
  onDirtyChange,
  showRequiredErrors = false,
  initialValues: providedValues,
}) => {
  const emptyValues: OrderRegistryEntries = {
    address: "",
    customer: "",
    dueDate: "",
    email: "",
    note: "",
    orderNumber: "",
    orderReceiptDate: "",
    phoneNumber: "",
    workplace: "",
  };
  return (
    <Formik<OrderRegistryEntries>
      innerRef={formRef}
      initialValues={providedValues ?? emptyValues}
      enableReinitialize
      onSubmit={onSubmit ?? (() => {})}
    >
      <>
        <FormikDirtyBridge onDirtyChange={onDirtyChange} />
        <Form className="order-registration-form">
          <OrderAccordion showRequiredErrors={showRequiredErrors} />
        </Form>
      </>
    </Formik>
  );
};
