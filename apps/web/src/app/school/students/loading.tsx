import { SectionSkeleton } from "@/components/ui/section-skeleton";

export default function SchoolStudentsLoading() {
  return (
    <div className="mt-8">
      <SectionSkeleton rows={5} />
    </div>
  );
}
