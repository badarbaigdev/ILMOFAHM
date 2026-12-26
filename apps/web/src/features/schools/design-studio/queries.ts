import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { parseSchoolDesignStudioSettings } from "./parse-settings";
import type { SchoolDesignBrandContext, SchoolDesignStudioSettings } from "./types";

export async function loadSchoolDesignStudioSettings(supabase: SupabaseClient, schoolId: string): Promise<SchoolDesignStudioSettings> {
  const { data, error } = await supabase.from("schools").select("design_studio_settings").eq("id", schoolId).maybeSingle();

  if (error) {
    throw new Error("Could not load design studio settings.");
  }

  return parseSchoolDesignStudioSettings(data?.design_studio_settings);
}

export function schoolBrandForDesignStudio(school: {
  name: string;
  brandDisplayName: string | null;
  brandPrimaryColor: string | null;
  brandLogoUrl: string | null;
  email: string | null;
  phone: string | null;
  addressLine1: string | null;
  city: string | null;
}): SchoolDesignBrandContext {
  return {
    schoolName: school.name,
    brandDisplayName: school.brandDisplayName,
    brandPrimaryColor: school.brandPrimaryColor,
    brandLogoUrl: school.brandLogoUrl,
    email: school.email,
    phone: school.phone,
    addressLine1: school.addressLine1,
    city: school.city,
  };
}
