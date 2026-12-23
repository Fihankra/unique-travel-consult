// Everything a staff role can be allowed to do. Keep in step with has_permission() checks in
// supabase/migrations (0007_staff_roles.sql). The built-in Admin role has all of these, plus
// managing the team and roles, which no other role can be given.
export const permissionGroups = [
  {
    title: "Leads",
    items: [
      { key: "leads.view", label: "View leads", hint: "Free eligibility checks and their notes." },
      { key: "leads.manage", label: "Work on leads", hint: "Change status, take ownership and add notes." },
    ],
  },
  {
    title: "Messages",
    items: [
      { key: "messages.view", label: "View messages", hint: "Contact form messages and their notes." },
      { key: "messages.manage", label: "Work on messages", hint: "Change status, take ownership and add notes." },
    ],
  },
  {
    title: "Insights",
    items: [
      { key: "analytics.view", label: "View analytics", hint: "Visits, pages, sources, countries and devices." },
      { key: "security.view", label: "View security", hint: "Visitor IP addresses and blocked attacks. Needs View analytics." },
    ],
  },
  {
    title: "Website",
    items: [
      { key: "content.manage", label: "Manage website content", hint: "Universities, partners, credentials, stories and blog." },
    ],
  },
] as const;

export type Permission = (typeof permissionGroups)[number]["items"][number]["key"];
export type PermissionItem = { key: Permission; label: string; hint: string };

export const permissionItems: PermissionItem[] = permissionGroups.flatMap((g) => g.items as readonly PermissionItem[]);

export const allPermissions: Permission[] = permissionItems.map((i) => i.key);

export const isPermission = (v: string): v is Permission => (allPermissions as string[]).includes(v);

export const permissionLabel = (key: string) => permissionItems.find((i) => i.key === key)?.label ?? key;
