import { type BaseProps } from "@/shared/types/base-props";

/** 메인홈은 공용 조회 리본 대신 대시보드 자체 리본을 쓴다 (시안 7400:146882) */
export const HomeLayout = ({ children }: BaseProps) => {
  return <div className="layout">{children}</div>;
};
