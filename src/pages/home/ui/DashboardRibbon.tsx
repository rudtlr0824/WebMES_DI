import { DateBox } from "devextreme-react";
import dayjs from "dayjs";
import { Select } from "@/shared";

type DashboardRibbonProps = {
  date: string;
  site: string;
  /** 사업장 — `전체` + 공통코드 L-999 (유진선 2026-10-26) */
  siteOptions: { label: string; value: string }[];
  onDateChange: (date: string) => void;
  onSiteChange: (site: string) => void;
  onReset: () => void;
  /** `설정` — 오른쪽 대시보드 설정 패널을 열고 닫는다 */
  onSettingsClick: () => void;
};

/**
 * 시안 7400:146882 — 다른 화면의 리본(88, #434A4F) 자리에 제목과 기준일자 · 사업장 ·
 * 초기화 · 설정을 둔다. 날짜 · 콤보 칸 모양은 리본(`.filter`)과 같다.
 */
export const DashboardRibbon = ({
  date,
  site,
  siteOptions,
  onDateChange,
  onSiteChange,
  onReset,
  onSettingsClick,
}: DashboardRibbonProps) => (
  <div className="filter home-ribbon">
    <div className="home-ribbon__heading">
      <h2 className="home-ribbon__title">종합 대시보드</h2>
      <p className="home-ribbon__subtitle">오늘의 주요 현황을 한눈에 확인할 수 있습니다.</p>
    </div>
    <div className="home-ribbon__controls">
      <DateBox
        width={105}
        displayFormat="yyyy-MM-dd"
        useMaskBehavior
        value={date}
        onValueChange={(value) => {
          if (value) onDateChange(dayjs(value).format("YYYY-MM-DD"));
        }}
      />
      <div className="home-ribbon__site">
        <Select data={siteOptions} value={site} onChange={(value) => onSiteChange(value ?? "")} />
      </div>
      <button type="button" className="home-ribbon__button" onClick={onReset}>
        초기화
      </button>
      <button type="button" className="home-ribbon__button" onClick={onSettingsClick}>
        설정
      </button>
    </div>
  </div>
);
