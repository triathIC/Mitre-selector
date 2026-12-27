import { useEffect, useState, type ReactNode } from "react";

export interface ClientOnlyProps {
  /** Render function, so nothing inside runs during pre-rendering. */
  children: () => ReactNode;
  fallback?: ReactNode;
}

/**
 * Renders its children only in the browser, after hydration. The pre-rendered
 * page and the first client render both show `fallback`, so they match.
 */
export function ClientOnly({ children, fallback = null }: ClientOnlyProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return <>{mounted ? children() : fallback}</>;
}
