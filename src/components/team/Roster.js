import HomepageOrder from "./HomepageOrder";
import { useState, useEffect, useCallback } from "react";
import { FiRefreshCw, FiPlus } from "react-icons/fi";
const money = (paise) =>
  "₹" +
  (Number(paise) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
function Editor({ profile: p, call, close, refresh }) {
  const [base, setBase] = useState(p.markup == null ? "" : p.price - p.markup),
    [markup, setMarkup] = useState(p.markup ?? ""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [report, setReport] = useState(null);
  useEffect(() => {
    if (p.id)
      call("adminReport", { id: p.id })
        .then(setReport)
        .catch((e) => setError(e.message));
  }, [p, call]);
  async function decline() {
    if (
      !window.confirm(
        "Decline this application? The applicant can apply again.",
      )
    )
      return;
    setBusy(true);
    try {
      await call("adminDecline", { phone: p.phone });
      close();
      refresh();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const phone = form.phone.trim().replace(/^([6-9][0-9]{9})$/, "+91$1");
    try {
      await call("adminSave", {
        id: p.id || 0,
        version: p.version || 0,
        application: !!p.application,
        name: form.name,
        skills: form.skills,
        qualification: form.qualification,
        phone,
        active: !!form.active,
        online: !!p.online,
        base: +base,
        markup: +markup,
      });
      close();
      refresh();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="desk-card editor">
      <button type="button" onClick={close} disabled={busy}>
        ← All astrologers
      </button>
      <h1>
        {p.id ? p.name : p.application ? "Approve profile" : "New astrologer"}
      </h1>
      {report && (
        <p>
          {report.billed} billed sessions · {money(report.gross)} collected ·{" "}
          {money(report.fee)} platform ·{" "}
          {money(report.gross - report.fee - report.paid)} due
        </p>
      )}
      <div className="pair">
        <label>
          Display name
          <input required name="name" defaultValue={p.name} maxLength={65} />
        </label>
        <label>
          Verified phone
          <input
            required={!p.id || !!p.phone}
            name="phone"
            readOnly={p.application || !!p.phone}
            defaultValue={p.phone || ""}
            placeholder="+91…"
          />
        </label>
      </div>
      <label>
        Expertise and languages
        <input required name="skills" defaultValue={p.skills} maxLength={180} />
      </label>
      <label>
        Qualifications or experience
        <input
          name="qualification"
          defaultValue={p.qualification}
          maxLength={200}
        />
      </label>
      {p.id && p.markup == null && (
        <p>
          Existing rate ₹{p.price}/min
          {p.commission != null ? " · " + p.commission + "% commission" : ""}.
          Enter the new split to switch to flat pricing.
        </p>
      )}
      <div className="pair">
        <label>
          Base ₹/min
          <input
            type="number"
            required
            min="1"
            max="100000"
            value={base}
            onChange={(e) => setBase(e.target.value)}
          />
        </label>
        <label>
          Markup ₹/min
          <input
            type="number"
            required
            min="0"
            max={100000 - Number(base)}
            value={markup}
            onChange={(e) => setMarkup(e.target.value)}
          />
        </label>
      </div>
      <div className="total">
        Customer price{" "}
        <b>
          {base !== "" && markup !== ""
            ? "₹" + (+base + +markup) + "/min"
            : "—"}
        </b>
      </div>
      <label>
        <input
          type="checkbox"
          name="active"
          defaultChecked={p.active ?? true}
        />{" "}
        Enable profile and inbox access
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="gold">
        {p.application ? "Approve and add offline" : "Save profile"}
      </button>
      {p.application && (
        <button type="button" disabled={busy} onClick={decline}>
          Decline application
        </button>
      )}
    </form>
  );
}
export default function Roster({ call }) {
  const [ordering, setOrdering] = useState(false),
    [saved, setSaved] = useState(false);
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [edit, setEdit] = useState(null),
    [query, setQuery] = useState("");
  const refresh = useCallback(() => {
    call("adminRoster")
      .then((result) => {
        setError("");
        setData(result);
      })
      .catch((e) => setError(e.message));
  }, [call]);
  useEffect(() => {
    refresh();
  }, [refresh]);
  if (ordering)
    return (
      <HomepageOrder
        call={call}
        close={(ok) => {
          setOrdering(false);
          setSaved(ok);
        }}
      />
    );
  if (edit)
    return (
      <Editor
        profile={edit}
        call={call}
        close={() => setEdit(null)}
        refresh={refresh}
      />
    );
  if (!data || error)
    return (
      <div className="desk-card">
        {error || "Loading profiles…"}
        {error && <button onClick={refresh}>Retry</button>}
      </div>
    );
  const list = data.profiles.filter((p) =>
    [p.name, p.skills, p.phone]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="line">
        <h1>Astrologers</h1>
        <button className="gold" onClick={() => setEdit({})}>
          <FiPlus /> Add profile
        </button>
      </div>
      <button onClick={() => setOrdering(true)}>Homepage order</button>
      {saved && (
        <p role="status">Homepage order saved. Online profiles appear first.</p>
      )}
      <div className="metrics">
        {[
          ["Online", data.profiles.filter((p) => p.online && p.active).length],
          ["Applications", data.applications.length],
          ["Platform earnings", money(data.fee)],
          ["Partner dues", money(data.gross - data.fee - data.paid)],
        ].map(([title, value]) => (
          <div key={title} className="desk-card">
            <small>{title}</small>
            <h2>{value}</h2>
          </div>
        ))}
      </div>
      <div className="desk-card">
        <h2>Onboarding</h2>
        <p>
          Send applicants{" "}
          <a href="/partner" target="_blank" rel="noopener">
            vedmantra.one/partner
          </a>{" "}
          to verify their phone and submit a profile.
        </p>
        {data.applications.map((p) => (
          <div className="line row" key={p.phone}>
            <div>
              <b>{p.name}</b> {p.ad&&<span className="ad-tag">AD</span>}
              <p>
                {p.skills} · {p.phone}
              </p>
            </div>
            <button onClick={() => setEdit({ ...p, application: true })}>
              Review
            </button>
          </div>
        ))}
      </div>
      <div className="desk-card">
        <div className="line">
          <input
            aria-label="Search profiles"
            placeholder="Search by name, skill or phone"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button onClick={refresh}>
            <FiRefreshCw /> Refresh
          </button>
        </div>
        {list.map((p) => (
          <div key={p.id} className="row person">
            <div>
              <b>{p.name}</b> {p.ad&&<span className="ad-tag">AD</span>}
              <p>
                {p.phone || "No linked phone"} · {p.sessions} sessions
              </p>
            </div>
            <span className={p.active && p.online ? "on" : ""}>
              {!p.active ? "Disabled" : p.online ? "● Online" : "Offline"}
            </span>
            <div>
              ₹{p.price}/min
              <p>
                {p.markup == null
                  ? "Legacy rate"
                  : "₹" + (p.price - p.markup) + " + ₹" + p.markup + " markup"}
              </p>
            </div>
            <button onClick={() => setEdit(p)}>Manage</button>
          </div>
        ))}
        {!list.length && <p>No matching profiles</p>}
      </div>
    </>
  );
}
