# ADR-0010: School staff RBAC (principal, teacher, accountant)

## Status

Accepted — phased delivery.

## Context

ILMOFAHM already has school memberships (`owner`, `admin`, `teacher`, `accountant`, `staff`), invite flows, an app-layer permission matrix (`apps/web/src/features/schools/permissions.ts`), and RLS keyed on `is_school_manager()` / `is_active_school_member()`. Teachers could read all students in a school; navigation and the school home page were not role-specific.

Product requires separate dashboards, a tightened permission matrix, class-scoped teacher access, principal-managed staff and class assignments, and enforcement at API + database layers.

## Decision

Deliver RBAC in phases inside the existing modular monolith. Reuse `school_memberships` as the login/role source of truth; add `school_teacher_section_assignments` for class scope.

| Phase | Scope |
| ----- | ----- |
| **1 (this ADR)** | Permission matrix alignment; `school_teacher_section_assignments`; SQL helpers (`teacher_can_access_student`, `can_read_school_student`); student/enrolment/guardian **read** RLS; selected student/guardian **write** RPCs; staff UI to assign sections; filtered school nav; role-specific dashboard shells; app-layer `authorizeSchoolStudent`. |
| **2** | Delivered in `20261209160000_school_rbac_phase2_attendance_fees.sql`: attendance session/marks RLS + RPC section scope; fee table read restricted to fee managers; `update_school_guardian` for assigned teachers; settings/setup page guards; attendance UI section filter. |
| **3** | Delivered in `20261209180000_school_rbac_phase3_staff_ops.sql` + app wiring: managers read `school_password_recovery_requests` and submit `request_school_staff_password_recovery`; staff audit activity on Members; guardian unlink / enrolment withdraw RPCs respect class-scoped teachers; academic Classes page section filter for teachers. |

`owner` and `admin` are treated as **school principal / administrator** (full school access) for the permission matrix.

## Consequences

- Teachers without section assignments see no students until a principal assigns classes.
- Existing pgTAP fixtures that assume school-wide teacher reads must assign a section first.
- Further modules must call scoped helpers rather than relying on membership-only RLS.

## References

- `supabase/migrations/20261209140000_school_teacher_section_rbac.sql`
- `supabase/migrations/20261209160000_school_rbac_phase2_attendance_fees.sql`
- `supabase/migrations/20261209180000_school_rbac_phase3_staff_ops.sql`
- `apps/web/src/features/schools/permissions.ts`
- `apps/web/src/features/schools/school-console-nav.ts`