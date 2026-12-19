import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Activity, CalendarDays, ChevronLeft, ChevronRight, CircleHelp, LayoutDashboard, LogOut, Menu, Plus, Users, X } from "lucide-react";
import { useAuth } from "../auth.jsx";

export function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const admin = user.role === "admin";
  const links = admin
    ? [{ to: "/dashboard", label: "Overview", icon: LayoutDashboard }, { to: "/requests", label: "Leave requests", icon: CalendarDays }, { to: "/employees", label: "Employees", icon: Users }]
    : [{ to: "/dashboard", label: "Overview", icon: LayoutDashboard }, { to: "/apply", label: "Apply for leave", icon: Plus }, { to: "/leaves", label: "My requests", icon: CalendarDays }];

  function signOut() {
    logout();
    navigate("/login");
  }

  const sidebar = (
    <>
      <div className="flex h-[76px] items-center gap-3 px-5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><Activity size={21} strokeWidth={2.5} /></div>
        {!collapsed && <div className="min-w-0"><p className="font-bold tracking-tight text-ink">daylight</p><p className="text-[11px] font-medium text-muted">LEAVE MANAGEMENT</p></div>}
        <button onClick={() => setMobileOpen(false)} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden" aria-label="Close menu"><X size={18} /></button>
      </div>
      <div className="mx-4 border-t border-slate-100" />
      {!collapsed && <p className="px-6 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Workspace</p>}
      <nav className="space-y-1 px-3 pt-5 lg:pt-0">
        {links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={() => setMobileOpen(false)} title={collapsed ? label : undefined} className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""} ${collapsed ? "justify-center px-0" : ""}`}><Icon size={18} /><span className={collapsed ? "sr-only" : ""}>{label}</span></NavLink>)}
      </nav>
      <div className="mt-auto p-3">
        <div className={`mb-3 rounded-2xl bg-slate-50 p-3 ${collapsed ? "hidden" : ""}`}><div className="flex items-center gap-2 text-slate-500"><CircleHelp size={15} /><span className="text-xs font-semibold">Need a hand?</span></div><p className="mt-1.5 text-xs leading-relaxed text-slate-500">Contact your people team for help with leave policies.</p></div>
        <button onClick={signOut} title={collapsed ? "Sign out" : undefined} className={`nav-link w-full text-slate-500 hover:bg-rose-50 hover:text-rose-600 ${collapsed ? "justify-center px-0" : ""}`}><LogOut size={18} /><span className={collapsed ? "sr-only" : ""}>Sign out</span></button>
        <button onClick={() => setCollapsed(!collapsed)} className="mt-2 hidden w-full items-center justify-center rounded-xl p-2 text-slate-400 hover:bg-slate-100 lg:flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-canvas">
      {mobileOpen && <button aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-slate-100 bg-white transition-all duration-200 lg:translate-x-0 ${collapsed ? "lg:w-[82px]" : ""} ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>{sidebar}</aside>
      <div className={`min-h-screen transition-[padding] duration-200 ${collapsed ? "lg:pl-[82px]" : "lg:pl-[260px]"}`}>
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3"><button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu size={20} /></button><div className="hidden text-sm text-muted sm:block">Good to see you, <span className="font-semibold text-ink">{user.name.split(" ")[0]}</span></div><div className="text-sm font-semibold text-ink sm:hidden">daylight</div></div>
          <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-sm font-semibold leading-tight text-ink">{user.name}</p><p className="mt-1 text-xs capitalize text-muted">{admin ? "Administrator" : user.title || user.department}</p></div><div className="grid h-10 w-10 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div></div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-8 sm:py-9">{children}</main>
      </div>
    </div>
  );
}
