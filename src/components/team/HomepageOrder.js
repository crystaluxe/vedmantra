import { useEffect, useState } from "react";
import { FiArrowUp, FiArrowDown, FiChevronsUp } from "react-icons/fi";
export default function HomepageOrder({ call, close }) {
  const [state, setState] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    call("adminOrder")
      .then(setState)
      .catch((e) => setError(e.message));
  }, [call]);
  function move(index, target) {
    const ids = [...state.ids];
    ids.splice(target, 0, ...ids.splice(index, 1));
    setState({ ...state, ids });
  }
  async function save() {
    setBusy(true);
    try {
      await call("adminOrder", { ids: state.ids, revision: state.revision });
      close(true);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  const lookup = new Map(state?.profiles.map((p) => [p.id, p]));
  return (
    <div className="desk-card">
      <h2>Homepage order</h2>
      <p>
        Online astrologers always appear first. This list sets the priority
        within each group. Disabled profiles stay hidden.
      </p>
      <div className="line sort-tools">
        <button disabled={busy} onClick={() => close(false)}>
          Cancel
        </button>
        <button className="gold" disabled={busy || !state} onClick={save}>
          {busy ? "Saving…" : "Save order"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!state && !error && <p>Loading…</p>}
      {state?.ids.map((id, i) => {
        const p = lookup.get(id);
        return (
          <div className="line row" key={id}>
            <div>
              <b>
                {i + 1}. {p.name}
              </b>
              <p className={p.active && p.online ? "on" : ""}>
                {!p.active ? "Disabled" : p.online ? "Online" : "Offline"}
              </p>
            </div>
            <div className="order-actions">
              {[
                [FiChevronsUp, 0, "Move to top"],
                [FiArrowUp, i - 1, "Move up"],
                [FiArrowDown, i + 1, "Move down"],
              ].map(([Icon, target, label]) => (
                <button
                  key={label}
                  title={label}
                  aria-label={label + " · " + p.name}
                  disabled={
                    busy ||
                    target === i ||
                    target < 0 ||
                    target >= state.ids.length
                  }
                  onClick={() => move(i, target)}
                >
                  <Icon />
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
