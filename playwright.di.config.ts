// 로컬 시험 전용 포트. 별도 인메모리 서버를 실행한 뒤 사용한다.
import base from "./playwright.config";
export default {
  ...base,
  webServer: undefined,
  use: { ...base.use, baseURL: "http://127.0.0.1:8895" },
};
