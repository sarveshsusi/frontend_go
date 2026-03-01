import { NavLink, useLocation } from "react-router-dom";
import { Menu, Home, Plus, FileText, Calendar } from "lucide-react";
import { useSidebar } from "./useSidebar";
import { useAuth } from "../../auth/useAuth";

export default function MobileBottomNav() {
  const { setOpen } = useSidebar();
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const role = user.role.toLowerCase();

  // Define mobile nav items with most-used pages (no collapsible items)
  const mobileNavItems = [
    {
      label: "Dashboard",
      icon: Home,
      path: role === "admin" ? "/dashboard" 
            : role === "support" ? "/support/dashboard"
            : "/customer/dashboard",
      roles: ["admin", "support", "customer"],
    },
    {
      label: "Ticket",
      icon: Plus,
      path: role === "customer" ? "/tickets/new" : "/admin/tickets/new",
      roles: ["admin", "customer"],
    },
    {
      label: "Reports",
      icon: FileText,
      path: "/admin/reports",
      roles: ["admin"],
    },
    {
      label: "Contracts",
      icon: Calendar,
      path: "/admin/contracts/amc",
      roles: ["admin"],
    },
  ];

  // Filter items based on user role
  const filteredItems = mobileNavItems.filter(item => 
    item.roles.includes(role)
  ).slice(0, 3); // Show only first 3 items + menu

  const NavItem = ({ item }) => {
    const isActive = location.pathname === item.path;
    const IconComponent = item.icon;

    return (
      <NavLink
        to={item.path}
        onClick={() => setOpen(false)}
        className={`
          flex flex-col items-center justify-center gap-1.5 px-2 py-2
          w-full h-full rounded-t-lg transition-all duration-200 ease-in-out
          ${
            isActive
              ? "text-blue-600 bg-blue-50 border-t-2 border-blue-600"
              : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
          }
        `}
      >
        <IconComponent className="h-5 w-5" strokeWidth={2.5} />
        <span className="text-xs font-semibold text-center">{item.label}</span>
      </NavLink>
    );
  };

  return (
    <nav
      className="
        fixed bottom-0 left-0 right-0 z-50
        bg-white border-t border-gray-200/60
        flex justify-around items-center
        h-20 lg:h-16
        shadow-2xl shadow-gray-900/5
        lg:hidden
        pb-safe
        gap-1 px-1
      "
    >
      {filteredItems.map(item => (
        <div key={item.path} className="flex-1 h-full">
          <NavItem item={item} />
        </div>
      ))}

      {/* MENU BUTTON (4th ITEM) */}
      <div className="flex-1 h-full">
        <button
          onClick={() => setOpen(true)}
          className={`
            flex flex-col items-center justify-center gap-1.5 px-2 py-2
            w-full h-full rounded-t-lg transition-all duration-200
            text-gray-600 hover:text-gray-800 hover:bg-gray-50
          `}
        >
          <Menu className="h-5 w-5" strokeWidth={2.5} />
          <span className="text-xs font-semibold text-center">Menu</span>
        </button>
      </div>
    </nav>
  );
}
