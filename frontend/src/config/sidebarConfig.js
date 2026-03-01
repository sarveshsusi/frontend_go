import {
  Home,
  Users,
  Package,
  UserCircle,
  Ticket,
  Settings,
  Shield,
  UserPlus,
  Building2,
  Plus,
  ChevronDown,
  FileText,
  Calendar,
  RefreshCw
} from "lucide-react";

export const SIDEBAR_ITEMS = [
  /* =====================
     DASHBOARD - Role-specific paths
  ====================== */
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: Home,
    roles: ["admin"],
  },
  {
    label: "Dashboard",
    path: "/support/dashboard",
    icon: Home,
    roles: ["support"],
  },
  {
    label: "Dashboard",
    path: "/customer/dashboard",
    icon: Home,
    roles: ["customer"],
  },

  /* =====================
     ADMIN MANAGEMENT (COLLAPSIBLE)
  ====================== */
  {
    label: "Management",
    icon: Shield,
    roles: ["admin"],
    children: [
      {
        label: "Admin Users",
        path: "/admin/users",
        roles: ["admin"],
      },
      {
        label: "Companies",
        path: "/admin/companies",
        roles: ["admin"],
      },
      {
        label: "Solutions",
        path: "/admin/solutions",
        roles: ["admin"],
      },
      {
        label: "Customer Solutions",
        path: "/admin/customer-solutions",
        roles: ["admin"],
      },
    ],
  },

  /* =====================
     TICKETS (COLLAPSIBLE - ALL ROLES)
  ====================== */
  {
    label: "Tickets",
    icon: Ticket,
    roles: ["admin", "support", "customer"],
    children: [
      {
        label: "Ticket Review",
        path: "/admin/tickets",
        roles: ["admin"],
      },
      {
        label: "Create Ticket",
        path: "/admin/tickets/new",
        roles: ["admin"],
      },
      {
        label: "My Tickets",
        path: "/support/tickets",
        roles: ["support"],
      },
      {
        label: "My Tickets",
        path: "/customer/tickets",
        roles: ["customer"],
      },
      {
        label: "Create Ticket",
        path: "/tickets/new",
        roles: ["customer"],
      },
    ],
  },

  /* =====================
     CUSTOMER SOLUTIONS
  ====================== */
  {
    label: "Solutions",
    path: "/customer/solutions",
    icon: Package,
    roles: ["customer"],
  },

  /* =====================
     SUPPORT AMC DASHBOARD
  ====================== */
  {
    label: "My AMCs",
    path: "/support/amc-dashboard",
    icon: Calendar,
    roles: ["support"],
  },

  /* =====================
     SUPPORT REPORTS
  ====================== */
  {
    label: "Support Reports",
    path: "/support/reports",
    icon: FileText,
    roles: ["support"],
  },

  /* =====================
     ADMIN REPORTS
  ====================== */
  {
    label: "Reports",
    path: "/admin/reports",
    icon: FileText,
    roles: ["admin"],
  },

  /* =====================
     CONTRACTS (AMC/WARRANTY)
  ====================== */
  {
    label: "Contracts",
    icon: Calendar,
    roles: ["admin"],
    children: [
      {
        label: "AMC Contracts",
        path: "/admin/contracts/amc",
        roles: ["admin"],
      },
      {
        label: "Warranty",
        path: "/admin/contracts/warranty",
        roles: ["admin"],
      },
    ],
  },

  /* =====================
     AMC SCHEDULER
  ====================== */
  {
    label: "AMC Scheduler",
    path: "/admin/amc-scheduler",
    icon: Calendar,
    roles: ["admin"],
  },
];
