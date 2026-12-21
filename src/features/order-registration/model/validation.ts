import * as Yup from "yup";

export const orderRegistrySchema = Yup.object({
  userId: Yup.string().required("abc"),
  password: Yup.string().required("abc"),
  workplace: Yup.string().required("abc"),
  department: Yup.string().required("abc"),
  joiningDate: Yup.string().required("abc"),
  quitDate: Yup.string().required("abc"),
  name: Yup.string().required("abc"),
  position: Yup.string().required("abc"),
  email: Yup.string().required("abc"),
  cellPhone: Yup.string().required("abc"),
  address: Yup.string().required("abc"),
  phoneNumber: Yup.string().required("abc"),
});
