import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type RefObject,
} from "react";
import { useResizable } from "react-resizable-layout";
import { Splitter } from "../splitter/Splitter";
import "./styles.scss";
import type { ResizableLayoutProps } from "./types";

type ResizablePanesProps = ResizableLayoutProps & {
  containerRef: RefObject<HTMLElement>;
  containerSize: number;
};

const ResizablePanes = ({
  first,
  second,
  axis = "x",
  initialRatio = 0.5,
  initialFirstSize,
  lockFirstSize,
  minFirstSize = 320,
  minSecondSize = 320,
  splitterSize = 8,
  containerRef,
  containerSize,
}: ResizablePanesProps) => {
  const maxFirstSize = Math.max(
    minFirstSize,
    containerSize - splitterSize - minSecondSize,
  );
  const initialSize = Math.min(
    maxFirstSize,
    Math.max(
      minFirstSize,
      initialFirstSize ??
        Math.round((containerSize - splitterSize) * initialRatio),
    ),
  );
  const { position, isDragging, separatorProps, setPosition } = useResizable({
    axis,
    initial: initialSize,
    min: minFirstSize,
    max: maxFirstSize,
    containerRef,
  });

  useEffect(() => {
    if (position > maxFirstSize) setPosition(maxFirstSize);
  }, [maxFirstSize, position, setPosition]);

  const locked = lockFirstSize !== undefined;
  const firstSize = locked ? lockFirstSize : position;
  const firstPaneStyle: CSSProperties =
    axis === "x" ? { width: firstSize } : { height: firstSize };

  return (
    <>
      <div
        className="resizable-layout__pane resizable-layout__pane--first"
        style={firstPaneStyle}
      >
        {first}
      </div>
      <Splitter
        {...(locked ? {} : (separatorProps as HTMLAttributes<HTMLDivElement>))}
        orientation={axis === "x" ? "vertical" : "horizontal"}
        isDragging={isDragging}
        className={locked ? "splitter--locked" : undefined}
      />
      <div className="resizable-layout__pane resizable-layout__pane--second">
        {second}
      </div>
    </>
  );
};

export const ResizableLayout = ({
  axis = "x",
  className,
  ...props
}: ResizableLayoutProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      setContainerSize(axis === "x" ? rect.width : rect.height);
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [axis]);

  return (
    <div
      ref={containerRef}
      className={[
        "resizable-layout",
        `resizable-layout--${axis}`,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {containerSize > 0 && (
        <ResizablePanes
          {...props}
          axis={axis}
          containerRef={containerRef as RefObject<HTMLElement>}
          containerSize={containerSize}
        />
      )}
    </div>
  );
};
