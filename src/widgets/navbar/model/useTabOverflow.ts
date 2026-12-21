import { useLayoutEffect, useRef, useState } from "react";

export const useTabsOverflow = <T>(items: T[]) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<Map<string, number>>(new Map());

  const [visible, setVisible] = useState<T[]>([]);
  const [overflow, setOverflow] = useState<T[]>([]);

  useLayoutEffect(() => {
    if (!containerRef.current) return;

    const containerWidth = containerRef.current.offsetWidth;
    let usedWidth = 0;

    const nextVisible: T[] = [];
    const nextOverflow: T[] = [];

    for (const item of items) {
      const width = itemsRef.current.get((item as any).id) ?? 0;

      if (usedWidth + width <= containerWidth) {
        usedWidth += width;
        nextVisible.push(item);
      } else {
        nextOverflow.push(item);
      }
    }

    setVisible(nextVisible);
    setOverflow(nextOverflow);
  }, [items]);

  return {
    containerRef,
    itemsRef,
    visible,
    overflow,
  };
};
