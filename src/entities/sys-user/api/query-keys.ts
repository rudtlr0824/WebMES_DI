export const queryKeys = {
  all: ["sysUser"] as const,
  list: () => [...queryKeys.all, "list"] as const,
  detail: (usrId: string) => [...queryKeys.all, "detail", usrId] as const,
  userProgram: (params: { grpId?: string | null; usrId?: string | null }) =>
    [
      ...queryKeys.all,
      "userProgram",
      params.grpId ?? "",
      params.usrId ?? "",
    ] as const,
};
