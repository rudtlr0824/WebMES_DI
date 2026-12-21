import { useState } from "react";
import dayjs from "dayjs";
import { DateBox } from "devextreme-react";
import { toast } from "sonner";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ConfirmPopup } from "@/shared";
import { useMonthClosingListQuery, useMonthClosingMutation } from "./api";
import { ClosingList } from "./ui/closing-list/Table";
import "./styles.scss";
import { extractApiErrorMessage } from "@/shared/lib";
import { useTabState } from "@/shared/hooks/useTabState";

/** 필터의 `2026-09` → API 의 `fmDt` `202609` (`^\d{6}$` 다) */
const toYearMonth = (value: string): string => value.replace("-", "");

/**
 * [1618] 현황 › 월재고마감.
 *
 * 마감년월을 골라 그 달의 품목별 수불을 보고, 리본 `마감` 으로 월재고를
 * 마감한다. 마감은 `SP_SUBULCLOSE_KSTD` 를 호출해 `TB_STK_MON` 을 만드는
 * 되돌리기 어려운 처리라 확인 팝업을 먼저 띄운다.
 *
 * 김경식 2026-09-08 답변으로 정한 것들
 * - 컬럼은 시안대로 8개만. 응답의 입고기타·출고기타·단가·금액은 쓰지 않는다
 * - 시안의 `일반코드` 는 `품번` 으로 바꾼다
 * - 확인 팝업 문구는 `2026년 9월 재고마감을 하시겠습니까?`
 * - 마감취소는 필요 없다. 이전 월로 다시 마감하는(재마감) 개념이 있다
 * - 마감년월은 월만 고르고, 형식은 `YYYYMM`
 *
 * API
 * - 목록      `GET /inaud/month-closing/list`   fmDt
 * - 마감처리  `POST /inaud/stock/month-closing` fmDt
 */
export const MonthClosing = () => {
  // 마감년월은 조회 파라미터라 `검색` 을 눌러야 반영된다 — 입력값과 적용값을 나눈다
  const [yearMonthDraft, setYearMonthDraft] = useTabState("yearMonthDraft", () =>
    dayjs().format("YYYY-MM"),
  );
  const [yearMonth, setYearMonth] = useTabState("yearMonth", yearMonthDraft);
  const [searchText, setSearchText] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);

  const fmDt = toYearMonth(yearMonth);
  const closeMutation = useMonthClosingMutation();
  // 마감할 목록이 있을 때만 `마감` 을 켠다 — 빈 달 · 불러오는 중에는 끈다 (검수3 #99).
  // 아래 목록과 같은 조회라 캐시를 같이 쓴다
  const listQuery = useMonthClosingListQuery(fmDt);
  const canClose =
    !listQuery.isFetching && (listQuery.data?.length ?? 0) > 0;

  /** 확인 팝업 문구 — 적용된 마감년월을 그대로 읽는다 */
  const closingLabel = dayjs(yearMonth).format("YYYY년 M월");

  const handleClose = () => {
    closeMutation.mutate(
      { fmDt },
      {
        onSuccess: (result) => {
          setConfirmClose(false);
          // 프로시저 반환값의 성공 규약이 문서에 없다 — SQL 관례대로 음수만
          // 실패로 본다. 김경식에게 확인 중.
          if (result?.rValue < 0) {
            toast.error(`마감에 실패했습니다. (${result.rValue})`);
            return;
          }
          toast.success(`${closingLabel} 재고마감이 완료되었습니다`);
        },
        onError: (error) => {
          setConfirmClose(false);
          toast.error(extractApiErrorMessage(error, "마감에 실패했습니다."));
        },
      },
    );
  };

  /**
   * 마감년월을 고르기만 하고 `검색` 을 누르지 않으면, 칸에는 새 달이 보이는데
   * 목록과 마감 대상은 아직 앞의 달이다. 되돌릴 수 없는 처리라 그 상태에서는
   * 팝업을 열지 않고, 먼저 조회하도록 알린다 — 언제나 화면에 보이는 달이
   * 마감된다.
   */
  const handleClosingClick = () => {
    if (yearMonthDraft !== yearMonth) {
      toast.info("먼저 [검색] 으로 조회한 뒤 마감해 주세요.");
      return;
    }
    setConfirmClose(true);
  };

  // 시안 리본: 마감 · 인쇄 — 마감은 기본 7종에 없어 화면 고유 버튼이다
  useRegisterRibbon([
    {
      key: "custom",
      id: "monthClosing",
      label: "마감",
      disabled: closeMutation.isPending || !canClose,
      onClick: handleClosingClick,
    },
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout month-closing-page">
      <FilterGroup
        startDate={false}
        endDate={false}
        onSearchChange={setSearchText}
        onSearchClick={() => setYearMonth(yearMonthDraft)}
      >
        <div className="month-closing__filter">
          <span className="filter__label">마감년월</span>
          {/* 마감은 월 단위라 달력을 월까지만 연다 (김경식 2026-09-08) */}
          {/* 시안 6718:69572 — 날짜 칸 123 (다른 화면의 기간 칸과 같은 값) */}
          <DateBox
            width={123}
            displayFormat="yyyy-MM"
            useMaskBehavior
            calendarOptions={{ maxZoomLevel: "year" }}
            value={yearMonthDraft}
            onValueChange={(val) =>
              setYearMonthDraft(dayjs(val as Date).format("YYYY-MM"))
            }
          />
        </div>
      </FilterGroup>
      <main className="container month-closing">
        <ClosingList fmDt={fmDt} searchText={searchText} />
      </main>
      {confirmClose && (
        <ConfirmPopup
          isOpen
          btnCount="double"
          text={`${closingLabel} 재고마감을 하시겠습니까?`}
          okText="마감"
          cancelText="취소"
          confirmDisabled={closeMutation.isPending}
          cancelDisabled={closeMutation.isPending}
          onConfirm={handleClose}
          onCancel={() => setConfirmClose(false)}
        />
      )}
    </div>
  );
};
