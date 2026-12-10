"use client";

import type { ReactNode } from "react";

import { AppDialog } from "@/components/ui/dialog";
import type { MarketingFormSuccessDetails } from "@/features/marketing-inbound/types";

function emphasis(text: string): ReactNode {
  return <span className="font-semibold text-ink">{text}</span>;
}

function successCopy(details: MarketingFormSuccessDetails): {
  title: string;
  body: ReactNode;
} {
  const name = details.contactName.trim() || "there";
  const school = details.schoolName?.trim();

  switch (details.kind) {
    case "school_registration":
      return {
        title: "Registration submitted",
        body: school ? (
          <>
            Request submitted successfully. Thank you, {emphasis(name)}. We
            received the registration request for {emphasis(school)}. Our team
            will review it and contact you by email.
          </>
        ) : (
          <>
            Request submitted successfully. Thank you, {emphasis(name)}. We
            received your school registration request and will contact you by
            email.
          </>
        ),
      };
    case "contact":
      return {
        title: "Message sent",
        body: (
          <>
            Request submitted successfully. Thank you, {emphasis(name)}. We
            received your message and will reply to your email shortly.
          </>
        ),
      };
    case "free_trial":
      return {
        title: "Free trial request received",
        body: school ? (
          <>
            Request submitted successfully. Thank you, {emphasis(name)}. We
            received the free trial request for {emphasis(school)} and will
            confirm next steps by email.
          </>
        ) : (
          <>
            Request submitted successfully. Thank you, {emphasis(name)}. We
            received your free trial request and will confirm next steps by
            email.
          </>
        ),
      };
    case "demo_booking":
    case "demo_request":
    default:
      return {
        title: "Demo request received",
        body: school ? (
          <>
            Request submitted successfully. Thank you, {emphasis(name)}. We
            received the demo request for {emphasis(school)} and will confirm
            your time by email.
          </>
        ) : (
          <>
            Request submitted successfully. Thank you, {emphasis(name)}. We
            received your demo request and will confirm your time by email.
          </>
        ),
      };
  }
}

type MarketingSuccessDialogProps = {
  open: boolean;
  onClose: () => void;
  details: MarketingFormSuccessDetails | null;
};

export function MarketingSuccessDialog({
  open,
  onClose,
  details,
}: MarketingSuccessDialogProps) {
  if (!details) {
    return null;
  }

  const { title, body } = successCopy(details);

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-paper-elevated transition hover:bg-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
        >
          Done
        </button>
      }
    >
      <div className="flex flex-col items-center text-center">
        <span
          aria-hidden
          className="flex h-14 w-14 items-center justify-center rounded-full bg-teal/10 text-2xl text-teal"
        >
          ✓
        </span>
        <p className="mt-4 text-sm leading-relaxed text-muted">{body}</p>
      </div>
    </AppDialog>
  );
}
