"use server";

import type { TrialFormValues } from "@/features/marketing/validate";
import { submitMarketingLead } from "@/features/marketing-inbound/actions";
import type { SubmitMarketingLeadState } from "@/features/marketing-inbound/types";
import { initialSubmitMarketingLeadState } from "@/features/marketing-inbound/types";
import {
  type ContactFormValues,
  type DemoFormValues,
  type FieldErrors,
  validateContactForm,
  validateDemoForm,
  validateTrialForm,
} from "@/features/marketing/validate";

export async function submitContactLeadFromForm(
  _prev: SubmitMarketingLeadState,
  formData: FormData,
): Promise<SubmitMarketingLeadState> {
  const values: ContactFormValues = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
  };
  const errors = validateContactForm(values);
  if (Object.keys(errors).length > 0) {
    return {
      ...initialSubmitMarketingLeadState,
      fieldErrors: errors,
      error: "Please correct the highlighted fields.",
    };
  }
  const honeypot = String(formData.get("website") ?? "");
  return submitMarketingLead({
    kind: "contact",
    contactName: values.name,
    contactEmail: values.email,
    subject: values.subject,
    message: values.message,
    sourcePath: "/contact",
    honeypot,
  });
}

export async function submitFreeTrialLeadFromForm(
  _prev: SubmitMarketingLeadState,
  formData: FormData,
): Promise<SubmitMarketingLeadState> {
  const values: TrialFormValues = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    schoolName: String(formData.get("schoolName") ?? ""),
    schoolWebsite: String(formData.get("schoolWebsite") ?? ""),
    city: String(formData.get("city") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    studentCount: String(formData.get("studentCount") ?? ""),
    branchCount: String(formData.get("branchCount") ?? ""),
    existingSystem: String(formData.get("existingSystem") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    scheduleMode:
      formData.get("scheduleMode") === "message" ? "message" : "schedule",
    preferredWeekday: String(formData.get("preferredWeekday") ?? ""),
    preferredTime: String(formData.get("preferredTime") ?? ""),
  };
  const errors = validateTrialForm(values);
  if (Object.keys(errors).length > 0) {
    return {
      ...initialSubmitMarketingLeadState,
      fieldErrors: errors as FieldErrors,
      error: "Please correct the highlighted fields.",
    };
  }
  return submitMarketingLead({
    kind: "free_trial",
    contactName: values.name,
    contactEmail: values.email,
    contactPhone: values.phone,
    schoolName: values.schoolName,
    city: values.city,
    message: values.notes,
    payload: {
      schoolWebsite: values.schoolWebsite,
      studentCount: values.studentCount,
      branchCount: values.branchCount,
      existingSystem: values.existingSystem,
      scheduleMode: values.scheduleMode,
      preferredWeekday: values.preferredWeekday,
      preferredTime: values.preferredTime,
    },
    sourcePath: "/free-trial",
    honeypot: String(formData.get("website") ?? ""),
  });
}

export async function submitDemoBookingFromForm(
  _prev: SubmitMarketingLeadState,
  formData: FormData,
): Promise<SubmitMarketingLeadState> {
  const values: DemoFormValues = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    schoolName: String(formData.get("schoolName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    preferredTime: String(formData.get("preferredTime") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  };
  const errors = validateDemoForm(values);
  if (Object.keys(errors).length > 0) {
    return {
      ...initialSubmitMarketingLeadState,
      fieldErrors: errors,
      error: "Please correct the highlighted fields.",
    };
  }
  return submitMarketingLead({
    kind: "demo_booking",
    contactName: values.name,
    contactEmail: values.email,
    contactPhone: values.phone,
    schoolName: values.schoolName,
    message: values.notes,
    payload: {
      preferredTime: values.preferredTime,
      calendarDay: String(formData.get("calendarDay") ?? ""),
      calendarSlot: String(formData.get("calendarSlot") ?? ""),
    },
    sourcePath: "/demo",
    honeypot: String(formData.get("website") ?? ""),
  });
}
