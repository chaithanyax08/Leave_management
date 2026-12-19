import { useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Info } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { api, formatDate, titleCase } from "../api.js";
import { Button, Card, ErrorBanner, Field, PageHeader, SelectField, TextAreaField } from "../components/Primitives.jsx";

function businessDays(start, end) {
  if (!start || !end || end < start) return 0;
  const date = new Date(`${start}T00:00:00.000Z`);
  const last = new Date(`${end}T00:00:00.000Z`);
  let count = 0;
  while (date <= last) {
    if (date.getUTCDay() !== 0 && date.getUTCDay() !== 6) count += 1;
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return count;
}

export function ApplyLeavePage() {
  const [values, setValues] = useState({ type: "annual", startDate: "", endDate: "", reason: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const days = businessDays(values.startDate, values.endDate);
  const today = new Date().toISOString().slice(0, 10);

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/leaves", { method: "POST", body: JSON.stringify(values) });
      navigate("/leaves", { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Take a breather" title="Request time off" description="Share a few details and your manager will get back to you." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,.8fr)]">
        <Card className="p-5 sm:p-7">
          <ErrorBanner message={error} onDismiss={() => setError("")} />
          <form onSubmit={submit} className="space-y-5">
            <SelectField label="Leave type" name="type" value={values.type} onChange={update}>
              {["annual", "sick", "personal"].map((type) => <option value={type} key={type}>{titleCase(type)} leave</option>)}
            </SelectField>
            <div className="grid gap-5 sm:grid-cols-2"><Field label="First day away" name="startDate" type="date" min={today} value={values.startDate} onChange={update} required /><Field label="Last day away" name="endDate" type="date" min={values.startDate || today} value={values.endDate} onChange={update} required /></div>
            <TextAreaField label="A short note" name="reason" value={values.reason} onChange={update} placeholder="Let your manager know a little more about your request..." minLength={5} maxLength={1000} required />
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between"><Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800"><ArrowLeft size={15} /> Back to overview</Link><Button type="submit" disabled={busy || days < 1}>{busy ? "Sending request..." : "Submit request"} {!busy && <ArrowRight size={16} />}</Button></div>
          </form>
        </Card>
        <div className="space-y-4">
          <Card className="overflow-hidden"><div className="bg-brand-600 px-5 py-5 text-white"><div className="flex items-center gap-2 text-sm font-semibold text-blue-100"><CalendarDays size={16} /> Request summary</div><p className="mt-4 text-4xl font-bold">{days}<span className="ml-2 text-base font-medium text-blue-100">{days === 1 ? "day" : "days"}</span></p><p className="mt-1 text-sm text-blue-100">{values.startDate ? `${formatDate(values.startDate)}${values.endDate && values.endDate !== values.startDate ? ` — ${formatDate(values.endDate)}` : ""}` : "Choose the dates you'll be away"}</p></div><div className="space-y-3 p-5"><div className="flex justify-between text-sm"><span className="text-muted">Leave type</span><span className="font-semibold capitalize text-ink">{values.type}</span></div><div className="flex justify-between text-sm"><span className="text-muted">Approval</span><span className="font-semibold text-amber-700">Manager review</span></div><div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500"><Info size={15} className="mt-0.5 shrink-0 text-brand-600" />Weekends are not counted as leave days. Requests are subject to your available balance and company policy.</div></div></Card>
          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5"><p className="text-sm font-bold text-ink">A good heads-up goes a long way</p><p className="mt-2 text-sm leading-6 text-muted">Submit requests as early as you can. You'll see an update here as soon as your manager reviews it.</p></div>
        </div>
      </div>
    </>
  );
}
