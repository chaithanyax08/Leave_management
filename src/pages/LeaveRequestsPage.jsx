import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Eye, X } from "lucide-react";
import { api, formatDate } from "../api.js";
import { Button, Card, EmptyState, ErrorBanner, PageHeader, SearchField, SelectField, StatusBadge } from "../components/Primitives.jsx";

function Table({ leaves, admin, onReview, busyId }) {
  if (!leaves.length) return <EmptyState title="No leave requests found" description={admin ? "Try a different filter, or check back when your team has submitted requests." : "When you submit a request, you can follow its progress here."} />;

  return <div className="overflow-x-auto"><table className="w-full min-w-[790px] text-left"><thead><tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-[.12em] text-slate-400"><th className="px-5 py-3.5">Leave request</th>{admin && <th className="px-5 py-3.5">Employee</th>}<th className="px-5 py-3.5">Dates</th><th className="px-5 py-3.5">Days</th><th className="px-5 py-3.5">Submitted</th><th className="px-5 py-3.5">Status</th>{admin && <th className="px-5 py-3.5">Action</th>}</tr></thead><tbody className="divide-y divide-slate-100">{leaves.map((leave) => <tr key={leave._id} className="align-top text-sm hover:bg-slate-50/50"><td className="px-5 py-4"><p className="font-semibold capitalize text-ink">{leave.type} leave</p><p className="mt-1 max-w-[190px] truncate text-xs text-muted" title={leave.reason}>{leave.reason}</p>{leave.reviewerNote && <p className="mt-1 max-w-[220px] truncate text-xs text-slate-400" title={leave.reviewerNote}>Note: {leave.reviewerNote}</p>}</td>{admin && <td className="px-5 py-4"><p className="font-medium text-ink">{leave.employee?.name || "Employee"}</p><p className="mt-1 text-xs text-muted">{leave.employee?.department}</p><p className="text-xs text-muted">{leave.employee?.email}</p></td>}<td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatDate(leave.startDate)}<p className="mt-1 text-xs text-muted">to {formatDate(leave.endDate)}</p></td><td className="px-5 py-4 font-medium text-slate-700">{leave.requestedDays}</td><td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDate(leave.createdAt)}</td><td className="px-5 py-4"><StatusBadge status={leave.status} /></td>{admin && <td className="px-5 py-4">{leave.status === "pending" ? <div className="flex gap-2"><Button aria-label="Approve request" disabled={busyId === leave._id} onClick={() => onReview(leave, "approve")} className="!rounded-lg !px-2.5 !py-2"><Check size={15} /></Button><Button aria-label="Reject request" variant="danger" disabled={busyId === leave._id} onClick={() => onReview(leave, "reject")} className="!rounded-lg !px-2.5 !py-2"><X size={15} /></Button></div> : <span className="text-xs text-muted">Reviewed</span>}</td>}</tr>)}</tbody></table></div>;
}

export function LeaveRequestsPage({ admin = false }) {
  const [leaves, setLeaves] = useState([]);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { leaves: result } = await api("/leaves");
      setLeaves(result);
      setError("");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => leaves.filter((leave) => {
    const matchesStatus = status === "all" || leave.status === status;
    const text = `${leave.type} ${leave.reason} ${leave.employee?.name || ""} ${leave.employee?.department || ""}`.toLowerCase();
    return matchesStatus && text.includes(search.trim().toLowerCase());
  }), [leaves, status, search]);

  async function review(leave, action) {
    const verb = action === "approve" ? "approve" : "reject";
    if (!window.confirm(`Are you sure you want to ${verb} this leave request?`)) return;
    setBusyId(leave._id);
    setError("");
    try {
      await api(`/admin/leaves/${leave._id}/${action}`, { method: "PATCH", body: JSON.stringify({}) });
      await load();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusyId("");
    }
  }

  const pendingCount = leaves.filter((leave) => leave.status === "pending").length;
  return (
    <>
      <PageHeader eyebrow={admin ? "People operations" : "Your time away"} title={admin ? "Leave requests" : "My requests"} description={admin ? `${pendingCount} request${pendingCount === 1 ? "" : "s"} waiting for a decision.` : "Keep track of every application and its latest status."} />
      <ErrorBanner message={error} onDismiss={() => setError("")} />
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><SearchField value={search} onChange={setSearch} placeholder={admin ? "Find an employee or leave type..." : "Search your requests..."} className="w-full sm:max-w-xs" /><div className="flex items-center gap-2"><span className="hidden text-xs font-medium text-muted sm:inline">Show</span><SelectField aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)} className="w-full sm:w-40"><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></SelectField></div></div>
        {loading ? <div className="space-y-3 p-5">{[1, 2, 3].map((item) => <div key={item} className="h-14 animate-pulse rounded-lg bg-slate-100" />)}</div> : <Table leaves={filtered} admin={admin} onReview={review} busyId={busyId} />}
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-muted"><span>{filtered.length} request{filtered.length === 1 ? "" : "s"}</span>{admin && <span className="inline-flex items-center gap-1"><Eye size={14} /> Decisions update leave balances automatically</span>}</div>
      </Card>
    </>
  );
}
