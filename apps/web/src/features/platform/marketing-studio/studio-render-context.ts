import type {
  EmailStudioConfig,
  StudioDocumentOptions,
  StudioRenderContext,
} from "./studio-types";
import {
  defaultEmailStudioConfig,
  defaultStudioDocumentOptions,
} from "./studio-defaults";

export function normalizeStudioRenderContext(
  input?: StudioRenderContext | Partial<StudioDocumentOptions>,
): { document: StudioDocumentOptions; email: EmailStudioConfig } {
  if (!input) {
    return {
      document: defaultStudioDocumentOptions(),
      email: defaultEmailStudioConfig(),
    };
  }

  if ("document" in input || "email" in input) {
    const ctx = input as StudioRenderContext;
    const baseDoc = defaultStudioDocumentOptions();
    const baseEmail = defaultEmailStudioConfig();
    return {
      document: {
        contact: { ...baseDoc.contact, ...ctx.document?.contact },
        typography: { ...baseDoc.typography, ...ctx.document?.typography },
      },
      email: {
        includes: { ...baseEmail.includes, ...ctx.email?.includes },
        schoolLogoUrl: ctx.email?.schoolLogoUrl ?? baseEmail.schoolLogoUrl,
      },
    };
  }

  const legacy = input as Partial<StudioDocumentOptions>;
  const base = defaultStudioDocumentOptions();
  return {
    document: {
      contact: { ...base.contact, ...legacy.contact },
      typography: { ...base.typography, ...legacy.typography },
    },
    email: defaultEmailStudioConfig(),
  };
}
