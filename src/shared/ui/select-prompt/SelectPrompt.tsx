import "./styles.scss";

/**
 * 마스터-디테일 화면에서 아무것도 선택하지 않았을 때 디테일 영역에 보여주는
 * 안내. 빈 흰 화면 대신 가운데 아이콘과 문구를 넣는다
 * (유진선 2026-08-07 문구 안내 → 2026-11-04 VER.4 빈 화면 디자인 7541:44899:
 * 상자 ＋ 아이콘 + "데이터를 선택해주세요.").
 */
export const SelectPrompt = ({
  text = "데이터를 선택해주세요.",
}: {
  text?: string;
}) => (
  <div className="select-prompt">
    <span className="select-prompt__icon" aria-hidden />
    <p className="select-prompt__text">{text}</p>
  </div>
);
