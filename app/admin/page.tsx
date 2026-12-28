"use client";
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useShop } from "../shop";
import { api, dollars } from "../api";

type Row = {
  id: string;
  email?: string;
  role?: string;
  name?: string;
  store_name?: string;
  is_active?: boolean;
  status?: string;
  order_number?: string;
  total_amount?: number;
  amount?: number;
  vendors?: { store_name: string };
};
type Report = {
  notifications: { type: string; order: string; at: string }[];
  daily: { day: string; revenue: number; orders: number }[];
  top: { product_name: string; units: number }[];
};
const tabs = {
  analytics: "Overview",
  users: "Users",
  vendors: "Stores",
  catalog: "Products",
  categories: "Categories",
  orders: "Orders",
  payouts: "Payouts",
  settings: "Settings",
};
type Tab = keyof typeof tabs;
type VendorRow = {
  id: string;
  store_name: string;
  store_slug: string;
  store_description: string | null;
  status: string;
  commission_rate: string | number;
  created_at: string;
  users?: {
    email: string;
    first_name: string;
    last_name: string;
    phone: string | null;
    is_active: boolean;
  };
};
const vendorRank: Record<string, number> = {
  pending: 0,
  approved: 1,
  suspended: 2,
  rejected: 3,
};
function Vendors({
  token,
  notify,
}: {
  token: string;
  notify: (msg: string) => void;
}) {
  const [items, setItems] = useState<VendorRow[]>([]);
  const [scope, setScope] = useState<"pending" | "all">("pending");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  async function load() {
    setItems(await api<VendorRow[]>("vendors", token));
  }
  useEffect(() => {
    load().catch((e) => setMessage((e as Error).message));
  }, [token]);
  const pending = items.filter((v) => v.status === "pending");
  const shown = (scope === "pending" ? pending : items)
    .slice()
    .sort(
      (a, b) =>
        (vendorRank[a.status] ?? 9) - (vendorRank[b.status] ?? 9) ||
        +new Date(b.created_at) - +new Date(a.created_at),
    );
  async function decide(v: VendorRow, status: string) {
    setBusy(v.id);
    setMessage("");
    try {
      await api("vendors/" + v.id, token, { status }, "PATCH");
      await load();
      setMessage(v.store_name + " marked " + status);
      notify("Store " + status);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  return (
    <>
      <div className="row" role="group" aria-label="Store approval filter">
        <button
          aria-pressed={scope === "pending"}
          onClick={() => setScope("pending")}
        >
          Pending approvals ({pending.length})
        </button>
        <button aria-pressed={scope === "all"} onClick={() => setScope("all")}>
          All stores ({items.length})
        </button>
      </div>
      <p role="status">{message}</p>
      {!shown.length && (
        <p>
          {scope === "pending"
            ? "No stores are waiting for approval."
            : "No stores found."}
        </p>
      )}
      {shown.map((v) => (
        <article className="line store-application" key={v.id}>
          <div>
            <strong>{v.store_name}</strong> ·{" "}
            <span className="status">{v.status}</span>
            {v.store_description && <p>{v.store_description}</p>}
            <p>
              Applicant: {v.users?.first_name} {v.users?.last_name} ·{" "}
              {v.users?.email}
              {v.users?.phone ? " · " + v.users.phone : ""}
            </p>
            <p>
              Applied {new Date(v.created_at).toLocaleDateString()} ·
              commission {Number(v.commission_rate).toFixed(2)}% ·{" "}
              {v.users?.is_active ? "account active" : "account inactive"}
            </p>
          </div>
          <div className="row">
            {v.status !== "approved" && (
              <button
                className="primary"
                disabled={busy === v.id}
                onClick={() => decide(v, "approved")}
              >
                Approve
              </button>
            )}
            {v.status === "approved" && (
              <button
                disabled={busy === v.id}
                onClick={() => decide(v, "suspended")}
              >
                Suspend
              </button>
            )}
            {v.status !== "rejected" && (
              <button
                disabled={busy === v.id}
                onClick={() => decide(v, "rejected")}
              >
                Reject
              </button>
            )}
          </div>
        </article>
      ))}
    </>
  );
}
type Category = {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
};
function Categories({ token }: { token: string }) {
  const [items, setItems] = useState<Category[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    api<Category[]>("categories", token)
      .then(setItems)
      .catch((e) => setMessage(e.message));
  }, [token]);
  async function save(id: string, form?: HTMLFormElement) {
    if (saving) return;
    const data = form ? Object.fromEntries(new FormData(form)) : undefined;
    if (data && !data.parent_id) delete data.parent_id;
    setSaving(true);
    setMessage("");
    try {
      await api(
        "categories" + (id ? "/" + id : ""),
        token,
        data,
        !form ? "DELETE" : id ? "PATCH" : "POST",
      );
      setItems(await api<Category[]>("categories", token));
      if (!id) form?.reset();
      setMessage(form ? "Category saved" : "Category archived");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <h3>New category</h3>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          save("", e.currentTarget);
        }}
      >
        <input
          name="name"
          aria-label="Category name"
          placeholder="Category name"
          required
          maxLength={100}
        />
        <input
          name="slug"
          aria-label="URL slug"
          placeholder="e.g. home-office"
          required
          maxLength={100}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
        />
        <select name="parent_id" aria-label="Parent category">
          <option value="">Top level</option>
          {items
            .filter((x) => !x.parent_id)
            .map((x) => (
              <option value={x.id} key={x.id}>
                {x.name}
              </option>
            ))}
        </select>
        <button disabled={saving} className="primary">
          Add category
        </button>
      </form>
      <p role="status">{message}</p>
      {items.map((x) => (
        <form
          key={x.id}
          className="row line"
          onSubmit={(e) => {
            e.preventDefault();
            save(x.id, e.currentTarget);
          }}
        >
          <input
            name="name"
            aria-label={"Rename " + x.name}
            defaultValue={x.name}
            maxLength={100}
            required
          />
          <span>{x.slug}</span>
          <button disabled={saving}>Save</button>
          <button type="button" disabled={saving} onClick={() => save(x.id)}>
            Archive
          </button>
        </form>
      ))}
    </>
  );
}
export default function Admin() {
  const { session, open, notify } = useShop();
  const [tab, setTab] = useState<Tab>("analytics"),
    [rows, setRows] = useState<Row[]>([]),
    [report, setReport] = useState<Report>(),
    [shipping, setShipping] = useState(""),
    [query, filter] = useState(""),
    [count, setCount] = useState(0),
    [sorted, sort] = useState(false);
  const token =
    session?.user.role === "admin" ? session.accessToken : undefined;
  useEffect(() => {
    if (!token) return;
    let alive = true;
    async function load() {
      const pending = await api<Row[]>("orders?status=pending", token);
      if (alive) setCount(pending.length);
      if (tab === "categories" || tab === "vendors") return;
      if (tab === "analytics") {
        const data = await api<Report>("analytics", token);
        if (alive) setReport(data);
      } else if (tab === "settings") {
        const data = await api<{ shipping: string }>("settings", token);
        if (alive) setShipping(data.shipping);
      } else {
        const data = await api<Row[]>(tab, token);
        if (alive) setRows(data);
      }
    }
    load().catch((e) => notify(e.message));
    const timer = setInterval(() => {
      if (tab !== "settings") load().catch((e) => notify(e.message));
    }, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [tab, token]);
  if (!token)
    return (
      <section>
        <h1>Administration</h1>
        <button className="primary" onClick={() => open("account")}>
          Sign in with an admin account
        </button>
      </section>
    );
  const title = (r: Row) =>
    r.email ||
    r.name ||
    r.store_name ||
    r.order_number ||
    r.vendors?.store_name ||
    "";
  const filtered = rows.filter((r) =>
    [title(r), r.status, r.role]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  if (sorted) filtered.sort((a, b) => title(a).localeCompare(title(b)));
  async function update(id: string, data: object) {
    try {
      await api(tab + id, token, data, "PATCH");
      notify("Saved");
      if (tab !== "settings") setRows(await api<Row[]>(tab, token));
    } catch (e) {
      notify((e as Error).message);
    }
  }
  function exportOrders() {
    const contents = [
      "Order,Status,Total",
      ...filtered.map((r) =>
        [r.order_number, r.status, r.total_amount].join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([contents], { type: "text/csv" }));
    a.download = "orders.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <section>
      <h2>Marketplace admin</h2>
      <div className="row tabs">
        {(Object.keys(tabs) as Tab[]).map((key) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => {
              setRows([]);
              setTab(key);
              filter("");
            }}
          >
            {tabs[key]}
          </button>
        ))}
      </div>
      {tab === "analytics" ? (
        <>
          <button
            onClick={() => {
              setTab("orders");
              filter("pending");
            }}
          >
            {count} orders awaiting confirmation →
          </button>
          <h3>Delivered sales · USD</h3>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart
              data={report?.daily
                .slice()
                .reverse()
                .map((d) => ({ ...d, revenue: Number(d.revenue) }))}
            >
              <XAxis dataKey="day" />
              <YAxis />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Bar dataKey="revenue" fill="#5864d7" />
              <Line dataKey="orders" yAxisId="right" stroke="#161824" />
            </ComposedChart>
          </ResponsiveContainer>
          <h3>Recent activity</h3>
          <div aria-live="polite">
            {report?.notifications.map((event, i) => (
              <p key={i}>
                {event.type === "welcome"
                  ? "Account created"
                  : event.order + " · " + event.type.replace("order.", "")}
                {" · "}
                {new Date(event.at).toLocaleString()}
              </p>
            ))}
            {!report?.notifications.length && <p>No recent activity</p>}
          </div>
          <h3>Best sellers</h3>
          {report?.top.map((p, i) => (
            <p key={i}>
              {p.product_name} · {p.units} units
            </p>
          ))}
        </>
      ) : tab === "categories" ? (
        <Categories token={token} />
      ) : tab === "vendors" ? (
        <Vendors token={token} notify={notify} />
      ) : tab === "settings" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update("", { shipping: Number(shipping) });
          }}
        >
          <label>
            Shipping fee in USD{" "}
            <input
              type="number"
              step=".01"
              min="0"
              required
              value={shipping}
              onChange={(e) => setShipping(e.target.value)}
            />
          </label>
          <button className="primary">Save</button>
        </form>
      ) : (
        <>
          <div className="row">
            <input
              placeholder="Search or filter by status"
              value={query}
              onChange={(e) => filter(e.target.value)}
            />
            <button onClick={() => sort(!sorted)}>
              Sort {sorted ? "by date" : "A–Z"}
            </button>
            {tab === "orders" && (
              <button onClick={exportOrders}>Export CSV</button>
            )}
          </div>
          {filtered.map((r) => {
            const set = (status: string) => update("/" + r.id, { status });
            return (
              <div className="row spread line" key={r.id}>
                <div>
                  <strong>{title(r)}</strong> · {r.status || r.role}{" "}
                  {r.total_amount && dollars(r.total_amount)}
                  {r.amount && dollars(r.amount)}
                </div>
                <div className="row">
                  {tab === "users" && r.id !== session?.user.id && (
                    <>
                      <select
                        aria-label="Role"
                        value={r.role}
                        onChange={(e) =>
                          update("/" + r.id, { role: e.target.value })
                        }
                      >
                        {["buyer", "vendor", "admin"].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                      <button
                        onClick={() =>
                          update("/" + r.id, { is_active: !r.is_active })
                        }
                      >
                        {r.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </>
                  )}
                  {tab === "catalog" && (
                    <>
                      <button onClick={() => set("active")}>Approve</button>
                      <button onClick={() => set("inactive")}>Reject</button>
                    </>
                  )}
                  {tab === "orders" && (
                    <>
                      {r.status === "pending" && (
                        <button onClick={() => set("confirmed")}>
                          Confirm
                        </button>
                      )}
                      {["pending", "confirmed"].includes(r.status!) && (
                        <button onClick={() => set("cancelled")}>Cancel</button>
                      )}
                      {r.status === "shipped" && (
                        <button onClick={() => set("delivered")}>
                          Mark delivered
                        </button>
                      )}
                    </>
                  )}
                  {tab === "payouts" && r.status === "pending" && (
                    <>
                      <button onClick={() => set("approved")}>Approve</button>
                      <button onClick={() => set("rejected")}>Reject</button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
