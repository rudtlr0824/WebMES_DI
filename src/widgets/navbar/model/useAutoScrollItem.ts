import { useEffect, useRef, type DependencyList } from "react";

type UseAutoScrollItemOptions = {
  edgeOffset?: number;
  behavior?: ScrollBehavior;
};

export const useAutoScrollItem = <
  TContainer extends HTMLElement = HTMLElement,
  TItem extends HTMLElement = HTMLElement,
>(
  deps: DependencyList,
  options: UseAutoScrollItemOptions = {},
) => {
  const { edgeOffset = 48, behavior = "smooth" } = options;

  const scrollContainerRef = useRef<TContainer | null>(null);
  const activeItemRef = useRef<TItem | null>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const activeItem = activeItemRef.current;

    if (!container || !activeItem) return;

    const containerLeft = container.scrollLeft;
    const containerRight = containerLeft + container.clientWidth;

    const itemLeft = activeItem.offsetLeft;
    const itemRight = itemLeft + activeItem.offsetWidth;

    const isTooLeft = itemLeft < containerLeft + edgeOffset;
    const isTooRight = itemRight > containerRight - edgeOffset;

    if (isTooLeft || isTooRight) {
      container.scrollTo({
        left: itemLeft - container.clientWidth / 2 + activeItem.offsetWidth / 2,
        behavior,
      });
    }
  }, deps);

  return {
    scrollContainerRef,
    activeItemRef,
  };
};
