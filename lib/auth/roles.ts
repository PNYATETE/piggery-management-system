export type UserRole = "owner" | "manager" | "attendant" | "veterinarian";

// Define what each role can access
export const rolePermissions: Record<UserRole, string[]> = {
  owner: [
    "view_all_pigs",
    "view_all_records",
    "view_all_analytics",
    "view_all_finances",
    "manage_users",
    "manage_settings",
    "manage_breeding",
    "manage_sales",
    "manage_health",
    "manage_feeding",
    "manage_tasks",
    "manage_pens",
  ],
  manager: [
    "view_all_pigs",
    "view_all_records",
    "view_all_analytics",
    "view_all_finances",
    "manage_users",
    "manage_breeding",
    "manage_sales",
    "manage_health",
    "manage_feeding",
    "manage_tasks",
    "manage_pens",
  ],
  veterinarian: [
    "view_all_pigs",
    "view_all_health",
    "manage_health",
    "manage_feeding",
  ],
  attendant: [
    "view_assigned_pigs",
    "view_assigned_tasks",
    "manage_assigned_tasks",
    "manage_feeding",
  ],
};

export const canView = (role: UserRole, resource: string): boolean => {
  return rolePermissions[role]?.includes(resource) ?? false;
};

export const canViewAllData = (role: UserRole): boolean => {
  return role === "owner" || role === "manager";
};

export const canManageUsers = (role: UserRole): boolean => {
  return role === "owner" || role === "manager";
};

export const canViewFinances = (role: UserRole): boolean => {
  return role === "owner" || role === "manager";
};
