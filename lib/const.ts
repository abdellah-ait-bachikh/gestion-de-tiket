import {
  LayoutDashboard,
  Ticket,
  Users,
  Building2,
  FileText,
  LogOut,
} from "lucide-react";

export interface NavItem {
  name: string;
  href: string;
  icon: any;
  roles?: ("super_admin" | "admin" | "employe")[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    name: "Accueil",
    href: "/",
    icon: LayoutDashboard,
    roles: ["super_admin", "admin", "employe"],
  },
  {
    name: "Tickets",
    href: "/missions",
    icon: Ticket,
    roles: ["super_admin", "admin", "employe"],
  },
  {
    name: "Divisions",
    href: "/divisions",
    icon: Building2,
    roles: ["super_admin"],
  }, 
  {
    name: "Utilisateurs",
    href: "/users",
    icon: Users,
    roles: ["super_admin", "admin"],
  },
  {
    name: "Journaux",
    href: "/logs",
    icon: FileText,
    roles: ["super_admin"],
  },
];