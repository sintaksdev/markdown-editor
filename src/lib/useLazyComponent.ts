import { useEffect, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';

/** Loads a component chunk on demand and keeps it once resolved. */
export const useLazyComponent = <Props,>(
  loader: () => Promise<{ default: ComponentType<Props> }>,
  active: boolean,
): ComponentType<Props> | null => {
  const [component, setComponent] = useState<ComponentType<Props> | null>(null);

  useEffect(() => {
    if (!active || component) return;
    let cancelled = false;
    void loader().then((module) => {
      if (!cancelled) setComponent(() => module.default);
    });
    return () => {
      cancelled = true;
    };
  }, [active, component, loader]);

  return component;
};
