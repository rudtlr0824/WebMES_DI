import closeIcon from "../assets/close-16.svg";
import minusIcon from "../assets/widget-minus-14.svg";
import plusIcon from "../assets/widget-plus-14.svg";
import checkboxChecked from "../assets/checkbox-checked-16.svg";

/** 시안의 위젯 목록 — 위 넷은 쓰는 위젯(빼기), 아래 넷은 더할 수 있는 위젯(더하기). 이름은 시안 그대로 */
const WIDGETS = [
  { label: "오늘 수주", added: true },
  { label: "오늘 출하", added: true },
  { label: "생산", added: true },
  { label: "재고", added: true },
  { label: "오늘 수주", added: false },
  { label: "오늘 수주", added: false },
  { label: "오늘 수주", added: false },
  { label: "오늘 수주", added: false },
];

/** 레이아웃 미리보기 — 시안은 `2단` 이 골라져 있다 */
const LAYOUTS = [
  { key: "one", label: "1단", selected: false },
  { key: "two", label: "2단", selected: true },
  { key: "three", label: "3단", selected: false },
  { key: "mixed", label: "혼합", selected: false },
] as const;

const LayoutPreview = ({ layout }: { layout: (typeof LAYOUTS)[number]["key"] }) => {
  if (layout === "one") return <i className="home-settings__block home-settings__block--one" />;
  if (layout === "two") {
    return (
      <span className="home-settings__preview home-settings__preview--rows">
        <i className="home-settings__block" />
        <i className="home-settings__block" />
      </span>
    );
  }
  if (layout === "three") {
    return (
      <span className="home-settings__preview home-settings__preview--three">
        <i className="home-settings__block" />
        <i className="home-settings__block" />
        <i className="home-settings__block" />
      </span>
    );
  }
  return (
    <span className="home-settings__preview home-settings__preview--mixed">
      <i className="home-settings__block" />
      <i className="home-settings__block" />
      <i className="home-settings__block" />
      <i className="home-settings__block" />
    </span>
  );
};

/**
 * 대시보드 설정 — 시안 7400:148056 (오른쪽 288, 대시보드 내용 옆).
 * 유진선 2026-10-27: 영업 시연용이라 `설정` 을 누르면 패널만 보이면 되고 기능은 없다 —
 * 위젯 · 레이아웃 · 체크는 시안 상태 그대로 그리고, 닫기만 동작한다.
 */
export const DashboardSettings = ({ onClose }: { onClose: () => void }) => (
  <aside className="home-settings" aria-label="대시보드 설정">
    <div className="home-settings__header">
      <h3 className="home-settings__title">대시보드 설정</h3>
      <button type="button" className="home-settings__close" aria-label="닫기" onClick={onClose}>
        <img src={closeIcon} alt="" width={10.9283} height={10.9751} />
      </button>
    </div>
    <div className="home-settings__body">
      <section className="home-settings__section">
        <div className="home-settings__heading">
          <h4 className="home-settings__heading-title">사용 가능한 위젯</h4>
          <p className="home-settings__heading-desc">추가할 위젯을 선택하세요.</p>
        </div>
        <ul className="home-settings__widgets">
          {WIDGETS.map((widget, index) => (
            <li
              key={index}
              className={`home-settings__widget${widget.added ? " home-settings__widget--added" : ""}`}
            >
              <span>{widget.label}</span>
              <span
                className={`home-settings__toggle${widget.added ? "" : " home-settings__toggle--add"}`}
                aria-hidden
              >
                <img src={widget.added ? minusIcon : plusIcon} alt="" width={14} height={14} />
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="home-settings__section">
        <div className="home-settings__heading">
          <h4 className="home-settings__heading-title">대시보드 레이아웃</h4>
          <p className="home-settings__heading-desc">원하는 레이아웃을 선택하세요.</p>
        </div>
        <div className="home-settings__layouts">
          {LAYOUTS.map((layout) => (
            <div
              key={layout.key}
              className={`home-settings__layout${layout.selected ? " home-settings__layout--selected" : ""}`}
            >
              <LayoutPreview layout={layout.key} />
              <span className="home-settings__layout-label">{layout.label}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="home-settings__section home-settings__section--default">
        <h4 className="home-settings__heading-title">위젯 기본화면 설정</h4>
        <p className="home-settings__check">
          <img src={checkboxChecked} alt="" width={16} height={16} />
          로그인 시 내 대시보드로 이동
        </p>
      </section>
    </div>
  </aside>
);
