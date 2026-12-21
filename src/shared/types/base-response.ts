type BaseResponse<T> = {
  rtnCd: string;
  rtnMsg: string;
  data: T;
};

export type { BaseResponse };