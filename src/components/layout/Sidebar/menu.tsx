import {
  BanknoteArrowUp,
  BrainCircuit,
  Building2,
  ClipboardList,
  CreditCard,
  DollarSign,
  Group,
  History,
  Info,
  LayoutDashboard,
  Settings,
  Users,
} from "lucide-react";
import React from "react";
import type { User } from "../../../types/user";

export interface NavItem {
  titleKey: string;
  path?: string;
  icon: React.ReactNode;
  roles?: string[];
  orgRoles?: string[];
  children?: NavItem[];
}

export interface NavGroup {
  groupLabelKey: string;
  roles?: string[];
  orgRoles?: string[];
  items: NavItem[];
}

export interface FlatNavItem {
  titleKey: string;
  path: string;
  icon: React.ReactNode;
  groupLabelKey: string;
  parentTitleKey?: string;
}

export function checkMenuAccess(
  user: User | null | undefined,
  allowedRoles?: string[],
  allowedOrgRoles?: string[],
): boolean {
  let roleMatch = true;
  if (allowedRoles && allowedRoles.length > 0) {
    roleMatch = allowedRoles.some((role) => user?.roles?.includes(role));
  }

  let orgRoleMatch = true;
  if (allowedOrgRoles && allowedOrgRoles.length > 0) {
    orgRoleMatch = allowedOrgRoles.includes(
      user?.organizationRole?.toString() || "",
    );
  }

  if (allowedRoles && allowedOrgRoles) return roleMatch && orgRoleMatch;

  return allowedRoles ? roleMatch : orgRoleMatch;
}

export function getAuthorizedMenuGroups(
  user: User | null | undefined,
): NavGroup[] {
  return menuConfig
    .map((group) => {
      if (!checkMenuAccess(user, group.roles, group.orgRoles)) return null;

      const filteredItems = group.items
        .map((item) => {
          if (!checkMenuAccess(user, item.roles, item.orgRoles)) return null;

          if (item.children) {
            const filteredChildren = item.children.filter((child) =>
              checkMenuAccess(user, child.roles, child.orgRoles),
            );

            if (filteredChildren.length === 0) return null;

            return { ...item, children: filteredChildren };
          }

          return item;
        })
        .filter(Boolean) as NavItem[];

      if (filteredItems.length === 0) return null;

      return { ...group, items: filteredItems };
    })
    .filter(Boolean) as NavGroup[];
}

export function getAuthorizedFlatMenus(
  user: User | null | undefined,
): FlatNavItem[] {
  return getAuthorizedMenuGroups(user).flatMap((group) =>
    group.items.flatMap((item) => {
      if (item.children && item.children.length > 0) {
        return item.children
          .filter((child): child is NavItem & { path: string } => !!child.path)
          .map((child) => ({
            titleKey: child.titleKey,
            path: child.path,
            icon: child.icon,
            groupLabelKey: group.groupLabelKey,
            parentTitleKey: item.titleKey,
          }));
      }

      if (!item.path) return [];

      return [
        {
          titleKey: item.titleKey,
          path: item.path,
          icon: item.icon,
          groupLabelKey: group.groupLabelKey,
        },
      ];
    }),
  );
}

export const menuConfig: NavGroup[] = [
  {
    groupLabelKey: "sidebar.mainMenu",
    items: [
      {
        titleKey: "sidebar.overview",
        path: "/dashboard",
        icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      },
      {
        titleKey: "sidebar.psychTest",
        icon: <BrainCircuit className="w-4 h-4 shrink-0" />,
        children: [
          {
            titleKey: "sidebar.testList",
            path: "/test",
            icon: <ClipboardList className="w-4 h-4 shrink-0" />,
          },
          {
            titleKey: "sidebar.history",
            path: "/test-history",
            icon: <History className="w-4 h-4 shrink-0" />,
          },
        ],
      },
      {
        titleKey: "sidebar.billing",
        path: "/billing",
        icon: <CreditCard className="w-4 h-4 shrink-0" />,
      },
    ],
  },
  {
    groupLabelKey: "sidebar.organization",
    roles: ["ORGANIZATION"],
    items: [
      {
        titleKey: "sidebar.organization-info",
        path: "/organization-info",
        icon: <Info className="w-4 h-4 shrink-0" />,
      },
      {
        titleKey: "sidebar.teamMembers",
        path: "/members",
        orgRoles: ["owner", "admin"],
        icon: <Users className="w-4 h-4 shrink-0" />,
      },
      {
        titleKey: "sidebar.organizationSettings",
        path: "/settings",
        orgRoles: ["owner", "admin"],
        icon: <Building2 className="w-4 h-4 shrink-0" />,
      },
    ],
  },
  {
    groupLabelKey: "sidebar.system",
    roles: ["SUPERADMIN"],
    items: [
      {
        titleKey: "sidebar.users",
        path: "/users",
        icon: <Users className="w-4 h-4 shrink-0" />,
      },
      {
        titleKey: "sidebar.organizations",
        path: "/organizations",
        icon: <Group className="w-4 h-4 shrink-0" />,
      },
      {
        titleKey: "sidebar.subscription-plan",
        path: "/subscription-plan-management",
        icon: <DollarSign className="w-4 h-4 shrink-0" />,
      },
      {
        titleKey: "sidebar.transactions",
        path: "/transactions",
        icon: <BanknoteArrowUp className="w-4 h-4 shrink-0" />,
      },
      {
        titleKey: "sidebar.test-management",
        path: "/test-management",
        icon: <BrainCircuit className="w-4 h-4 shrink-0" />,
      },
      // settings-app
      {
        titleKey: "sidebar.settingsApp",
        path: "/settings-app",
        icon: <Settings className="w-4 h-4 shrink-0" />,
      },
    ],
  },
];
