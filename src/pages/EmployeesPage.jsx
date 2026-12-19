import { useCallback, useEffect, useState } from "react";
import { Search, Users } from "lucide-react";
import { api, titleCase } from "../api.js";
import { Button, Card, EmptyState, ErrorBanner, Field, PageHeader, SearchField } from "../components/Primitives.jsx";

const types = ["annual", "sick", "personal"];

export function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { employees: result } = await api(`/admin/employees${query ? `?search=${encodeURIComponent(query)}` : ""}`);
      setEmployees(result);
      setError("");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
  }, [load]);

  const shown = employees;

  function startEdit(employee) {
    setEditing(employee._id);
    setValues(Object.fromEntries(types.map((type) => [type, String(employee.balance?.[type]?.total ?? 0)])));
    setNotice("");
  }

  async function save(employee) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const balances = Object.fromEntries(types.map((type) => [type, Number(values[type])]));
      const { balance } = await api(`/admin/employees/${employee._id}/balance`, { method: "PATCH", body: JSON.stringify(balances) });
      setEmployees((current) => current.map((item) => item._id === employee._id ? { ...item, balance } : item));
      setEditing(null);
      setNotice(`Leave balance updated for ${employee.name}.`);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Your people" title="Employees" description="Review your team and manage their annual leave entitlements." />
      <ErrorBanner message={error} onDismiss={() => setError("")} />
      {notice && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600"><Users size={17} /></div><div><p className="text-sm font-bold text-ink">Team directory</p><p className="text-xs text-muted">{employees.length} active employees</p></div></div><SearchField value={query} onChange={setQuery} placeholder="Search name or department..." className="w-full sm:max-w-xs" /></div>
        {loading ? <div className="space-y-3 p-5">{[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-lg bg-slate-100" />)}</div> : !shown.length ? <EmptyState title="No employees found" description="Try another name, email or department." /> : <div className="divide-y divide-slate-100">{shown.map((employee) => <article key={employee._id} className="p-4 sm:p-5"><div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"><div className="flex min-w-[220px] items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{employee.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div><div className="min-w-0"><p className="truncate text-sm font-bold text-ink">{employee.name}</p><p className="truncate text-xs text-muted">{employee.email}</p><p className="mt-1 text-xs font-medium text-slate-500">{employee.title || employee.department}{employee.title ? ` · ${employee.department}` : ""}</p></div></div>
            <div className="grid flex-1 gap-2 sm:grid-cols-3 xl:max-w-[480px]">{types.map((type) => <div key={type} className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{titleCase(type)}</p>{editing === employee._id ? <div className="mt-1 flex items-center gap-1"><input aria-label={`${type} leave entitlement`} type="number" min={employee.balance?.[type]?.used || 0} max="365" step="1" value={values[type]} onChange={(event) => setValues((current) => ({ ...current, [type]: event.target.value }))} className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-sm font-bold text-ink outline-none focus:border-brand-500" /><span className="text-[10px] text-muted">days</span></div> : <p className="mt-1 text-sm font-bold text-ink">{employee.balance?.[type]?.remaining ?? 0}<span className="ml-1 text-xs font-normal text-muted">/ {employee.balance?.[type]?.total ?? 0} days left</span></p>}</div>)}</div>
            <div className="flex shrink-0 gap-2">{editing === employee._id ? <><Button disabled={busy} onClick={() => save(employee)}>{busy ? "Saving..." : "Save changes"}</Button><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button></> : <Button variant="secondary" onClick={() => startEdit(employee)}>Manage balance</Button>}</div>
          </div></article>)}</div>}
        <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-xs text-muted"><Search size={14} /> Entitlements can't be reduced below days already taken.</div>
      </Card>
    </>
  );
}
