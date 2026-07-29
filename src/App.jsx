import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Search, Plus, Minus, Trash2, ShoppingCart, Package, Users as UsersIcon,
  TrendingUp, AlertTriangle, Wifi, WifiOff, LogOut, X, Check, Pencil, Save,
  Truck, Home, CreditCard, Clock, PauseCircle,
  PlayCircle, UserPlus, Printer, ChevronRight, ShieldCheck, Stethoscope,
  Boxes, Receipt, IndianRupee, RefreshCw, CloudOff,
  Building2, PackagePlus, ScanLine
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from "recharts";

/* ---------------------------------------------------------------------- */
/* Constants & helpers                                                    */
/* ---------------------------------------------------------------------- */

const STORAGE_KEY = "pharmacy-pos-db-v1";

const CATEGORIES = ["Tablet", "Capsule", "Syrup", "Injection", "Ointment", "Drops", "Device", "Other"];
const UNITS = ["Strip", "Bottle", "Box", "Piece", "Tube", "Vial"];
const PAYMENT_MODES = ["Cash", "Card", "UPI", "Due"];

const ROLE_TABS = {
  admin: ["dashboard", "pos", "products", "inventory", "purchases", "customers", "reports", "users"],
  pharmacist: ["dashboard", "pos", "products", "inventory", "purchases", "customers", "reports"],
  cashier: ["dashboard", "pos", "customers"],
};

const ROLE_LABEL = { admin: "Admin", pharmacist: "Pharmacist", cashier: "Cashier" };
const ROLE_COLOR = {
  admin: "bg-violet-100 text-violet-700 border-violet-200",
  pharmacist: "bg-teal-100 text-teal-700 border-teal-200",
  cashier: "bg-amber-100 text-amber-700 border-amber-200",
};

const uid = (p = "id") => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const inr = (n) =>
  "₹" + (Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const todayISO = () => new Date().toISOString().slice(0, 10);

const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const diff = new Date(dateStr) - new Date(todayISO());
  return Math.round(diff / 86400000);
};

const genBarcode = () => (8900000000000 + Math.floor(Math.random() * 99999999)).toString();

function seedDb() {
  const p = (o) => ({
    id: uid("prod"),
    unit: "Strip",
    gst: 12,
    minStock: 15,
    batchNo: "B" + Math.floor(1000 + Math.random() * 8999),
    expiryDate: addDays(365 + Math.floor(Math.random() * 400)),
    barcode: genBarcode(),
    createdAt: Date.now(),
    ...o,
  });
  const products = [
    p({ name: "Paracetamol 500mg", category: "Tablet", mrp: 30, purchasePrice: 16, sellingPrice: 28, stock: 120 }),
    p({ name: "Amoxicillin 250mg", category: "Capsule", mrp: 85, purchasePrice: 48, sellingPrice: 80, stock: 60 }),
    p({ name: "Cetirizine 10mg", category: "Tablet", mrp: 22, purchasePrice: 11, sellingPrice: 20, stock: 200 }),
    p({ name: "Azithromycin 500mg", category: "Tablet", mrp: 110, purchasePrice: 62, sellingPrice: 105, stock: 8 }),
    p({ name: "Ibuprofen 400mg", category: "Tablet", mrp: 40, purchasePrice: 20, sellingPrice: 38, stock: 90 }),
    p({ name: "Vitamin C 500mg", category: "Tablet", mrp: 65, purchasePrice: 32, sellingPrice: 60, stock: 150 }),
    p({ name: "Cough Syrup 100ml", category: "Syrup", unit: "Bottle", mrp: 95, purchasePrice: 55, sellingPrice: 90, stock: 40 }),
    p({ name: "ORS Sachet", category: "Other", unit: "Piece", mrp: 20, purchasePrice: 9, sellingPrice: 18, stock: 300 }),
    p({ name: "Metformin 500mg", category: "Tablet", mrp: 48, purchasePrice: 24, sellingPrice: 45, stock: 5 }),
    p({ name: "Omeprazole 20mg", category: "Capsule", mrp: 75, purchasePrice: 40, sellingPrice: 70, stock: 25 }),
    p({ name: "Betadine Ointment", category: "Ointment", unit: "Tube", mrp: 55, purchasePrice: 28, sellingPrice: 50, stock: 35, expiryDate: addDays(20) }),
    p({ name: "Insulin Injection", category: "Injection", unit: "Vial", mrp: 320, purchasePrice: 210, sellingPrice: 300, stock: 12, expiryDate: addDays(10) }),
  ];
  const customers = [
    { id: "walkin", name: "Walk-in Customer", phone: "-", address: "-", dueAmount: 0, totalPurchases: 0, payments: [], createdAt: Date.now() },
    { id: uid("cust"), name: "Sunita Rao", phone: "9876500001", address: "12 MG Road", dueAmount: 220, totalPurchases: 4300, payments: [], createdAt: Date.now() },
    { id: uid("cust"), name: "Rakesh Iyer", phone: "9876500002", address: "45 Park St", dueAmount: 0, totalPurchases: 1850, payments: [], createdAt: Date.now() },
  ];
  const suppliers = [
    { id: uid("sup"), name: "MedPlus Distributors", phone: "9998887771", address: "Wholesale Market, Sector 5" },
    { id: uid("sup"), name: "Apex Pharma Supply Co.", phone: "9998887772", address: "Industrial Area, Phase 2" },
  ];
  const users = [
    { id: uid("user"), name: "Rahul Sharma", username: "admin", role: "admin" },
    { id: uid("user"), name: "Priya Verma", username: "priya", role: "pharmacist" },
    { id: uid("user"), name: "Aman Khan", username: "aman", role: "cashier" },
  ];
  return {
    shop: { name: "MediCare Pharmacy", address: "Shop No. 4, Health Plaza, Chattogram", phone: "01700-000000", gstin: "22AAAAA0000A1Z5" },
    products, customers, suppliers, purchases: [], bills: [], users,
    stockLog: [], activeBillTabs: [{ tabId: uid("tab"), customerId: "walkin", items: [], discountPct: 0, paymentMode: "Cash", amountPaid: "" }],
    nextBillNo: 1001,
  };
}

function calcCartTotals(items) {
  let subtotal = 0, taxTotal = 0, mrpTotal = 0;
  items.forEach((it) => {
    const lineBase = it.price * it.qty;
    const lineDiscount = lineBase * ((it.discount || 0) / 100);
    const taxable = lineBase - lineDiscount;
    const tax = taxable * ((it.gst || 0) / 100);
    subtotal += taxable;
    taxTotal += tax;
    mrpTotal += it.mrp * it.qty;
  });
  return { subtotal, taxTotal, mrpTotal, grandTotal: subtotal + taxTotal };
}

function stockStatus(prod) {
  if (prod.stock <= 0) return { label: "Out of stock", color: "text-red-600 bg-red-50 border-red-200" };
  if (prod.stock <= prod.minStock) return { label: "Low stock", color: "text-amber-600 bg-amber-50 border-amber-200" };
  return { label: "In stock", color: "text-emerald-600 bg-emerald-50 border-emerald-200" };
}

function expiryStatus(prod) {
  const d = daysUntil(prod.expiryDate);
  if (d === null) return { label: "-", color: "text-slate-400" };
  if (d < 0) return { label: "Expired", color: "text-red-600 bg-red-50 border-red-200" };
  if (d <= 30) return { label: `${d}d left`, color: "text-amber-600 bg-amber-50 border-amber-200" };
  return { label: new Date(prod.expiryDate).toLocaleDateString("en-IN"), color: "text-slate-500" };
}

/* ---------------------------------------------------------------------- */
/* Small UI primitives                                                    */
/* ---------------------------------------------------------------------- */

