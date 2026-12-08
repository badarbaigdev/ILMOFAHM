"use client";

import { useEffect, useRef, useState } from "react";

import type { MarketingFormSuccessDetails } from "@/features/marketing-inbound/types";

type SuccessState = {
  success?: MarketingFormSuccessDetails | null;
};

export function useMarketingSuccessDialog(state: SuccessState) {
  const [open, setOpen] = useState(false);
  const lastDetails = useRef<MarketingFormSuccessDetails | null>(null);
  const seenKey = useRef<string | null>(null);

  useEffect(() => {
    const details = state.success;
    if (!details) {
      return;
    }

    const key = `${details.kind}:${details.contactName}:${details.schoolName ?? ""}`;
    if (key === seenKey.current) {
      return;
    }

    seenKey.current = key;
    lastDetails.current = details;
    setOpen(true);
  }, [state.success]);

  const details = state.success ?? lastDetails.current;

  return {
    open,
    details,
    close: () => setOpen(false),
  };
}
