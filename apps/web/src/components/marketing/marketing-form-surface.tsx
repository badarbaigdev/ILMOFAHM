"use client";

import { createContext, useContext } from "react";

export type MarketingFormSurface = "light" | "dark";

const MarketingFormSurfaceContext =
  createContext<MarketingFormSurface>("light");

export function MarketingFormSurfaceProvider({
  value,
  children,
}: {
  value: MarketingFormSurface;
  children: import("react").ReactNode;
}) {
  return (
    <MarketingFormSurfaceContext.Provider value={value}>
      {children}
    </MarketingFormSurfaceContext.Provider>
  );
}

export function useMarketingFormSurface(): MarketingFormSurface {
  return useContext(MarketingFormSurfaceContext);
}
