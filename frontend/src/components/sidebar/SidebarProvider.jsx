import { useState, useLayoutEffect } from "react";
import { SidebarContext } from "./SidebarContext";

export function SidebarProvider({ children }) {
  // Initialize based on window size
  const [open, setOpen] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.innerWidth >= 1024;
  });

  // Handle window resize
  useLayoutEffect(() => {
    const handleResize = () => {
      const isDesktop = window.innerWidth >= 1024;
      setOpen(isDesktop);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <SidebarContext.Provider value={{ open, setOpen }}>
      {children}
    </SidebarContext.Provider>
  );
}
