"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Minus,
  Plus,
  ShoppingBag,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { api, Product, Session, dollars, Item } from "./api";

type Panel = "bag" | "account" | "orders" | "checkout" | "support" | "";
type CartItem = Item & { item: Product };
type Order = {
  payments?: { payment_method: string; status: string }[];
  id: string;
  order_number: string;
  total_amount: string;
  status: string;
  order_items: {
    product_name: string;
    quantity: number;
    shipped_at: string | null;
  }[];
};
type Context = {
  session: Session | null;
  add: (p: Product) => void;
  notify: (msg: string) => void;
  open: (p: Panel) => void;
};
const Shop = createContext<Context | null>(null);
export const useShop = () => useContext(Shop)!;

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null),
    [bag, setBag] = useState<CartItem[]>([]),
    [panel, open] = useState<Panel>(""),
    [message, notify] = useState("");
  const [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [orders, setOrders] = useState<Order[]>([]),
    [shipping, setShipping] = useState<number | null>(null);
  const [chat, setChat] = useState<string[]>([]),
    [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    key = useRef(""),
    thread = useRef(""),
    google = useRef<HTMLDivElement>(null);
  const buyer = session?.user.role === "buyer";
  const [sandbox, setSandbox] = useState(false);
  const [bagReady, setBagReady] = useState(false);
  const total = bag.reduce(
    (sum, x) => sum + x.quantity * Number(x.item.price),
    0,
  );
  const lines = (items: CartItem[]) =>
    items.map(({ product_id, quantity }) => ({ product_id, quantity }));
  const queue = useRef(Promise.resolve());
  function change(items: CartItem[], auth = session) {
    key.current = "";
    setBag(items);
    localStorage.setItem("nx-bag", JSON.stringify(items));
    if (auth?.user.role === "buyer")
      queue.current = queue.current
        .then(async () => {
          await api("cart", auth.accessToken, lines(items), "PUT");
        })
        .catch(() => notify("Bag saved on this device only."));
  }
  async function login(auth: Session) {
    const owner = localStorage.getItem("nx-bag-owner");
    if (owner && owner !== auth.user.id) {
      localStorage.removeItem("nx-bag");
      setBag([]);
    }
    localStorage.setItem("nx-bag-owner", auth.user.id);
    localStorage.setItem("nx-active", "1");
    setSession(auth);
    if (auth.user.role !== "buyer") {
      open("");
      return;
    }
    try {
      const remote = await api<Item[]>("cart", auth.accessToken);
      const local: CartItem[] = JSON.parse(
        localStorage.getItem("nx-bag") || "[]",
      );
      const merged = new Map(
        [...remote, ...lines(local)].map((x) => [x.product_id, x.quantity]),
      );
      if (merged.size) {
        const { items } = await api<{ items: Product[] }>(
          "products?ids=" + [...merged.keys()].slice(0, 50).join(","),
        );
        if (localStorage.getItem("nx-bag-owner") !== auth.user.id) return;
        change(
          items.map((item) => ({
            item,
            product_id: item.id,
            quantity: merged.get(item.id)!,
          })),
          auth,
        );
      }
    } catch {
      notify("Unable to sync the bag. Check your connection.");
    } finally {
      if (localStorage.getItem("nx-bag-owner") === auth.user.id) open("");
    }
  }
  useEffect(() => {
    thread.current = crypto.randomUUID();
    try {
      if (!localStorage.getItem("nx-bag-owner"))
        setBag(JSON.parse(localStorage.getItem("nx-bag") || "[]"));
    } catch {
      localStorage.removeItem("nx-bag");
    }
    const callback = new URL(location.href);
    const signedIn = callback.searchParams.get("auth") === "success";
    if (callback.searchParams.has("auth")) {
      callback.searchParams.delete("auth");
      history.replaceState(history.state, "", callback);
    }
    if (signedIn || localStorage.getItem("nx-active")) {
      api<Session>("auth/refresh", undefined, {})
        .then(login)
        .catch(() => {
          localStorage.removeItem("nx-active");
          localStorage.removeItem("nx-bag-owner");
          localStorage.removeItem("nx-bag");
        });
    }
  }, []);
  useEffect(() => {
    if (!session) return;
    const id = setTimeout(
      () =>
        api<Session>("auth/refresh", undefined, {})
          .then(setSession)
          .catch(() => {
            setSession(null);
            notify("Please sign in again.");
          }),
      12 * 60000,
    );
    return () => clearTimeout(id);
  }, [session]);
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => notify(""), 3500);
    return () => clearTimeout(id);
  }, [message]);
  useEffect(() => {
    setError("");
    setBagReady(false);
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
    if (panel === "orders" && session)
      api<Order[]>("orders", session.accessToken)
        .then(setOrders)
        .catch((e) => setError(e.message));
    if (panel === "bag" && bag.length) {
      let active = true;
      Promise.all([
        api<{ items: Product[] }>(
          "products?ids=" + bag.map((x) => x.product_id).join(","),
        ),
        api<{ shipping: string; sandbox: boolean }>("settings"),
      ])
        .then(([data, fees]) => {
          if (!active) return;
          setShipping(Number(fees.shipping));
          setSandbox(fees.sandbox);
          setBagReady(true);
          const updated = bag.flatMap((line) => {
            const item = data.items.find((p) => p.id === line.product_id);
            if (!item?.stock_quantity) return [];
            return [
              {
                ...line,
                item,
                quantity: Math.min(line.quantity, item.stock_quantity),
              },
            ];
          });
          if (JSON.stringify(lines(updated)) !== JSON.stringify(lines(bag)))
            setError("The bag was adjusted to match current stock.");
          setBag((current) => (current === bag ? updated : current));
        })
        .catch(() => {
          if (active) setError("Could not refresh stock.");
        });
      return () => {
        active = false;
      };
    }
    if (panel === "account" && !session && !register) {
      api<{ googleClientId: string | null }>("auth/config")
        .then(({ googleClientId }) => {
          if (!googleClientId || !google.current) return;
          const script = document.createElement("script");
          script.src = "https://accounts.google.com/gsi/client";
          script.onload = () => {
            const googleId = (
              window as unknown as {
                google: {
                  accounts: {
                    id: {
                      initialize: (o: object) => void;
                      renderButton: (e: HTMLElement, o: object) => void;
                    };
                  };
                };
              }
            ).google.accounts.id;
            googleId.initialize({
              client_id: googleClientId,
              callback: ({ credential }: { credential: string }) =>
                api<Session>("auth/google", undefined, { credential })
                  .then(login)
                  .catch((e) => setError(e.message)),
            });
            if (google.current)
              googleId.renderButton(google.current, { theme: "outline" });
          };
          document.head.appendChild(script);
        })
        .catch(() => {});
    }
  }, [panel, register]);
  function add(item: Product) {
    const existing = bag.find((x) => x.product_id === item.id);
    if (existing && existing.quantity >= Math.min(99, item.stock_quantity)) {
      notify("No more stock available");
      return;
    }
    if (!existing && bag.length >= 50) {
      notify("Your bag holds up to 50 different products.");
      return;
    }
    change(
      existing
        ? bag.map((x) =>
            x === existing ? { ...x, quantity: x.quantity + 1 } : x,
          )
        : [...bag, { item, product_id: item.id, quantity: 1 }],
    );
    notify("Added " + item.name + " to your bag");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    try {
      if (panel === "account") {
        if (session) {
          await api("auth/logout", undefined, {});
          localStorage.removeItem("nx-active");
          localStorage.removeItem("nx-bag-owner");
          change([], null);
          setSession(null);
          setOrders([]);
          setChat([]);
          open("");
        } else {
          if (!fields.store) delete fields.store;
          await login(
            await api<Session>(
              register ? "auth/register" : "auth/login",
              undefined,
              fields,
            ),
          );
        }
      }
      if (panel === "checkout" && session) {
        const { payment_method, ...address } = fields;
        key.current ||= crypto.randomUUID();
        const result = await api<Order>("orders", session.accessToken, {
          items: lines(bag),
          address,
          payment_method,
          expected_cents: Math.round((total + shipping!) * 100),
          request_key: key.current,
        });
        change([]);
        open("orders");
        notify("Order " + result.order_number + " placed");
      }
      if (panel === "support" && session) {
        const result = await api<{ answer: string }>(
          "ai/support",
          session.accessToken,
          { message: fields.message, conversation: thread.current },
        );
        setChat([...chat, String(fields.message), result.answer]);
        form.reset();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const heading = {
    account: session ? "My account" : register ? "Create account" : "Sign in",
    bag: "Shopping bag",
    checkout: "Delivery details",
    orders: "My orders",
    support: "Order support",
    "": "",
  };
  return (
    <Shop.Provider value={{ session, add, notify, open }}>
      <header>
        <nav>
          <Link className="logo" href="/">
            <span>N</span>NexaMart
          </Link>
          <form className="search" action="/">
            <Search size={20} />
            <input
              aria-label="Search"
              name="q"
              placeholder="Search products…"
              maxLength={120}
              required
            />
          </form>
          <a className="sell" href="/vendor">
            Sell on NexaMart <ArrowUpRight size={16} />
          </a>
          <button
            aria-label={session?.user.first_name || "Sign in"}
            onClick={() => open("account")}
          >
            <UserRound />
            <span>{session?.user.first_name || "Sign in"}</span>
          </button>
          <button
            onClick={() => open("bag")}
            aria-label={
              "Shopping bag · " +
              bag.reduce((n, x) => n + x.quantity, 0) +
              " items"
            }
          >
            <ShoppingBag />
            <b>{bag.reduce((n, x) => n + x.quantity, 0)}</b>
          </button>
        </nav>
      </header>
      <main>{children}</main>
      <footer>
        <Link className="logo" href="/">
          NexaMart
        </Link>
        <a href="/vendor">Vendor portal</a>
        <Link href="/admin">Admin</Link>
      </footer>
      {message && <aside role="status">{message}</aside>}
      <dialog ref={dialog} onCancel={() => open("")}>
        <div className="row spread">
          <h2>{heading[panel]}</h2>
          <button aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
        </div>
        {panel === "account" && (
          <form onSubmit={submit}>
            {session ? (
              <>
                <p>{session.user.email}</p>
                {buyer && (
                  <>
                    <button type="button" onClick={() => open("orders")}>
                      Order history
                    </button>
                    <button type="button" onClick={() => open("support")}>
                      Ask about an order
                    </button>
                  </>
                )}
                {session.user.role === "admin" && (
                  <a href="/admin">Open dashboard</a>
                )}
                {session.user.role === "vendor" && (
                  <a href="/vendor">Manage store</a>
                )}
              </>
            ) : (
              <>
                {register && (
                  <>
                    <input
                      required
                      name="first_name"
                      placeholder="First name"
                    />
                    <input required name="last_name" placeholder="Last name" />
                    <input
                      name="store"
                      placeholder="Store name (sellers only)"
                    />
                  </>
                )}
                <input
                  required
                  name="email"
                  type="email"
                  placeholder="Email address"
                />
                <input
                  required
                  type="password"
                  minLength={8}
                  name="password"
                  placeholder="Password (8+ characters)"
                />
              </>
            )}
            <button disabled={busy} className="primary">
              {session ? "Sign out" : heading.account}
            </button>
            {!session && (
              <>
                <button type="button" onClick={() => setRegister(!register)}>
                  {register
                    ? "Already registered? Sign in"
                    : "Create an account"}
                </button>
                {!register && <div ref={google} />}
              </>
            )}
          </form>
        )}
        {panel === "bag" &&
          (!bag.length ? (
            <p>Your bag is empty.</p>
          ) : (
            <>
              {bag.map((x) => (
                <div className="line" key={x.product_id}>
                  <strong>{x.item.name}</strong>
                  <div className="row">
                    <button
                      aria-label="Decrease quantity"
                      onClick={() =>
                        change(
                          bag
                            .map((i) =>
                              i === x ? { ...i, quantity: i.quantity - 1 } : i,
                            )
                            .filter((i) => i.quantity),
                        )
                      }
                    >
                      <Minus size={16} />
                    </button>
                    {x.quantity}
                    <button
                      aria-label="Increase quantity"
                      onClick={() => add(x.item)}
                    >
                      <Plus size={16} />
                    </button>
                    {dollars(x.quantity * Number(x.item.price))}
                  </div>
                </div>
              ))}
              <h3>Subtotal {dollars(total)}</h3>
              <button
                className="primary"
                disabled={!!session && (!buyer || !bagReady)}
                onClick={() => open(buyer ? "checkout" : "account")}
              >
                {buyer ? "Checkout" : "Sign in as a buyer to check out"}
              </button>
            </>
          ))}
        {panel === "checkout" && (
          <form onSubmit={submit}>
            {[
              ["street", "Street address"],
              ["city", "City"],
              ["postal_code", "Postal code"],
              ["country", "Country"],
              ["phone", "Phone number"],
            ].map(([name, label]) => (
              <input key={name} name={name} placeholder={label} required />
            ))}
            {shipping === null ? (
              <p>Shipping unavailable. Reload to try again.</p>
            ) : (
              <>
                <p>
                  Shipping {dollars(shipping)}
                  {!sandbox && " · Cash on delivery"}
                </p>
                {sandbox && (
                  <label>
                    Payment method{" "}
                    <select
                      name="payment_method"
                      onChange={() => {
                        key.current = "";
                      }}
                    >
                      <option value="cod">Cash on delivery</option>
                      <option value="test_approve">Sandbox · approve</option>
                      <option value="test_decline">Sandbox · decline</option>
                    </select>
                  </label>
                )}
                <button className="primary" disabled={busy}>
                  Place order · {dollars(total + shipping)}
                </button>
              </>
            )}
          </form>
        )}
        {panel === "orders" &&
          (!orders.length ? (
            <p>No orders to show.</p>
          ) : (
            orders.map((order) => (
              <section className="line" key={order.id}>
                <b>
                  {order.order_number} · {order.status}
                </b>
                <p>
                  {order.order_items
                    .map((i) => i.quantity + " × " + i.product_name)
                    .join(", ")}
                </p>
                {dollars(order.total_amount)}
                {order.payments?.[0]?.payment_method === "test_approve" && (
                  <p>
                    Sandbox payment ·{" "}
                    {order.status === "cancelled"
                      ? "refunded"
                      : order.payments[0].status}
                  </p>
                )}
                {["confirmed", "pending"].includes(order.status) &&
                  !order.order_items.some((i) => i.shipped_at) && (
                    <button
                      onClick={() =>
                        api(
                          "orders/" + order.id,
                          session?.accessToken,
                          { status: "cancelled" },
                          "PATCH",
                        )
                          .then(() =>
                            setOrders(
                              orders.map((o) =>
                                o === order ? { ...o, status: "cancelled" } : o,
                              ),
                            ),
                          )
                          .catch((e) => setError(e.message))
                      }
                    >
                      Cancel order
                    </button>
                  )}
              </section>
            ))
          ))}
        {panel === "support" && (
          <form onSubmit={submit}>
            {chat.map((line, i) => (
              <p key={i}>
                {i % 2 ? "NexaMart" : "You"} · {line}
              </p>
            ))}
            <input
              name="message"
              placeholder="Where is my latest order?"
              required
            />
            <button disabled={busy}>Send</button>
          </form>
        )}
        {error && <p role="alert">{error}</p>}
      </dialog>
    </Shop.Provider>
  );
}
