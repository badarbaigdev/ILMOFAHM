"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { LoadingOverlay } from "@/components/ui/loading-overlay";

type NavigationLoadingContextValue = {
  startNavigation: (message?: string) => void;
  navigationPending: boolean;
};

const NavigationLoadingContext =
  createContext<NavigationLoadingContextValue | null>(null);

export function NavigationLoadingProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? "";

  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("Loading…");

  useEffect(() => {
    setPending(false);
  }, [pathname, searchKey]);

  const startNavigation = useCallback((nextMessage?: string) => {
    setMessage(nextMessage?.trim() || "Loading…");
    setPending(true);
  }, []);

  const value = useMemo(
    () => ({
      startNavigation,
      navigationPending: pending,
    }),
    [pending, startNavigation],
  );

  return (
    <NavigationLoadingContext.Provider value={value}>
      {children}
      <LoadingOverlay active={pending} message={message} scope="fullscreen" />
    </NavigationLoadingContext.Provider>
  );
}

export function useNavigationLoading(): NavigationLoadingContextValue {
  const ctx = useContext(NavigationLoadingContext);
  if (!ctx) {
    return {
      startNavigation: () => {},
      navigationPending: false,
    };
  }
  return ctx;
}