const Badge = ({ children, className = "" }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${className}`}>
    {children}
  </span>
);

const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}>{children}</div>
);

const Button = ({ children, variant = "primary", className = "", ...rest }) => {
  const variants = {
    primary: "bg-teal-600 hover:bg-teal-700 text-white shadow-sm",
    secondary: "bg-white hover:bg-slate-50 text-slate-700 border border-slate-300",
    danger: "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200",
    ghost: "hover:bg-slate-100 text-slate-600",
    dark: "bg-slate-900 hover:bg-slate-800 text-white",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

const Input = (props) => (
  <input
    {...props}
    className={`w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 ${props.className || ""}`}
  />
);

const Select = (props) => (
  <select
    {...props}
    className={`w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 ${props.className || ""}`}
  >
    {props.children}
  </select>
);

const Field = ({ label, children }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-500 mb-1">{label}</span>
    {children}
  </label>
);

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={`bg-white rounded-2xl shadow-xl w-full ${wide ? "max-w-3xl" : "max-w-md"} max-h-[90vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white rounded-t-2xl">
          <h3 className="font-semibold text-slate-800">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function Toast({ toasts }) {
  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-2.5 rounded-lg shadow-lg text-sm font-medium text-white ${
            t.type === "error" ? "bg-red-600" : t.type === "warn" ? "bg-amber-500" : "bg-slate-900"
          }`}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Login                                                                  */
/* ---------------------------------------------------------------------- */

function LoginScreen({ users, onLogin, shopName }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/10 border border-white/20 mb-3">
            <Stethoscope className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold text-white">{shopName}</h1>
          <p className="text-teal-200 text-sm mt-1">Pharmacy Management System</p>
        </div>
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-400 mb-3 uppercase tracking-wide">Select your account to sign in</p>
          <div className="space-y-2">
            {users.map((u) => (
              <button
                key={u.id}
                onClick={() => onLogin(u)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-800 text-white flex items-center justify-center font-semibold text-sm">
                    {u.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-semibold text-slate-800">{u.name}</div>
                    <div className="text-xs text-slate-400">@{u.username}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={ROLE_COLOR[u.role]}>{ROLE_LABEL[u.role]}</Badge>
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-teal-500" />
                </div>
              </button>
            ))}
          </div>
        </Card>
        <p className="text-center text-xs text-teal-300/70 mt-5">Demo mode — click any account to sign in, no password required</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Dashboard                                                              */
/* ---------------------------------------------------------------------- */

function Dashboard({ db, currentUser, goTo }) {
  const today = todayISO();
  const completedBills = db.bills.filter((b) => b.status === "completed");
  const todaysBills = completedBills.filter((b) => b.createdAt.slice(0, 10) === today);
  const todaysSales = todaysBills.reduce((s, b) => s + b.grandTotal, 0);
  const totalDue = db.customers.reduce((s, c) => s + (c.dueAmount || 0), 0);
  const lowStock = db.products.filter((p) => p.stock <= p.minStock);
  const expiring = db.products.filter((p) => {
    const d = daysUntil(p.expiryDate);
    return d !== null && d <= 30;
  });
  const pendingBills = db.bills.filter((b) => b.status === "pending");

  // Stock value tied up in items expiring within 30 days (at cost price) — the
  // realistic "loss" figure, since that's what the pharmacy actually paid for it.
  const expiryLossValue = expiring.reduce((s, p) => s + p.purchasePrice * p.stock, 0);
  const expiryLossRevenue = expiring.reduce((s, p) => s + p.sellingPrice * p.stock, 0);

  const [chartRange, setChartRange] = useState("week");
  const chartData = useMemo(() => {
    const spanDays = chartRange === "week" ? 7 : 30;
    const days = [...Array(spanDays)].map((_, i) => addDays(-(spanDays - 1) + i));
    return days.map((day) => {
      const dayBills = completedBills.filter((b) => b.createdAt.slice(0, 10) === day);
      return {
        date: new Date(day).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        sales: dayBills.reduce((s, b) => s + b.grandTotal, 0),
        bills: dayBills.length,
      };
    });
  }, [completedBills, chartRange]);
  const chartTotal = chartData.reduce((s, d) => s + d.sales, 0);
  const chartAvgPerDay = chartData.length ? chartTotal / chartData.length : 0;

  const stats = [
    { label: "Today's Sales", value: inr(todaysSales), icon: IndianRupee, color: "bg-teal-50 text-teal-600" },
    { label: "Bills Today", value: todaysBills.length, icon: Receipt, color: "bg-violet-50 text-violet-600" },
    { label: "Outstanding Dues", value: inr(totalDue), icon: CreditCard, color: "bg-amber-50 text-amber-600" },
    { label: "Low Stock Items", value: lowStock.length, icon: Boxes, color: "bg-red-50 text-red-600" },
    { label: "Expiry Loss Risk", value: inr(expiryLossValue), icon: AlertTriangle, color: "bg-red-50 text-red-600" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Welcome back, {currentUser.name.split(" ")[0]} 👋</h2>
        <p className="text-sm text-slate-500">Here's what's happening at {db.shop.name} today.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${s.color}`}>
              <s.icon size={18} />
            </div>
            <div className="text-lg font-bold text-slate-800">{s.value}</div>
            <div className="text-xs text-slate-500">{s.label}</div>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <TrendingUp size={16} className="text-teal-600" /> Sales trend
            </h3>
            <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
              {[["week", "7 days"], ["month", "30 days"]].map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setChartRange(val)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    chartRange === val ? "bg-white text-teal-700 shadow-sm" : "text-slate-500"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-400 mb-2">
            {inr(chartTotal)} total · {inr(chartAvgPerDay)} avg/day
          </p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={chartRange === "month" ? 4 : 0} />
              <YAxis tick={{ fontSize: 10 }} width={40} />
              <Tooltip formatter={(v, name) => (name === "sales" ? inr(v) : v)} />
              <Bar dataKey="sales" fill="#0d9488" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-1">
            <Clock size={16} className="text-red-500" /> Expiry loss estimate
          </h3>
          <p className="text-xs text-slate-400 mb-3">Value of stock expiring within 30 days</p>
          <div className="text-2xl font-bold text-red-600 mb-1">{inr(expiryLossValue)}</div>
          <div className="text-xs text-slate-400 mb-3">at cost price · {inr(expiryLossRevenue)} in lost revenue if unsold</div>
          {expiring.length === 0 ? (
            <p className="text-sm text-slate-400">No stock at risk right now.</p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {[...expiring].sort((a, b) => a.purchasePrice * a.stock < b.purchasePrice * b.stock ? 1 : -1).slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between text-xs">
                  <div className="min-w-0">
                    <div className="text-slate-700 font-medium truncate">{p.name}</div>
                    <div className="text-slate-400">{expiryStatus(p).label} · {p.stock} in stock</div>
                  </div>
                  <span className="font-semibold text-red-500 shrink-0 ml-2">{inr(p.purchasePrice * p.stock)}</span>
                </div>
              ))}
            </div>
          )}
          <button onClick={() => goTo("inventory")} className="text-xs text-teal-600 font-medium mt-3 hover:underline">
            Review expiring stock →
          </button>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-500" /> Low stock alerts
            </h3>
            <button onClick={() => goTo("inventory")} className="text-xs text-teal-600 font-medium hover:underline">
              View all
            </button>
          </div>
          {lowStock.length === 0 ? (
            <p className="text-sm text-slate-400">All stock levels are healthy.</p>
          ) : (
            <div className="space-y-2">
              {lowStock.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700">{p.name}</span>
                  <Badge className={stockStatus(p).color}>{p.stock} left</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Clock size={16} className="text-red-500" /> Expiring soon
            </h3>
            <button onClick={() => goTo("inventory")} className="text-xs text-teal-600 font-medium hover:underline">
              View all
            </button>
          </div>
          {expiring.length === 0 ? (
            <p className="text-sm text-slate-400">Nothing expiring in the next 30 days.</p>
          ) : (
            <div className="space-y-2">
              {expiring.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700">{p.name}</span>
                  <Badge className={expiryStatus(p).color}>{expiryStatus(p).label}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {pendingBills.length > 0 && (
        <Card className="p-4">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-3">
            <PauseCircle size={16} className="text-slate-500" /> Pending bills ({pendingBills.length})
          </h3>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
            {pendingBills.map((b) => (
              <button
                key={b.id}
                onClick={() => goTo("pos")}
                className="text-left p-3 rounded-lg border border-slate-200 hover:border-teal-400 text-sm"
              >
                <div className="font-medium text-slate-700">Bill #{b.billNo}</div>
                <div className="text-xs text-slate-400">{b.items.length} items · {inr(b.grandTotal)}</div>
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* POS                                                                    */
/* ---------------------------------------------------------------------- */

function QuickAddProductModal({ onClose, onCreate, prefillBarcode }) {
  const [form, setForm] = useState({
    name: "", category: "Tablet", mrp: "", sellingPrice: "", stock: "10", unit: "Strip",
    barcode: prefillBarcode || "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = () => {
    if (!form.name || !form.mrp || !form.sellingPrice) return;
    onCreate({
      id: uid("prod"),
      name: form.name,
      category: form.category,
      unit: form.unit,
      mrp: Number(form.mrp),
      sellingPrice: Number(form.sellingPrice),
      purchasePrice: Number(form.sellingPrice) * 0.8,
      stock: Number(form.stock) || 0,
      minStock: 10,
      gst: 12,
      batchNo: "B" + Math.floor(1000 + Math.random() * 8999),
      expiryDate: addDays(730),
      barcode: form.barcode || genBarcode(),
      createdAt: Date.now(),
    });
  };
  return (
    <Modal title="Quick add product" onClose={onClose}>
      <div className="space-y-3">
        <Field label="Product name">
          <Input autoFocus value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Paracetamol 650mg" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <Select value={form.category} onChange={(e) => set("category", e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Unit">
            <Select value={form.unit} onChange={(e) => set("unit", e.target.value)}>
              {UNITS.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="MRP (₹)">
            <Input type="number" value={form.mrp} onChange={(e) => set("mrp", e.target.value)} />
          </Field>
          <Field label="Selling price (₹)">
            <Input type="number" value={form.sellingPrice} onChange={(e) => set("sellingPrice", e.target.value)} />
          </Field>
          <Field label="Opening stock">
            <Input type="number" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
          </Field>
        </div>
        <Field label="Barcode (optional — auto-generated if blank)">
          <Input value={form.barcode} onChange={(e) => set("barcode", e.target.value)} placeholder="Scan or leave blank" />
        </Field>
        <Button className="w-full mt-2" onClick={submit}>
          <PackagePlus size={16} /> Create & add to bill
        </Button>
      </div>
    </Modal>
  );
}

function POSView({ db, updateDb, currentUser, isOnline, pushToast, canManage }) {
  const tabs = db.activeBillTabs;
  const [activeTabId, setActiveTabId] = useState(tabs[0]?.tabId);
  const [search, setSearch] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [showPending, setShowPending] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const scanRef = useRef(null);

  useEffect(() => {
    if (!tabs.find((t) => t.tabId === activeTabId) && tabs.length) setActiveTabId(tabs[0].tabId);
  }, [tabs, activeTabId]);

  useEffect(() => {
    scanRef.current?.focus();
  }, [activeTabId]);

  const activeTab = tabs.find((t) => t.tabId === activeTabId) || tabs[0];

  const setActiveTab = (patch) => {
    updateDb((d) => ({
      ...d,
      activeBillTabs: d.activeBillTabs.map((t) => (t.tabId === activeTab.tabId ? { ...t, ...patch } : t)),
    }));
  };

  const addNewTab = () => {
    if (tabs.length >= 6) return pushToast("Maximum 6 concurrent bills", "warn");
    const t = { tabId: uid("tab"), customerId: "walkin", items: [], discountPct: 0, paymentMode: "Cash", amountPaid: "" };
    updateDb((d) => ({ ...d, activeBillTabs: [...d.activeBillTabs, t] }));
    setActiveTabId(t.tabId);
  };

  const closeTab = (tabId, e) => {
    e.stopPropagation();
    if (tabs.length === 1) {
      updateDb((d) => ({
        ...d,
        activeBillTabs: [{ tabId: uid("tab"), customerId: "walkin", items: [], discountPct: 0, paymentMode: "Cash", amountPaid: "" }],
      }));
      return;
    }
    updateDb((d) => ({ ...d, activeBillTabs: d.activeBillTabs.filter((t) => t.tabId !== tabId) }));
  };

  const addProductToCart = (product) => {
    if (product.stock <= 0) return pushToast(`${product.name} is out of stock`, "error");
    const items = [...activeTab.items];
    const idx = items.findIndex((i) => i.productId === product.id);
    if (idx >= 0) {
      if (items[idx].qty + 1 > product.stock) return pushToast("Not enough stock", "error");
      items[idx] = { ...items[idx], qty: items[idx].qty + 1 };
    } else {
      items.push({ productId: product.id, name: product.name, mrp: product.mrp, price: product.sellingPrice, gst: product.gst, discount: 0, qty: 1, unit: product.unit, batchNo: product.batchNo });
    }
    setActiveTab({ items });
    setSearch("");
  };

  const handleBarcodeSubmit = () => {
    const code = barcodeInput.trim();
    if (!code) return;
    const product = db.products.find((p) => p.barcode === code);
    if (product) {
      addProductToCart(product);
      setBarcodeInput("");
    } else {
      setQuickAddOpen(true);
    }
  };

  const updateQty = (productId, qty) => {
    const product = db.products.find((p) => p.id === productId);
    if (qty > product.stock) return pushToast("Not enough stock", "error");
    if (qty <= 0) {
      setActiveTab({ items: activeTab.items.filter((i) => i.productId !== productId) });
      return;
    }
    setActiveTab({ items: activeTab.items.map((i) => (i.productId === productId ? { ...i, qty } : i)) });
  };

  const updateDiscount = (productId, discount) => {
    setActiveTab({ items: activeTab.items.map((i) => (i.productId === productId ? { ...i, discount: Math.max(0, Math.min(100, discount)) } : i)) });
  };

  const removeItem = (productId) => setActiveTab({ items: activeTab.items.filter((i) => i.productId !== productId) });

  const totals = calcCartTotals(activeTab?.items || []);
  const savings = totals.mrpTotal - totals.subtotal;

  const holdBill = () => {
    if (!activeTab.items.length) return;
    const bill = {
      id: uid("bill"),
      billNo: db.nextBillNo,
      customerId: activeTab.customerId,
      items: activeTab.items,
      ...totals,
      grandTotal: totals.grandTotal,
      paid: 0,
      due: totals.grandTotal,
      paymentMode: activeTab.paymentMode,
      status: "pending",
      synced: isOnline,
      createdAt: new Date().toISOString(),
      cashier: currentUser.name,
    };
    updateDb((d) => ({
      ...d,
      bills: [...d.bills, bill],
      nextBillNo: d.nextBillNo + 1,
      activeBillTabs: d.activeBillTabs.map((t) =>
        t.tabId === activeTab.tabId ? { tabId: uid("tab"), customerId: "walkin", items: [], discountPct: 0, paymentMode: "Cash", amountPaid: "" } : t
      ),
    }));
    pushToast(`Bill #${bill.billNo} held as pending`);
  };

  const resumePending = (bill) => {
    updateDb((d) => ({
      ...d,
      bills: d.bills.filter((b) => b.id !== bill.id),
      activeBillTabs: [...d.activeBillTabs, { tabId: uid("tab"), customerId: bill.customerId, items: bill.items, discountPct: 0, paymentMode: bill.paymentMode, amountPaid: "" }],
    }));
    setShowPending(false);
    pushToast(`Bill #${bill.billNo} resumed`);
  };

  const checkout = () => {
    if (!activeTab.items.length) return pushToast("Cart is empty", "error");
    const paid = activeTab.paymentMode === "Due" ? Number(activeTab.amountPaid || 0) : totals.grandTotal;
    if (activeTab.paymentMode === "Due" && activeTab.customerId === "walkin") {
      return pushToast("Select a registered customer for due payment", "error");
    }
    const due = totals.grandTotal - paid;
    const bill = {
      id: uid("bill"),
      billNo: db.nextBillNo,
      customerId: activeTab.customerId,
      items: activeTab.items,
      ...totals,
      grandTotal: totals.grandTotal,
      paid,
      due,
      paymentMode: activeTab.paymentMode,
      status: "completed",
      synced: isOnline,
      createdAt: new Date().toISOString(),
      cashier: currentUser.name,
    };
    updateDb((d) => {
      const products = d.products.map((p) => {
        const item = activeTab.items.find((i) => i.productId === p.id);
        return item ? { ...p, stock: p.stock - item.qty } : p;
      });
      const stockLog = [
        ...d.stockLog,
        ...activeTab.items.map((i) => ({ id: uid("log"), productId: i.productId, type: "sale", qty: -i.qty, reason: `Bill #${d.nextBillNo}`, date: new Date().toISOString(), user: currentUser.name })),
      ];
      const customers = d.customers.map((c) =>
        c.id === activeTab.customerId ? { ...c, totalPurchases: (c.totalPurchases || 0) + totals.grandTotal, dueAmount: (c.dueAmount || 0) + due } : c
      );
      return {
        ...d,
        products,
        stockLog,
        customers,
        bills: [...d.bills, bill],
        nextBillNo: d.nextBillNo + 1,
        activeBillTabs: d.activeBillTabs.map((t) =>
          t.tabId === activeTab.tabId ? { tabId: uid("tab"), customerId: "walkin", items: [], discountPct: 0, paymentMode: "Cash", amountPaid: "" } : t
        ),
      };
    });
    setReceipt(bill);
    pushToast(`Bill #${bill.billNo} completed${!isOnline ? " (offline — will sync later)" : ""}`);
  };

  const filteredProducts = search.length
    ? db.products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())).slice(0, 8)
    : [];

  const pendingBills = db.bills.filter((b) => b.status === "pending");

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-5">
      <div className="space-y-4">
        {/* Bill tabs */}
        <div className="flex items-center gap-2 flex-wrap">
          {tabs.map((t, i) => (
            <button
              key={t.tabId}
              onClick={() => setActiveTabId(t.tabId)}
              className={`group flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                t.tabId === activeTab?.tabId ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 border-slate-200 hover:border-teal-300"
              }`}
            >
              Bill {i + 1}
              {t.items.length > 0 && (
                <span className={`text-[10px] px-1.5 rounded-full ${t.tabId === activeTab?.tabId ? "bg-white/20" : "bg-teal-100 text-teal-700"}`}>
                  {t.items.length}
                </span>
              )}
              <X size={12} onClick={(e) => closeTab(t.tabId, e)} className="opacity-50 group-hover:opacity-100" />
            </button>
          ))}
          <button onClick={addNewTab} className="w-8 h-8 rounded-lg border border-dashed border-slate-300 text-slate-400 hover:border-teal-400 hover:text-teal-500 flex items-center justify-center">
            <Plus size={16} />
          </button>
          <button
            onClick={() => setShowPending((s) => !s)}
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-200 bg-white text-slate-600 hover:border-teal-300"
          >
            <PauseCircle size={14} /> Pending ({pendingBills.length})
          </button>
        </div>

        {showPending && (
          <Card className="p-3">
            {pendingBills.length === 0 ? (
              <p className="text-sm text-slate-400 py-2 text-center">No held bills</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2">
                {pendingBills.map((b) => (
                  <div key={b.id} className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 text-sm">
                    <div>
                      <div className="font-medium text-slate-700">Bill #{b.billNo} · {inr(b.grandTotal)}</div>
                      <div className="text-xs text-slate-400">{b.items.length} items</div>
                    </div>
                    <Button variant="secondary" onClick={() => resumePending(b)}><PlayCircle size={14} /> Resume</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Scanner + search */}
        <Card className="p-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Scan barcode (or type & press Enter)">
              <div className="relative">
                <ScanLine size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={scanRef}
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleBarcodeSubmit()}
                  placeholder="Scan or enter barcode…"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </Field>
            <Field label="Search by product name">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search medicines…"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                {filteredProducts.length > 0 && (
                  <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto">
                    {filteredProducts.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => addProductToCart(p)}
                        className="w-full flex items-center justify-between px-3 py-2 hover:bg-teal-50 text-left text-sm border-b border-slate-50 last:border-0"
                      >
                        <div>
                          <div className="font-medium text-slate-700">{p.name}</div>
                          <div className="text-xs text-slate-400">{p.category} · Stock: {p.stock}</div>
                        </div>
                        <div className="text-sm font-semibold text-teal-600">{inr(p.sellingPrice)}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Field>
          </div>
          {canManage && (
            <button onClick={() => setQuickAddOpen(true)} className="text-xs text-teal-600 font-medium mt-2 hover:underline flex items-center gap-1">
              <PackagePlus size={13} /> Barcode not found? Quick-create a new product
            </button>
          )}
        </Card>

        {/* Cart */}
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-2.5">Item</th>
                <th className="text-center px-2 py-2.5">Qty</th>
                <th className="text-right px-2 py-2.5">Price</th>
                <th className="text-center px-2 py-2.5">Disc%</th>
                <th className="text-right px-2 py-2.5">Total</th>
                <th className="px-2 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {(activeTab?.items || []).length === 0 ? (
                <tr><td colSpan={6} className="text-center text-slate-400 py-10">
                  <ShoppingCart className="mx-auto mb-2 text-slate-300" size={28} />
                  Cart is empty — scan or search a product to begin
                </td></tr>
              ) : activeTab.items.map((i) => {
                const lineBase = i.price * i.qty;
                const lineTotal = lineBase * (1 - (i.discount || 0) / 100) * (1 + (i.gst || 0) / 100);
                return (
                  <tr key={i.productId} className="border-t border-slate-100">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-700">{i.name}</div>
                      <div className="text-xs text-slate-400">MRP {inr(i.mrp)} · Batch {i.batchNo}</div>
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => updateQty(i.productId, i.qty - 1)} className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><Minus size={12} /></button>
                        <span className="w-8 text-center font-medium">{i.qty}</span>
                        <button onClick={() => updateQty(i.productId, i.qty + 1)} className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><Plus size={12} /></button>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-right text-slate-600">{inr(i.price)}</td>
                    <td className="px-2 py-2.5">
                      <input
                        type="number"
                        value={i.discount}
                        onChange={(e) => updateDiscount(i.productId, Number(e.target.value))}
                        className="w-14 mx-auto block text-center border border-slate-200 rounded px-1 py-1 text-xs"
                      />
                    </td>
                    <td className="px-2 py-2.5 text-right font-semibold text-slate-800">{inr(lineTotal)}</td>
                    <td className="px-2 py-2.5 text-center">
                      <button onClick={() => removeItem(i.productId)} className="text-slate-300 hover:text-red-500"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>

      {/* Checkout panel */}
      <Card className="p-4 h-fit sticky top-4 space-y-4">
        <Field label="Customer">
          <Select value={activeTab?.customerId} onChange={(e) => setActiveTab({ customerId: e.target.value })}>
            {db.customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.dueAmount > 0 ? ` (Due ${inr(c.dueAmount)})` : ""}</option>)}
          </Select>
        </Field>

        <div className="space-y-1.5 text-sm border-t border-b border-dashed border-slate-200 py-3">
          <div className="flex justify-between text-slate-500"><span>MRP total</span><span>{inr(totals.mrpTotal)}</span></div>
          <div className="flex justify-between text-emerald-600"><span>You save</span><span>-{inr(Math.max(savings, 0))}</span></div>
          <div className="flex justify-between text-slate-500"><span>Tax (GST)</span><span>{inr(totals.taxTotal)}</span></div>
          <div className="flex justify-between text-lg font-bold text-slate-800 pt-1"><span>Grand total</span><span>{inr(totals.grandTotal)}</span></div>
        </div>

        <Field label="Payment mode">
          <div className="grid grid-cols-4 gap-1.5">
            {PAYMENT_MODES.map((m) => (
              <button
                key={m}
                onClick={() => setActiveTab({ paymentMode: m })}
                className={`py-1.5 rounded-lg text-xs font-medium border ${activeTab?.paymentMode === m ? "bg-teal-600 text-white border-teal-600" : "bg-white border-slate-200 text-slate-600"}`}
              >
                {m}
              </button>
            ))}
          </div>
        </Field>

        {activeTab?.paymentMode === "Due" && (
          <Field label="Amount paid now (rest goes to customer due)">
            <Input type="number" value={activeTab.amountPaid} onChange={(e) => setActiveTab({ amountPaid: e.target.value })} placeholder="0" />
          </Field>
        )}

        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={holdBill}><PauseCircle size={15} /> Hold</Button>
          <Button className="flex-1" onClick={checkout}><Check size={15} /> Checkout</Button>
        </div>
        {!isOnline && (
          <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 flex items-center gap-1.5">
            <CloudOff size={13} /> Offline mode — bill will sync automatically once reconnected.
          </p>
        )}
      </Card>

      {quickAddOpen && (
        <QuickAddProductModal
          prefillBarcode={barcodeInput}
          onClose={() => setQuickAddOpen(false)}
          onCreate={(product) => {
            updateDb((d) => ({ ...d, products: [...d.products, product] }));
            addProductToCart(product);
            setBarcodeInput("");
            setQuickAddOpen(false);
            pushToast(`${product.name} created`);
          }}
        />
      )}

      {receipt && <ReceiptModal bill={receipt} db={db} onClose={() => setReceipt(null)} />}
    </div>
  );
}

function ReceiptModal({ bill, db, onClose }) {
  const customer = db.customers.find((c) => c.id === bill.customerId);
  return (
    <Modal title={`Receipt · Bill #${bill.billNo}`} onClose={onClose}>
      <div id="receipt-print" className="text-sm">
        <div className="text-center mb-3">
          <div className="font-bold text-slate-800">{db.shop.name}</div>
          <div className="text-xs text-slate-500">{db.shop.address}</div>
          <div className="text-xs text-slate-500">GSTIN: {db.shop.gstin}</div>
        </div>
        <div className="flex justify-between text-xs text-slate-500 border-t border-b border-dashed py-2 mb-2">
          <span>{new Date(bill.createdAt).toLocaleString("en-IN")}</span>
          <span>Customer: {customer?.name}</span>
        </div>
        <table className="w-full text-xs mb-2">
          <thead><tr className="text-slate-400"><th className="text-left py-1">Item</th><th>Qty</th><th className="text-right">Amt</th></tr></thead>
          <tbody>
            {bill.items.map((i) => (
              <tr key={i.productId} className="border-t border-slate-100">
                <td className="py-1">{i.name}</td>
                <td className="text-center">{i.qty}</td>
                <td className="text-right">{inr(i.price * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-dashed pt-2 space-y-1 text-xs">
          <div className="flex justify-between"><span>Tax</span><span>{inr(bill.taxTotal)}</span></div>
          <div className="flex justify-between font-bold text-sm"><span>Total</span><span>{inr(bill.grandTotal)}</span></div>
          <div className="flex justify-between"><span>Paid ({bill.paymentMode})</span><span>{inr(bill.paid)}</span></div>
          {bill.due > 0 && <div className="flex justify-between text-amber-600"><span>Due</span><span>{inr(bill.due)}</span></div>}
        </div>
        <p className="text-center text-xs text-slate-400 mt-3">Thank you — get well soon!</p>
      </div>
      <div className="flex gap-2 mt-4">
        <Button variant="secondary" className="flex-1" onClick={onClose}>Close</Button>
        <Button className="flex-1" onClick={() => window.print()}><Printer size={14} /> Print</Button>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* Products                                                               */
/* ---------------------------------------------------------------------- */

function ProductEditModal({ product, onClose, onSave }) {
  const [form, setForm] = useState({ ...product });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <Modal title="Edit product" onClose={onClose} wide>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Name"><Input value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Category">
          <Select value={form.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
        </Field>
        <Field label="MRP (₹)"><Input type="number" value={form.mrp} onChange={(e) => set("mrp", Number(e.target.value))} /></Field>
        <Field label="Selling price (₹)"><Input type="number" value={form.sellingPrice} onChange={(e) => set("sellingPrice", Number(e.target.value))} /></Field>
        <Field label="Purchase price (₹)"><Input type="number" value={form.purchasePrice} onChange={(e) => set("purchasePrice", Number(e.target.value))} /></Field>
        <Field label="GST %"><Input type="number" value={form.gst} onChange={(e) => set("gst", Number(e.target.value))} /></Field>
        <Field label="Stock"><Input type="number" value={form.stock} onChange={(e) => set("stock", Number(e.target.value))} /></Field>
        <Field label="Min stock alert"><Input type="number" value={form.minStock} onChange={(e) => set("minStock", Number(e.target.value))} /></Field>
        <Field label="Batch no."><Input value={form.batchNo} onChange={(e) => set("batchNo", e.target.value)} /></Field>
        <Field label="Expiry date"><Input type="date" value={form.expiryDate} onChange={(e) => set("expiryDate", e.target.value)} /></Field>
        <Field label="Unit"><Select value={form.unit} onChange={(e) => set("unit", e.target.value)}>{UNITS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Barcode"><Input value={form.barcode} onChange={(e) => set("barcode", e.target.value)} /></Field>
      </div>
      <Button className="w-full mt-4" onClick={() => onSave(form)}><Save size={15} /> Save changes</Button>
    </Modal>
  );
}

function ProductsView({ db, updateDb, pushToast, canManage }) {
  const [quickForm, setQuickForm] = useState({ name: "", category: "Tablet", mrp: "", sellingPrice: "", stock: "10" });
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState(null);

  const quickAdd = () => {
    if (!quickForm.name || !quickForm.mrp || !quickForm.sellingPrice) return pushToast("Fill name, MRP and selling price", "error");
    const product = {
      id: uid("prod"), name: quickForm.name, category: quickForm.category, unit: "Strip",
      mrp: Number(quickForm.mrp), sellingPrice: Number(quickForm.sellingPrice), purchasePrice: Number(quickForm.sellingPrice) * 0.8,
      stock: Number(quickForm.stock) || 0, minStock: 10, gst: 12,
      batchNo: "B" + Math.floor(1000 + Math.random() * 8999), expiryDate: addDays(730), barcode: genBarcode(), createdAt: Date.now(),
    };
    updateDb((d) => ({ ...d, products: [...d.products, product] }));
    setQuickForm({ name: "", category: "Tablet", mrp: "", sellingPrice: "", stock: "10" });
    pushToast(`${product.name} added`);
  };

  const deleteProduct = (id) => {
    updateDb((d) => ({ ...d, products: d.products.filter((p) => p.id !== id) }));
    pushToast("Product removed");
  };

  const filtered = db.products.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()) || p.barcode.includes(filter));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Products & MRP list</h2>
        <p className="text-sm text-slate-500">Manage your medicine catalogue and pricing.</p>
      </div>

      {canManage && (
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2"><PackagePlus size={16} className="text-teal-600" /> One-click product creation</h3>
          <div className="grid sm:grid-cols-5 gap-2">
            <Input placeholder="Product name" value={quickForm.name} onChange={(e) => setQuickForm((f) => ({ ...f, name: e.target.value }))} className="sm:col-span-2" />
            <Select value={quickForm.category} onChange={(e) => setQuickForm((f) => ({ ...f, category: e.target.value }))}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Select>
            <Input type="number" placeholder="MRP" value={quickForm.mrp} onChange={(e) => setQuickForm((f) => ({ ...f, mrp: e.target.value }))} />
            <Input type="number" placeholder="Selling price" value={quickForm.sellingPrice} onChange={(e) => setQuickForm((f) => ({ ...f, sellingPrice: e.target.value }))} />
          </div>
          <div className="flex gap-2 mt-2">
            <Input type="number" placeholder="Opening stock" value={quickForm.stock} onChange={(e) => setQuickForm((f) => ({ ...f, stock: e.target.value }))} className="max-w-[160px]" />
            <Button onClick={quickAdd}><Plus size={15} /> Add product</Button>
          </div>
        </Card>
      )}

      <Card>
        <div className="p-3 border-b border-slate-100">
          <Input placeholder="Search by name or barcode…" value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-sm" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-2.5">Product</th>
                <th className="text-left px-2 py-2.5">Category</th>
                <th className="text-right px-2 py-2.5">MRP</th>
                <th className="text-right px-2 py-2.5">Selling</th>
                <th className="text-center px-2 py-2.5">Stock</th>
                <th className="text-center px-2 py-2.5">Expiry</th>
                {canManage && <th className="px-2 py-2.5"></th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-700">{p.name}</div>
                    <div className="text-xs text-slate-400">{p.barcode}</div>
                  </td>
                  <td className="px-2 py-2.5 text-slate-500">{p.category}</td>
                  <td className="px-2 py-2.5 text-right text-slate-600">{inr(p.mrp)}</td>
                  <td className="px-2 py-2.5 text-right font-medium text-slate-800">{inr(p.sellingPrice)}</td>
                  <td className="px-2 py-2.5 text-center"><Badge className={stockStatus(p).color}>{p.stock}</Badge></td>
                  <td className="px-2 py-2.5 text-center"><Badge className={expiryStatus(p).color}>{expiryStatus(p).label}</Badge></td>
                  {canManage && (
                    <td className="px-2 py-2.5">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => setEditing(p)} className="text-slate-400 hover:text-teal-600"><Pencil size={14} /></button>
                        <button onClick={() => deleteProduct(p.id)} className="text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <ProductEditModal
          product={editing}
          onClose={() => setEditing(null)}
          onSave={(form) => {
            updateDb((d) => ({ ...d, products: d.products.map((p) => (p.id === form.id ? form : p)) }));
            setEditing(null);
            pushToast("Product updated");
          }}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Inventory                                                              */
/* ---------------------------------------------------------------------- */

function StockAdjustModal({ products, onClose, onSave }) {
  const [productId, setProductId] = useState(products[0]?.id || "");
  const [qty, setQty] = useState("");
  const [type, setType] = useState("add");
  const [reason, setReason] = useState("");
  return (
    <Modal title="Adjust stock" onClose={onClose}>
      <div className="space-y-3">
        <Field label="Product">
          <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name} (current: {p.stock})</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Adjustment">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="add">Add stock (+)</option>
              <option value="remove">Remove stock (-)</option>
            </Select>
          </Field>
          <Field label="Quantity"><Input type="number" value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
        </div>
        <Field label="Reason"><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Damaged, Stock count correction" /></Field>
        <Button className="w-full" onClick={() => qty && onSave(productId, type === "add" ? Number(qty) : -Number(qty), reason)}>Save adjustment</Button>
      </div>
    </Modal>
  );
}

function InventoryView({ db, updateDb, pushToast, canManage }) {
  const [adjustOpen, setAdjustOpen] = useState(false);
  const lowStock = db.products.filter((p) => p.stock <= p.minStock);
  const expiring = db.products.filter((p) => {
    const d = daysUntil(p.expiryDate);
    return d !== null && d <= 30;
  });

  const adjustStock = (productId, delta, reason) => {
    updateDb((d) => ({
      ...d,
      products: d.products.map((p) => (p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p)),
      stockLog: [...d.stockLog, { id: uid("log"), productId, type: "adjustment", qty: delta, reason, date: new Date().toISOString(), user: "Manual" }],
    }));
    setAdjustOpen(false);
    pushToast("Stock adjusted");
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Inventory management</h2>
          <p className="text-sm text-slate-500">Stock levels, batches & expiry tracking.</p>
        </div>
        {canManage && <Button onClick={() => setAdjustOpen(true)}><Boxes size={15} /> Adjust stock</Button>}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-amber-600 flex items-center gap-2 mb-2"><AlertTriangle size={15} /> Low / out of stock ({lowStock.length})</h3>
          <div className="max-h-48 overflow-y-auto space-y-1.5">
            {lowStock.length === 0 ? <p className="text-sm text-slate-400">Nothing to reorder.</p> : lowStock.map((p) => (
              <div key={p.id} className="flex justify-between text-sm"><span className="text-slate-700">{p.name}</span><Badge className={stockStatus(p).color}>{p.stock}</Badge></div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-red-600 flex items-center gap-2 mb-2"><Clock size={15} /> Expiring within 30 days ({expiring.length})</h3>
          <div className="max-h-48 overflow-y-auto space-y-1.5">
            {expiring.length === 0 ? <p className="text-sm text-slate-400">Nothing expiring soon.</p> : expiring.map((p) => (
              <div key={p.id} className="flex justify-between text-sm"><span className="text-slate-700">{p.name}</span><Badge className={expiryStatus(p).color}>{expiryStatus(p).label}</Badge></div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-4 py-2.5">Product</th>
              <th className="text-left px-2 py-2.5">Batch</th>
              <th className="text-center px-2 py-2.5">Stock</th>
              <th className="text-center px-2 py-2.5">Min level</th>
              <th className="text-center px-2 py-2.5">Status</th>
              <th className="text-center px-2 py-2.5">Expiry</th>
            </tr>
          </thead>
          <tbody>
            {db.products.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5 font-medium text-slate-700">{p.name}</td>
                <td className="px-2 py-2.5 text-slate-500">{p.batchNo}</td>
                <td className="px-2 py-2.5 text-center">{p.stock} {p.unit}</td>
                <td className="px-2 py-2.5 text-center text-slate-400">{p.minStock}</td>
                <td className="px-2 py-2.5 text-center"><Badge className={stockStatus(p).color}>{stockStatus(p).label}</Badge></td>
                <td className="px-2 py-2.5 text-center"><Badge className={expiryStatus(p).color}>{expiryStatus(p).label}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {adjustOpen && <StockAdjustModal products={db.products} onClose={() => setAdjustOpen(false)} onSave={adjustStock} />}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Purchases                                                              */
/* ---------------------------------------------------------------------- */

function NewPurchaseModal({ db, onClose, onSave }) {
  const [supplierId, setSupplierId] = useState(db.suppliers[0]?.id || "");
  const [lines, setLines] = useState([{ productId: db.products[0]?.id || "", qty: "1", cost: "" }]);

  const setLine = (idx, patch) => setLines((ls) => ls.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  const addLine = () => setLines((ls) => [...ls, { productId: db.products[0]?.id || "", qty: "1", cost: "" }]);
  const removeLine = (idx) => setLines((ls) => ls.filter((_, i) => i !== idx));

  const total = lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.cost) || 0), 0);

  return (
    <Modal title="New purchase order" onClose={onClose} wide>
      <Field label="Supplier">
        <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
          {db.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </Field>
      <div className="mt-4 space-y-2">
        {lines.map((l, idx) => (
          <div key={idx} className="grid grid-cols-[1fr_80px_100px_28px] gap-2 items-end">
            <Field label={idx === 0 ? "Product" : ""}>
              <Select value={l.productId} onChange={(e) => setLine(idx, { productId: e.target.value })}>
                {db.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label={idx === 0 ? "Qty" : ""}><Input type="number" value={l.qty} onChange={(e) => setLine(idx, { qty: e.target.value })} /></Field>
            <Field label={idx === 0 ? "Cost/unit" : ""}><Input type="number" value={l.cost} onChange={(e) => setLine(idx, { cost: e.target.value })} /></Field>
            <button onClick={() => removeLine(idx)} className="text-slate-300 hover:text-red-500 mb-2"><Trash2 size={15} /></button>
          </div>
        ))}
        <button onClick={addLine} className="text-xs text-teal-600 font-medium hover:underline flex items-center gap-1"><Plus size={13} /> Add another item</button>
      </div>
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-dashed border-slate-200">
        <span className="text-sm text-slate-500">Order total</span>
        <span className="text-lg font-bold text-slate-800">{inr(total)}</span>
      </div>
      <Button className="w-full mt-3" onClick={() => onSave(supplierId, lines.filter((l) => l.productId && Number(l.qty) > 0), total)}>
        <Truck size={15} /> Receive purchase & update stock
      </Button>
    </Modal>
  );
}

function PurchasesView({ db, updateDb, pushToast, canManage }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [supForm, setSupForm] = useState({ name: "", phone: "", address: "" });

  const savePurchase = (supplierId, lines, total) => {
    updateDb((d) => {
      const products = d.products.map((p) => {
        const line = lines.find((l) => l.productId === p.id);
        return line ? { ...p, stock: p.stock + Number(line.qty), purchasePrice: Number(line.cost) || p.purchasePrice } : p;
      });
      const purchase = { id: uid("pur"), supplierId, items: lines, total, date: new Date().toISOString() };
      const stockLog = [...d.stockLog, ...lines.map((l) => ({ id: uid("log"), productId: l.productId, type: "purchase", qty: Number(l.qty), reason: `PO from supplier`, date: new Date().toISOString(), user: "Purchase" }))];
      return { ...d, products, purchases: [...d.purchases, purchase], stockLog };
    });
    setModalOpen(false);
    pushToast("Purchase received, stock updated");
  };

  const addSupplier = () => {
    if (!supForm.name) return;
    updateDb((d) => ({ ...d, suppliers: [...d.suppliers, { id: uid("sup"), ...supForm }] }));
    setSupForm({ name: "", phone: "", address: "" });
    pushToast("Supplier added");
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Purchase management</h2>
          <p className="text-sm text-slate-500">Suppliers & stock replenishment.</p>
        </div>
        {canManage && <Button onClick={() => setModalOpen(true)}><Truck size={15} /> New purchase</Button>}
      </div>

      {canManage && (
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2"><Building2 size={16} className="text-teal-600" /> Suppliers</h3>
          <div className="flex flex-wrap gap-2 mb-3">
            {db.suppliers.map((s) => (
              <div key={s.id} className="px-3 py-2 rounded-lg border border-slate-200 text-sm">
                <div className="font-medium text-slate-700">{s.name}</div>
                <div className="text-xs text-slate-400">{s.phone}</div>
              </div>
            ))}
          </div>
          <div className="grid sm:grid-cols-4 gap-2">
            <Input placeholder="Supplier name" value={supForm.name} onChange={(e) => setSupForm((f) => ({ ...f, name: e.target.value }))} />
            <Input placeholder="Phone" value={supForm.phone} onChange={(e) => setSupForm((f) => ({ ...f, phone: e.target.value }))} />
            <Input placeholder="Address" value={supForm.address} onChange={(e) => setSupForm((f) => ({ ...f, address: e.target.value }))} />
            <Button variant="secondary" onClick={addSupplier}><UserPlus size={14} /> Add supplier</Button>
          </div>
        </Card>
      )}

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-4 py-2.5">Date</th>
              <th className="text-left px-2 py-2.5">Supplier</th>
              <th className="text-center px-2 py-2.5">Items</th>
              <th className="text-right px-2 py-2.5">Total</th>
            </tr>
          </thead>
          <tbody>
            {db.purchases.length === 0 && <tr><td colSpan={4} className="text-center text-slate-400 py-8">No purchases recorded yet</td></tr>}
            {[...db.purchases].reverse().map((pu) => (
              <tr key={pu.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5 text-slate-600">{new Date(pu.date).toLocaleDateString("en-IN")}</td>
                <td className="px-2 py-2.5 text-slate-700">{db.suppliers.find((s) => s.id === pu.supplierId)?.name || "—"}</td>
                <td className="px-2 py-2.5 text-center">{pu.items.length}</td>
                <td className="px-2 py-2.5 text-right font-medium">{inr(pu.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {modalOpen && <NewPurchaseModal db={db} onClose={() => setModalOpen(false)} onSave={savePurchase} />}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Customers                                                              */
/* ---------------------------------------------------------------------- */

function CustomerLedgerModal({ customer, bills, onClose, onCollect }) {
  const [amount, setAmount] = useState("");
  const custBills = bills.filter((b) => b.customerId === customer.id && b.status === "completed");
  return (
    <Modal title={`${customer.name} — ledger`} onClose={onClose} wide>
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-sm text-slate-500">Total purchases</div>
          <div className="text-lg font-bold text-slate-800">{inr(customer.totalPurchases)}</div>
        </div>
        <div>
          <div className="text-sm text-slate-500">Outstanding due</div>
          <div className="text-lg font-bold text-amber-600">{inr(customer.dueAmount)}</div>
        </div>
      </div>
      {customer.dueAmount > 0 && (
        <div className="flex gap-2 mb-4">
          <Input type="number" placeholder="Amount to collect" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Button onClick={() => amount && onCollect(customer.id, Number(amount))}>Collect payment</Button>
        </div>
      )}
      <div className="max-h-72 overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="text-slate-400 text-xs uppercase"><tr><th className="text-left py-1.5">Bill</th><th className="text-left py-1.5">Date</th><th className="text-right py-1.5">Total</th><th className="text-right py-1.5">Due</th></tr></thead>
          <tbody>
            {custBills.length === 0 && <tr><td colSpan={4} className="text-center text-slate-400 py-6">No purchase history</td></tr>}
            {[...custBills].reverse().map((b) => (
              <tr key={b.id} className="border-t border-slate-100">
                <td className="py-1.5">#{b.billNo}</td>
                <td className="py-1.5 text-slate-500">{new Date(b.createdAt).toLocaleDateString("en-IN")}</td>
                <td className="py-1.5 text-right">{inr(b.grandTotal)}</td>
                <td className="py-1.5 text-right text-amber-600">{b.due > 0 ? inr(b.due) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

function CustomersView({ db, updateDb, pushToast }) {
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("");

  const addCustomer = () => {
    if (!form.name) return;
    updateDb((d) => ({ ...d, customers: [...d.customers, { id: uid("cust"), ...form, dueAmount: 0, totalPurchases: 0, payments: [], createdAt: Date.now() }] }));
    setForm({ name: "", phone: "", address: "" });
    pushToast("Customer added");
  };

  const collectPayment = (customerId, amount) => {
    updateDb((d) => ({
      ...d,
      customers: d.customers.map((c) => (c.id === customerId ? { ...c, dueAmount: Math.max(0, c.dueAmount - amount), payments: [...(c.payments || []), { amount, date: new Date().toISOString() }] } : c)),
    }));
    setSelected((s) => (s ? { ...s, dueAmount: Math.max(0, s.dueAmount - amount) } : s));
    pushToast("Payment collected");
  };

  const filtered = db.customers.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()) || (c.phone || "").includes(filter));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Customer management</h2>
        <p className="text-sm text-slate-500">Track purchases, dues and contact details.</p>
      </div>

      <Card className="p-4">
        <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2"><UserPlus size={16} className="text-teal-600" /> Add new customer</h3>
        <div className="grid sm:grid-cols-4 gap-2">
          <Input placeholder="Full name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <Input placeholder="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
          <Input placeholder="Address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
          <Button variant="secondary" onClick={addCustomer}><Plus size={14} /> Add customer</Button>
        </div>
      </Card>

      <Card>
        <div className="p-3 border-b border-slate-100"><Input placeholder="Search customers…" value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-sm" /></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr><th className="text-left px-4 py-2.5">Name</th><th className="text-left px-2 py-2.5">Phone</th><th className="text-right px-2 py-2.5">Total purchases</th><th className="text-right px-2 py-2.5">Due</th><th className="px-2 py-2.5"></th></tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="px-4 py-2.5 font-medium text-slate-700">{c.name}</td>
                  <td className="px-2 py-2.5 text-slate-500">{c.phone}</td>
                  <td className="px-2 py-2.5 text-right">{inr(c.totalPurchases)}</td>
                  <td className="px-2 py-2.5 text-right">{c.dueAmount > 0 ? <Badge className="text-amber-600 bg-amber-50 border-amber-200">{inr(c.dueAmount)}</Badge> : "—"}</td>
                  <td className="px-2 py-2.5 text-center"><button onClick={() => setSelected(c)} className="text-xs text-teal-600 font-medium hover:underline">View ledger</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && <CustomerLedgerModal customer={selected} bills={db.bills} onClose={() => setSelected(null)} onCollect={collectPayment} />}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Reports                                                                */
/* ---------------------------------------------------------------------- */

const PIE_COLORS = ["#0d9488", "#f59e0b", "#6366f1", "#ef4444", "#0ea5e9", "#84cc16", "#ec4899", "#a855f7"];

function ReportsView({ db }) {
  const completed = db.bills.filter((b) => b.status === "completed");

  const last14 = useMemo(() => {
    const days = [...Array(14)].map((_, i) => addDays(-13 + i));
    return days.map((day) => {
      const dayBills = completed.filter((b) => b.createdAt.slice(0, 10) === day);
      return { date: day.slice(5), sales: dayBills.reduce((s, b) => s + b.grandTotal, 0) };
    });
  }, [completed]);

  const topProducts = useMemo(() => {
    const map = {};
    completed.forEach((b) => b.items.forEach((i) => { map[i.name] = (map[i.name] || 0) + i.qty; }));
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, qty]) => ({ name, qty }));
  }, [completed]);

  const categorySales = useMemo(() => {
    const map = {};
    completed.forEach((b) => b.items.forEach((i) => {
      const prod = db.products.find((p) => p.id === i.productId);
      const cat = prod?.category || "Other";
      map[cat] = (map[cat] || 0) + i.price * i.qty;
    }));
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [completed, db.products]);

  const profit = useMemo(() => {
    let rev = 0, cost = 0;
    completed.forEach((b) => b.items.forEach((i) => {
      const prod = db.products.find((p) => p.id === i.productId);
      rev += i.price * i.qty;
      cost += (prod?.purchasePrice || 0) * i.qty;
    }));
    return { rev, cost, profit: rev - cost };
  }, [completed, db.products]);

  const totalDue = db.customers.reduce((s, c) => s + (c.dueAmount || 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Business reports</h2>
        <p className="text-sm text-slate-500">Sales performance, profit and inventory insight.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4"><div className="text-xs text-slate-500">Total revenue</div><div className="text-lg font-bold text-slate-800">{inr(profit.rev)}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Gross profit</div><div className="text-lg font-bold text-emerald-600">{inr(profit.profit)}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Bills completed</div><div className="text-lg font-bold text-slate-800">{completed.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Outstanding dues</div><div className="text-lg font-bold text-amber-600">{inr(totalDue)}</div></Card>
      </div>

      <Card className="p-4">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Sales trend — last 14 days</h3>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={last14}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v) => inr(v)} />
            <Line type="monotone" dataKey="sales" stroke="#0d9488" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Top selling products</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={topProducts} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={110} />
              <Tooltip />
              <Bar dataKey="qty" fill="#0d9488" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Category-wise sales</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={categorySales} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={(e) => e.name}>
                {categorySales.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => inr(v)} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Users (admin)                                                          */
/* ---------------------------------------------------------------------- */

function UsersView({ db, updateDb, pushToast, currentUser }) {
  const [form, setForm] = useState({ name: "", username: "", role: "cashier" });

  const addUser = () => {
    if (!form.name || !form.username) return;
    updateDb((d) => ({ ...d, users: [...d.users, { id: uid("user"), ...form }] }));
    setForm({ name: "", username: "", role: "cashier" });
    pushToast("Staff account created");
  };

  const removeUser = (id) => {
    if (id === currentUser.id) return pushToast("You can't remove your own account", "error");
    updateDb((d) => ({ ...d, users: d.users.filter((u) => u.id !== id) }));
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Staff & roles</h2>
        <p className="text-sm text-slate-500">Role-based access control for your team.</p>
      </div>
      <Card className="p-4">
        <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2"><ShieldCheck size={16} className="text-teal-600" /> Add staff account</h3>
        <div className="grid sm:grid-cols-4 gap-2">
          <Input placeholder="Full name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <Input placeholder="Username" value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} />
          <Select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
            <option value="admin">Admin</option>
            <option value="pharmacist">Pharmacist</option>
            <option value="cashier">Cashier</option>
          </Select>
          <Button onClick={addUser}><UserPlus size={14} /> Create account</Button>
        </div>
      </Card>
      <Card>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
            <tr><th className="text-left px-4 py-2.5">Name</th><th className="text-left px-2 py-2.5">Username</th><th className="text-left px-2 py-2.5">Role</th><th className="px-2 py-2.5"></th></tr>
          </thead>
          <tbody>
            {db.users.map((u) => (
              <tr key={u.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5 font-medium text-slate-700">{u.name}</td>
                <td className="px-2 py-2.5 text-slate-500">@{u.username}</td>
                <td className="px-2 py-2.5"><Badge className={ROLE_COLOR[u.role]}>{ROLE_LABEL[u.role]}</Badge></td>
                <td className="px-2 py-2.5 text-center"><button onClick={() => removeUser(u.id)} className="text-slate-300 hover:text-red-500"><Trash2 size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Shell: Sidebar + Topbar                                                */
/* ---------------------------------------------------------------------- */

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "pos", label: "Billing (POS)", icon: ShoppingCart },
  { id: "products", label: "Products", icon: Package },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "purchases", label: "Purchases", icon: Truck },
  { id: "customers", label: "Customers", icon: UsersIcon },
  { id: "reports", label: "Reports", icon: TrendingUp },
  { id: "users", label: "Staff & roles", icon: ShieldCheck },
];

function Sidebar({ view, setView, allowedTabs, shopName }) {
  return (
    <aside className="hidden lg:flex flex-col w-56 border-r border-slate-200 bg-white shrink-0">
      <div className="px-5 py-5 flex items-center gap-2 border-b border-slate-100">
        <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center"><Stethoscope size={16} className="text-white" /></div>
        <span className="font-bold text-slate-800 text-sm leading-tight">{shopName}</span>
      </div>
      <nav className="flex-1 py-3 px-2 space-y-0.5">
        {NAV_ITEMS.filter((n) => allowedTabs.includes(n.id)).map((n) => (
          <button
            key={n.id}
            onClick={() => setView(n.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              view === n.id ? "bg-teal-50 text-teal-700" : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <n.icon size={16} /> {n.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}

function TopBar({ currentUser, onLogout, isOnline, unsyncedCount, view, setView, allowedTabs }) {
  return (
    <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-200 bg-white">
      <div className="lg:hidden">
        <select value={view} onChange={(e) => setView(e.target.value)} className="text-sm font-medium border border-slate-200 rounded-lg px-2 py-1.5">
          {NAV_ITEMS.filter((n) => allowedTabs.includes(n.id)).map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
        </select>
      </div>
      <div className="hidden lg:block text-sm text-slate-400">
        {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
      </div>
      <div className="flex items-center gap-3">
        <Badge className={isOnline ? "text-emerald-600 bg-emerald-50 border-emerald-200" : "text-red-600 bg-red-50 border-red-200"}>
          {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />} {isOnline ? "Online" : "Offline"}
        </Badge>
        {unsyncedCount > 0 && (
          <Badge className="text-amber-600 bg-amber-50 border-amber-200"><RefreshCw size={12} /> {unsyncedCount} to sync</Badge>
        )}
        <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-semibold">
            {currentUser.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
          </div>
          <div className="hidden sm:block">
            <div className="text-xs font-semibold text-slate-700 leading-tight">{currentUser.name}</div>
            <div className="text-[10px] text-slate-400">{ROLE_LABEL[currentUser.role]}</div>
          </div>
          <button onClick={onLogout} className="text-slate-300 hover:text-red-500 ml-1"><LogOut size={16} /></button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Root App                                                                */
/* ---------------------------------------------------------------------- */

export default function App() {
  const [db, setDb] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [view, setView] = useState("dashboard");
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [toasts, setToasts] = useState([]);
  const saveTimer = useRef(null);
  const lastWrittenJson = useRef(null);

  const pushToast = useCallback((msg, type = "info") => {
    const id = uid("toast");
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  // load
  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY, false);
        const initial = res ? JSON.parse(res.value) : seedDb();
        lastWrittenJson.current = JSON.stringify(initial);
        setDb(initial);
      } catch {
        setDb(seedDb());
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // save (debounced)
  useEffect(() => {
    if (!db) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const json = JSON.stringify(db);
        if (json === lastWrittenJson.current) return; // nothing changed since last write
        lastWrittenJson.current = json;
        await window.storage.set(STORAGE_KEY, json, false);
      } catch {
        /* silent */
      }
    }, 400);
    return () => clearTimeout(saveTimer.current);
  }, [db]);

  // live sync across other devices/terminals — only active when the storage
  // adapter supports it (e.g. the Firebase adapter). The localStorage
  // fallback used for single-device installs has no subscribe(), so this
  // effect simply does nothing in that case.
  useEffect(() => {
    if (typeof window.storage.subscribe !== "function") return;
    const unsubscribe = window.storage.subscribe(STORAGE_KEY, (res) => {
      if (!res || res.value === lastWrittenJson.current) return; // this is our own echoed write
      try {
        const incoming = JSON.parse(res.value);
        lastWrittenJson.current = res.value;
        setDb(incoming);
        pushToast("Synced latest data from another terminal", "info");
      } catch {
        /* ignore malformed remote payloads */
      }
    }, false);
    return () => unsubscribe && unsubscribe();
  }, [pushToast]);

  // online/offline
  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      setDb((d) => {
        if (!d) return d;
        const unsynced = d.bills.filter((b) => !b.synced).length;
        if (unsynced > 0) pushToast(`Reconnected — syncing ${unsynced} bill(s)`, "info");
        return { ...d, bills: d.bills.map((b) => ({ ...b, synced: true })) };
      });
    };
    const goOffline = () => { setIsOnline(false); pushToast("Connection lost — switching to offline mode", "warn"); };
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => { window.removeEventListener("online", goOnline); window.removeEventListener("offline", goOffline); };
  }, [pushToast]);

  const updateDb = useCallback((fn) => setDb((d) => fn(d)), []);

  if (loading || !db) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-400 text-sm flex items-center gap-2"><RefreshCw className="animate-spin" size={16} /> Loading pharmacy system…</div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen users={db.users} onLogin={setCurrentUser} shopName={db.shop.name} />;
  }

  const allowedTabs = ROLE_TABS[currentUser.role] || [];
  const canManage = currentUser.role === "admin" || currentUser.role === "pharmacist";
  const activeView = allowedTabs.includes(view) ? view : allowedTabs[0];
  const unsyncedCount = db.bills.filter((b) => !b.synced).length;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-800" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <Sidebar view={activeView} setView={setView} allowedTabs={allowedTabs} shopName={db.shop.name} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar currentUser={currentUser} onLogout={() => setCurrentUser(null)} isOnline={isOnline} unsyncedCount={unsyncedCount} view={activeView} setView={setView} allowedTabs={allowedTabs} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeView === "dashboard" && <Dashboard db={db} currentUser={currentUser} goTo={setView} />}
          {activeView === "pos" && <POSView db={db} updateDb={updateDb} currentUser={currentUser} isOnline={isOnline} pushToast={pushToast} canManage={canManage} />}
          {activeView === "products" && <ProductsView db={db} updateDb={updateDb} pushToast={pushToast} canManage={canManage} />}
          {activeView === "inventory" && <InventoryView db={db} updateDb={updateDb} pushToast={pushToast} canManage={canManage} />}
          {activeView === "purchases" && <PurchasesView db={db} updateDb={updateDb} pushToast={pushToast} canManage={canManage} />}
          {activeView === "customers" && <CustomersView db={db} updateDb={updateDb} pushToast={pushToast} />}
          {activeView === "reports" && <ReportsView db={db} />}
          {activeView === "users" && currentUser.role === "admin" && <UsersView db={db} updateDb={updateDb} pushToast={pushToast} currentUser={currentUser} />}
        </main>
      </div>
      <Toast toasts={toasts} />
    </div>
  );
}
