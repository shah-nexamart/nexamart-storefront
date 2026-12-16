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
  daily: { day: string; revenue: number; orders: number }[];
  top: { product_name: string; units: number }[];
};
const tabs = {
  analytics: "Overview",
  users: "Users",
  vendors: "Stores",
  catalog: "Products",
  orders: "Orders",
  payouts: "Payouts",
  settings: "Settings",
};
type Tab = keyof typeof tabs;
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
          <h3>Best sellers</h3>
          {report?.top.map((p, i) => (
            <p key={i}>
              {p.product_name} · {p.units} units
            </p>
          ))}
        </>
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
                  {tab === "vendors" && (
                    <button
                      onClick={() =>
                        set(r.status === "approved" ? "suspended" : "approved")
                      }
                    >
                      {r.status === "approved" ? "Suspend" : "Approve"}
                    </button>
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
