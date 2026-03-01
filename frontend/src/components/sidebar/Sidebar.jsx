import { useRef, useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sidebar as RadixSidebar,
  SidebarContent,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarFooter,
} from "../ui/sidebar";

import { NavLink, useLocation } from "react-router-dom";
import { Menu, X, ChevronDown } from "lucide-react";
import { useSidebar } from "./useSidebar";
import { useAuth } from "../../auth/useAuth";
import { SIDEBAR_ITEMS } from "../../config/sidebarConfig";
import { SidebarProfile } from "./SidebarProfile";

export default function Sidebar() {
  const img1 = "https://ik.imagekit.io/cj2po8igx/EMERD/vs.png?updatedAt=1771397043439"
  const img2 = "https://ik.imagekit.io/cj2po8igx/EMERD/vsmart.png?updatedAt=1771488123279"
  const [expandedItems, setExpandedItems] = useState({});
  
  const { open, setOpen } = useSidebar();
  const { user, logout } = useAuth();
  const location = useLocation();
  const hoverTimeout = useRef(null);
  const closeTimeout = useRef(null);

  const role = user?.role?.toLowerCase();
  const allowedItems = useMemo(() => {
    if (!user) return [];
    return SIDEBAR_ITEMS.filter((item) =>
      item.roles.includes(role),
    );
  }, [user, role]);

  // Find which parent contains the active route
  const getActiveParentLabel = () => {
    for (const item of allowedItems) {
      if (item.children) {
        const filteredChildren = item.children.filter((child) => child.roles.includes(role));
        if (filteredChildren.some((child) => location.pathname === child.path)) {
          return item.label;
        }
      }
    }
    return null;
  };

  // When sidebar opens on desktop, only expand the parent containing the active route
  useEffect(() => {
    if (open && window.innerWidth >= 1024 && allowedItems.length > 0) {
      // Small delay to let sidebar width animate first
      const timer = setTimeout(() => {
        const activeParent = getActiveParentLabel();
        if (activeParent) {
          // Only expand the parent with the active route
          setExpandedItems({ [activeParent]: true });
        }
      }, 150);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, allowedItems, role, location.pathname]);

  if (!user) return null;

  const toggleExpand = (itemLabel) => {
    setExpandedItems((prev) => ({
      ...prev,
      [itemLabel]: !prev[itemLabel],
    }));
  };

  const isChildPathActive = (children) => {
    // Use exact matching to prevent partial matches like /admin/tickets matching /admin/tickets/new
    return children.some((child) => location.pathname === child.path);
  };

  // Filter children by role
  const getFilteredChildren = (children) => {
    return children.filter((child) => child.roles.includes(role));
  };

  // Close sidebar and collapse expanded items (mobile)
  const handleNavClick = () => {
    if (window.innerWidth < 1024) {
      setExpandedItems({});
      setTimeout(() => setOpen(false), 200);
    }
  };

  // Handle sidebar close button (mobile)
  const handleCloseSidebar = () => {
    // Always collapse items first
    setExpandedItems({});
    // Then close the sidebar
    setTimeout(() => setOpen(false), 150);
  };

  // Handle hover with sequenced animations
  const handleMouseEnter = () => {
    if (window.innerWidth < 1024) return;
    clearTimeout(hoverTimeout.current);
    clearTimeout(closeTimeout.current);
    hoverTimeout.current = setTimeout(() => {
      setOpen(true);
    }, 100);
  };

  const handleMouseLeave = () => {
    if (window.innerWidth < 1024) return;
    clearTimeout(hoverTimeout.current);
    clearTimeout(closeTimeout.current);
    
    // First collapse the dropdowns
    setExpandedItems({});
    
    // Then close the sidebar after dropdown animation completes
    closeTimeout.current = setTimeout(() => {
      setOpen(false);
    }, 250);
  };

  // Animation variants for dropdown children
  const dropdownVariants = {
    hidden: { 
      height: 0, 
      opacity: 0,
      transition: {
        height: { duration: 0.2, ease: "easeInOut" },
        opacity: { duration: 0.15, ease: "easeOut" }
      }
    },
    visible: { 
      height: "auto", 
      opacity: 1,
      transition: {
        height: { duration: 0.25, ease: "easeOut" },
        opacity: { duration: 0.2, delay: 0.05, ease: "easeIn" }
      }
    }
  };

  // Animation variants for individual child items
  const childItemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: (i) => ({
      opacity: 1,
      x: 0,
      transition: {
        delay: i * 0.03,
        duration: 0.15,
        ease: "easeOut"
      }
    }),
    exit: { 
      opacity: 0, 
      x: -10,
      transition: { duration: 0.1 }
    }
  };

  return (
    <>
      {/* ================= SIDEBAR ================= */}
      <RadixSidebar
        className={`
          fixed inset-y-0 left-0 z-50
          flex flex-col h-screen 
          w-64 p-1
          bg-linear-to-b from-white to-white
          border-slate-300
          shadow-[4px_0_24px_rgba(0,0,0,0.06)]
          transition-all duration-300 ease-in-out

          /* MOBILE */
          ${open ? "translate-x-0" : "-translate-x-full"}
          pb-[calc(env(safe-area-inset-bottom)+24px)]

          /* DESKTOP */
          lg:translate-x-0 border-r border-slate-200
          lg:pb-0
          ${open ? "lg:w-64" : "lg:w-16"}
        `}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* ================= HEADER ================= */}
        <div className="border-b border-slate-200"> 
          <div className="relative flex h-16 items-center justify-center px-4">
            {/* LOGO - OPEN STATE */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ 
                opacity: open ? 1 : 0,
                scale: open ? 1 : 0.8,
                x: open ? 0 : -10
              }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="flex items-center justify-center gap-2"
            >
              <motion.img 
                src={img1} 
                alt="Vsmart Logo" 
                className="h-28 w-auto object-contain"
              />
            </motion.div>

            {/* LOGO - CLOSED STATE (ICON ONLY) */}
            <motion.div
              initial={{ opacity: 1, scale: 1 }}
              animate={{ 
                opacity: open ? 0 : 1,
                scale: open ? 0.8 : 1,
                x: open ? 10 : 0
              }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="flex items-center justify-center"
            >
              <motion.img 
                src={img2} 
                alt="Vsmart Logo" 
                className="h-7 w-7 object-cover hidden"
              />
            </motion.div>

            <button
              onClick={handleCloseSidebar}
              className="lg:hidden rounded-md hover:bg-slate-100 p-1.5 transition-colors absolute right-4"
            >
              {open ? <X size={18} /> : <Menu size={15} />}
            </button>
          </div>
        </div>

        {/* ================= MENU ================= */}
        <SidebarContent className="border border-slate-200 flex-1 pt-2">
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {allowedItems.map((item) => (
                  <div key={item.label || item.path}>
                    {/* PARENT ITEM WITH CHILDREN */}
                    {item.children ? (
                      <div>
                        {/* Filter children by role */}
                        {(() => {
                          const filteredChildren = getFilteredChildren(item.children);
                          // Only render parent if there are children for this role
                          if (filteredChildren.length === 0) return null;

                          return (
                            <>
                              <button
                                onClick={() => toggleExpand(item.label)}
                                className={`
                                  group flex items-center gap-3 w-full mb-2
                                  rounded-lg px-3 py-2.5 text-sm
                                  transition-all duration-200
                                  ${
                                    isChildPathActive(filteredChildren)
                                      ? "bg-blue-600 text-white shadow-md"
                                      : "text-slate-600 hover:bg-slate-100"
                                  }
                                `}
                              >
                                <item.icon className="h-4 w-4 shrink-0" />
                                <span
                                  className={`
                                    flex-1 text-left whitespace-nowrap transition-all duration-200 text-md
                                    ${
                                      open
                                        ? "opacity-100 translate-x-0"
                                        : "opacity-0 -translate-x-2 pointer-events-none"
                                    }
                                  `}
                                >
                                  {item.label}
                                </span>
                                <ChevronDown
                                  size={16}
                                  className={`
                                    shrink-0 transition-transform duration-300
                                    ${open ? "opacity-100" : "opacity-0"}
                                    ${expandedItems[item.label] || isChildPathActive(filteredChildren) ? "rotate-180" : ""}
                                  `}
                                />
                              </button>

                              {/* CHILDREN ITEMS - WITH FRAMER MOTION ANIMATION */}
                              <AnimatePresence initial={false}>
                                {(expandedItems[item.label] || isChildPathActive(filteredChildren)) && open && (
                                  <motion.div
                                    initial="hidden"
                                    animate="visible"
                                    exit="hidden"
                                    variants={dropdownVariants}
                                    className="overflow-hidden"
                                  >
                                    <div className="ml-2 space-y-1 border-l border-slate-200 pl-2 my-1">
                                      {filteredChildren.map((child, index) => (
                                        <motion.div
                                          key={child.path}
                                          custom={index}
                                          initial="hidden"
                                          animate="visible"
                                          exit="exit"
                                          variants={childItemVariants}
                                        >
                                          <NavLink
                                            to={child.path}
                                            end
                                            onClick={handleNavClick}
                                            className={({ isActive }) =>
                                              `
                                              flex items-center gap-3 rounded-lg px-3 py-2 text-sm
                                              transition-all duration-200
                                              ${
                                                isActive
                                                  ? "bg-blue-500 text-white shadow-sm"
                                                  : "text-slate-500 hover:bg-slate-100"
                                              }
                                            `
                                            }
                                          >
                                            <div className="h-1.5 w-1.5 rounded-full bg-current" />
                                            <span className="whitespace-nowrap text-sm">
                                              {child.label}
                                            </span>
                                          </NavLink>
                                        </motion.div>
                                      ))}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </>
                          );
                        })()}
                      </div>
                    ) : (
                      /* SINGLE ITEM WITHOUT CHILDREN */
                      <SidebarMenuItem>
                        <NavLink
                          to={item.path}
                          onClick={handleNavClick}
                          className={({ isActive }) =>
                            `
                            group flex items-center gap-3 mb-2
                            rounded-lg px-3 py-2.5 text-sm
                            transition-all duration-200
                            ${
                              isActive
                                ? "bg-blue-600 text-white shadow-md"
                                : "text-slate-600 hover:bg-slate-100"
                            }
                            `
                          }
                        >
                          <item.icon className="h-4 w-4 shrink-0" />

                          <span
                            className={`
                              whitespace-nowrap transition-all duration-200 text-md
                              ${
                                open
                                  ? "opacity-100 translate-x-0"
                                  : "opacity-0 -translate-x-2 pointer-events-none"
                              }
                            `}
                          >
                            {item.label}
                          </span>
                        </NavLink>
                      </SidebarMenuItem>
                    )}
                  </div>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        {/* ================= FOOTER ================= */}
        <SidebarFooter
          className="
            mt-auto px-3 pb-3
            border border-slate-200
            lg:border-none
          "
        >
          <SidebarProfile user={user} logout={logout} open={open} />
        </SidebarFooter>
      </RadixSidebar>

      {/* ================= MOBILE OVERLAY ================= */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={handleCloseSidebar}
        />
      )}
    </>
  );
}
