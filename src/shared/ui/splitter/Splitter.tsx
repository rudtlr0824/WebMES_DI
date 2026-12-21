import { useState, type HTMLAttributes } from "react";
import "./styles.scss";

export type SplitterProps = HTMLAttributes<HTMLDivElement> & {
  orientation?: "vertical" | "horizontal";
  isDragging?: boolean;
};

export const Splitter = ({
  orientation = "vertical",
  isDragging = false,
  className,
  ...props
}: SplitterProps) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <div
      tabIndex={0}
      className={[
        "splitter",
        `splitter--${orientation}`,
        (isDragging || isFocused) && "splitter--active",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={
        orientation === "vertical" ? "패널 너비 조절" : "패널 높이 조절"
      }
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      {...props}
    />
  );
};

// Keep the existing self-inspection screen compatible while callers migrate.
export const SampleSplitter = Splitter;
