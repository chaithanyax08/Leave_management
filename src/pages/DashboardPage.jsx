import { useEffect, useState } from "react";
import { ArrowRight, CalendarCheck, CalendarClock, CalendarDays, CheckCircle2, Clock3, Plus, Sparkles, Users, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { api, formatDate, titleCase } from "../api.js";
import { Button, Card, EmptyState, ErrorBanner, PageHeader, StatusBadge } from "../components/Primitives.jsx";

function MetricCard({ label, value, detail, icon: Icon, tone = "blue" }) {
  const tones = { blue: "bg-brand-50 text-brand-600", amber: "bg-amber-50 text-amber-600", green: "bg-emerald-50 text-emerald-600", rose: "bg-rose-50 text-rose-600" };
  return <Card className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-muted">{label}</p><p className="mt-3 text-[30px] font-bold leading-none tracking-tight text-ink">{value}</p></div><div className={`grid h-11 w-11 place-items-center rounded-xl ${tones[tone]}`}><Icon size={20} /></div></div>{detail && <p className="mt-4 text-xs text-muted">{detail}</p>}</Card>;
}

function BalanceCard({ balance, type }) {
  const current = balance?.[type] || { remaining: 0, total: 0, used: 0 };
  const ratio = current.total ? Math.min((current.used / current.total) * 100, 100) : 0;
  const colors = { annual: "bg-brand-500", sick: "bg-emerald-500", personal: "bg-violet-500" };
  return <div className="rounded-xl border border-slate-100 p-4"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-ink">{titleCase(type)} leave</p><span className="text-xs font-medium text-muted">{current.used} used</span></div><div className="mt-4 flex items-end justify-between"><p className="text-2xl font-bold text-ink">{current.remaining}<span className="ml-1 text-sm font-medium text-muted">days left</span></p><span className="text-xs text-muted">of {current.total}</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${colors[type]}`} style={{ width: `${ratio}%` }} /></div></div>;
}

function RecentTable({ leaves, admin = false }) {
  if (!leaves.length) return <EmptyState title="Nothing here yet" description={admin ? "New employee leave requests will show up here." : "Your leave applications will appear here once submitted."} action={!admin && <Link to="/apply"><Button><Plus size={16} /> Apply for leave</Button></Link>} />;
  return <div className="overflow-x-auto"><table className="w-full min-w-[610px] text-left"><thead><tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400"><th className="px-5 py-3">Request</th>{admin && <th className="px-5 py-3">Employee</th>}<th className="px-5 py-3">Dates</th><th className="px-5 py-3">Days</th><th className="px-5 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-50">{leaves.slice(0, 5).map((leave) => <tr key={leave._id} className="text-sm"><td className="px-5 py-4"><span className="font-semibold capitalize text-ink">{leave.type}</span><p className="mt-1 max-w-[220px] truncate text-xs text-muted">{leave.reason}</p></td>{admin && <td className="px-5 py-4"><span className="font-medium text-ink">{leave.employee?.name || "Employee"}</span><p className="mt-1 text-xs text-muted">{leave.employee?.department}</p></td>}<td className="px-5 py-4 text-slate-600">{formatDate(leave.startDate, { month: "short", day: "numeric" })} – {formatDate(leave.endDate, { month: "short", day: "numeric" })}</td><td className="px-5 py-4 text-slate-600">{leave.requestedDays}</td><td className="px-5 py-4"><StatusBadge status={leave.status} /></td></tr>)}</tbody></table></div>;
}

export function DashboardPage() {
  const { user } = useAuth();
  const admin = user.role === "admin";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const request = admin
      ? api("/admin/overview")
      : Promise.all([api("/leaves"), api("/leaves/balance")]).then(([leaveResult, balanceResult]) => ({ leaves: leaveResult.leaves, balance: balanceResult.balance }));
    request.then((result) => { if (active) setData(result); }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [admin]);

  const leaves = data?.leaves || data?.recentRequests || [];
  const pendingCount = leaves.filter((leave) => leave.status === "pending").length;
  const usedDays = data?.balance ? Object.values(data.balance).reduce((sum, item) => sum + item.used, 0) : 0;
  const remainingDays = data?.balance ? Object.values(data.balance).reduce((sum, item) => sum + item.remaining, 0) : 0;

  return (
    <>
      <PageHeader eyebrow={admin ? "People operations" : "Your workspace"} title={admin ? `Welcome, ${user.name.split(" ")[0]}` : `Good morning, ${user.name.split(" ")[0]}`} description={admin ? "Here's what's happening across your team." : "A quick look at your time off and recent activity."} action={!admin && <Link to="/apply"><Button><Plus size={17} /> Request time off</Button></Link>} />
      <ErrorBanner message={error} />
      {!data && !error && <div className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-4"><div className="h-32 rounded-2xl bg-slate-200/70" /><div className="h-32 rounded-2xl bg-slate-200/70" /><div className="h-32 rounded-2xl bg-slate-200/70" /><div className="h-32 rounded-2xl bg-slate-200/70" /></div>}
      {data && admin && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Total employees" value={data.stats.totalEmployees} detail="Active employee accounts" icon={Users} /><MetricCard label="Pending requests" value={data.stats.pending} detail="Waiting for your review" icon={CalendarClock} tone="amber" /><MetricCard label="Approved requests" value={data.stats.approved} detail="All-time approved leave" icon={CheckCircle2} tone="green" /><MetricCard label="Declined requests" value={data.stats.rejected} detail="All-time rejected leave" icon={XCircle} tone="rose" /></div>}
      {data && !admin && <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><MetricCard label="Days available" value={remainingDays} detail="Across all leave types" icon={CalendarDays} /><MetricCard label="Days taken" value={usedDays} detail="Approved leave used" icon={CalendarCheck} tone="green" /><MetricCard label="Requests in review" value={pendingCount} detail="Waiting for a decision" icon={Clock3} tone="amber" /></div><div className="mt-7"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-bold text-ink">Your leave balance</h2><p className="mt-1 text-sm text-muted">Available days for this year</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"><Sparkles size={13} className="mr-1 inline" />You're doing great</span></div><div className="grid gap-3 md:grid-cols-3">{["annual", "sick", "personal"].map((type) => <BalanceCard key={type} balance={data.balance} type={type} />)}</div></div></>}
      {data && <Card className="mt-7 overflow-hidden"><div className="flex items-center justify-between px-5 pb-3 pt-5"><div><h2 className="font-bold text-ink">{admin ? "Recent leave requests" : "Recent activity"}</h2><p className="mt-1 text-xs text-muted">{admin ? "The latest from across your team" : "Your latest leave applications"}</p></div><Link to={admin ? "/requests" : "/leaves"} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800">View all <ArrowRight size={14} /></Link></div><RecentTable leaves={leaves} admin={admin} /></Card>}
      {error && !data && <Card className="p-6"><p className="text-sm text-muted">Refresh the page to try again.</p></Card>}
    </>
  );
}
