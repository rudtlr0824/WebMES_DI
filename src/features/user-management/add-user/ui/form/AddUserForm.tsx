import type { AddUserFormProps, AddUserFormValues } from "../../model/types";
import { UserInfoFields } from "./UserInfoFields";
import { Formik, Form } from "formik";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { getAddUserValidationSchema } from "../../model/validation";
import { useAddUser } from "../../model/useAddUser";
import {
  MenuPermission,
  type MenuPermissionRow,
} from "../menu-permission/MenuPermission";
import { useUpdateUserProgram } from "@/entities/sys-user/api/queries";
import "./styles.scss";
import { extractApiErrorMessage } from "@/shared/lib";

const getTodayString = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const defaultUserValues: AddUserFormValues = {
  userId: "",
  password: "",
  workplace: "",
  department: "",
  joiningDate: getTodayString(),
  retired: false,
  quitDate: "",
  address: "",
  cellPhone: "",
  email: "",
  name: "",
  phoneNumber: "",
  position: "",
  memo: "",
};

export const AddUserForm: React.FC<AddUserFormProps> = ({
  formRef,
  initialValues: initialValuesProp,
  groupOptions = [],
  workplaceOptions = [],
  positionOptions = [],
  onSuccess,
  isEdit = false,
  onPendingChange,
  header,
}) => {
  const { addUser, editUser, isPending } = useAddUser();
  const { mutateAsync: saveUserProgram, isPending: isSavingProgram } =
    useUpdateUserProgram();

  const permissionRowsRef = useRef<MenuPermissionRow[]>([]);
  const handleRowsChange = useCallback((rows: MenuPermissionRow[]) => {
    permissionRowsRef.current = rows;
  }, []);

  useEffect(() => {
    onPendingChange?.(isPending || isSavingProgram);
  }, [isPending, isSavingProgram, onPendingChange]);

  return (
    <Formik<AddUserFormValues>
      innerRef={formRef}
      enableReinitialize
      initialValues={{
        ...defaultUserValues,
        ...initialValuesProp,
      }}
      validationSchema={getAddUserValidationSchema(isEdit)}
      onSubmit={async (values) => {
        // 1) Create or update the user first.
        if (isEdit) {
          await editUser(values);
        } else {
          await addUser(values);
        }

        // 2) Menu permission save is optional (per backend). Save it as a
        //    sequential call only when there are rows to persist.
        const usrId = values.userId.trim();
        const rows = permissionRowsRef.current;
        if (usrId && rows.length > 0) {
          const payload = rows.map((row) => {
            const flag = row.allowed ? "Y" : "N";
            return {
              usrId,
              mdlId: row.mdlId,
              visFlg: flag,
              updFlg: flag,
            };
          });
          try {
            await saveUserProgram(payload);
          } catch (error) {
            // User is already saved; permission is optional, so surface a soft
            // error and still close the form.
            toast.error(extractApiErrorMessage(error, "메뉴권한 저장에 실패했습니다."));
          }
        }

        // 비밀번호는 상세에서 채워져 오므로, 값이 달라졌을 때만 "변경" 으로 본다
        const passwordChanged =
          isEdit &&
          (values.password ?? "") !== (initialValuesProp?.password ?? "");

        onSuccess?.({ passwordChanged });
      }}
    >
      {/* 시안(6227:68883): `상세정보`(머리 + 유저 정보) 패널과 8 아래 `메뉴권한` 패널 */}
      <Form className="add-user-form">
        <div className="add-user-form__card panel">
          {header}
          <UserInfoFields
            groupOptions={groupOptions}
            workplaceOptions={workplaceOptions}
            positionOptions={positionOptions}
            isEdit={isEdit}
          />
        </div>
        <MenuPermission isEdit={isEdit} onRowsChange={handleRowsChange} />
      </Form>
    </Formik>
  );
};
