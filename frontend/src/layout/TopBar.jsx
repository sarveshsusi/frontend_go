import { NotificationBell } from "../components/NotificationBell";

export default function Topbar({ title }) {
  return (
    <header
      className="
        sticky top-0 z-40
        flex items-center justify-between

        px-4 md:px-6
        py-3
        pt-[calc(env(safe-area-inset-top)+0.75rem)]
        min-h-14

        bg-white/80 backdrop-blur
        border-b border-slate-300
      "
    >
      <h1 className="text-lg font-semibold text-slate-900 leading-none">
        {title}
      </h1>

      <div className="flex items-center gap-2">
        <NotificationBell />
      </div>
    </header>
  );
}
