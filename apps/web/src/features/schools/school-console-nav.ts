import type { ConsoleNavGroup } from "@/components/shell/console-nav-model";
import type { SchoolRole } from "@/features/schools/authorization";
import {
  schoolRoleHasPermission,
  type SchoolPermission,
} from "@/features/schools/permissions";

type SchoolNavItemDef = {
  href: string;
  label: string;
  exact?: boolean;
  permission: SchoolPermission;
};

type SchoolNavGroupDef = {
  label: string;
  items: SchoolNavItemDef[];
};

const SCHOOL_CONSOLE_NAV_DEF: SchoolNavGroupDef[] = [
  {
    label: "Overview",
    items: [
      {
        href: "/school",
        label: "Dashboard",
        exact: true,
        permission: "school.read",
      },
    ],
  },
  {
    label: "People",
    items: [
      {
        href: "/school/students",
        label: "Students",
        permission: "student.read",
      },
      {
        href: "/school/guardians",
        label: "Guardians",
        permission: "guardian.read",
      },
      {
        href: "/school/teachers",
        label: "Teachers",
        permission: "teacher.read",
      },
      {
        href: "/school/members",
        label: "Staff & roles",
        permission: "membership.read",
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        href: "/school/academic",
        label: "Classes",
        permission: "academic.read",
      },
      {
        href: "/school/timetable",
        label: "Timetable",
        permission: "academic.read",
      },
      {
        href: "/school/attendance",
        label: "Attendance",
        permission: "attendance.read",
      },
      { href: "/school/exams", label: "Exams", permission: "exam.read" },
      { href: "/school/fees", label: "Fees", permission: "fee.read" },
      {
        href: "/school/inventory",
        label: "Inventory",
        permission: "inventory.read",
      },
    ],
  },
  {
    label: "School",
    items: [
      {
        href: "/school/settings",
        label: "School profile",
        permission: "school.settings.manage",
      },
      {
        href: "/school/billing",
        label: "Plan & billing",
        permission: "school.settings.manage",
      },
      {
        href: "/school/account",
        label: "My account",
        permission: "school.read",
      },
      {
        href: "/school/leave",
        label: "Leave",
        permission: "leave.read",
      },
      {
        href: "/school/setup",
        label: "Setup",
        permission: "school.setup.manage",
      },
      {
        href: "/school/logs",
        label: "Logs",
        permission: "school.log.read",
      },
    ],
  },
];

const SCHOOL_GROUP_DEFAULT_OPEN: Partial<Record<string, boolean>> = {
  People: true,
  Operations: true,
};

export function schoolConsoleNavForRole(role: SchoolRole): ConsoleNavGroup[] {
  return SCHOOL_CONSOLE_NAV_DEF.map((group) => ({
    label: group.label,
    defaultOpen: SCHOOL_GROUP_DEFAULT_OPEN[group.label],
    items: group.items
      .filter((item) => schoolRoleHasPermission(role, item.permission))
      .map(({ href, label, exact }) => ({ href, label, exact })),
  })).filter((group) => group.items.length > 0);
}

/**
 * Signed-in users without a school membership: show the full module list
 * disabled so the console layout matches post-provision navigation.
 */
export function schoolConsoleNavForProspect(): ConsoleNavGroup[] {
  return schoolConsoleNavForRole("owner").map((group) => ({
    label: group.label,
    items: group.items.map((item) => ({
      ...item,
      disabled: item.href !== "/school/account",
    })),
  }));
}
