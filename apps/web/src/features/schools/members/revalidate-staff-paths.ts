import { revalidatePath } from "next/cache";

export function revalidateSchoolStaffPaths(schoolId: string) {
  revalidatePath("/school/members");
  revalidatePath(`/school/members?school=${schoolId}`);
  revalidatePath("/school/teachers");
  revalidatePath(`/school/teachers?school=${schoolId}`);
  revalidatePath("/school/billing");
  revalidatePath(`/school/billing?school=${schoolId}`);
  revalidatePath("/school");
}
