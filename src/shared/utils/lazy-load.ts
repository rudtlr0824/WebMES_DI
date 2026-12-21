import { lazy, type LazyExoticComponent, type ComponentType } from "react";

export function lazyNamed<T extends ComponentType<any>>(
  factory: () => Promise<any>,
  exportName: string,
): LazyExoticComponent<T> {
  return lazy(() =>
    factory().then((module) => ({
      default: module[exportName],
    })),
  );
}
