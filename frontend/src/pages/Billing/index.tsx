import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CircleAlert,
  CreditCard,
  Download,
  Loader2,
  Search,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";
import { Badge, Card, Eyebrow } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import {
  billingService,
  type BillingBalance,
  type Plan,
  type Transaction,
} from "@/services/billing";
import { ApiError } from "@/services/api";

type TransactionFilter = "all" | "added" | "used";

interface RazorpayCheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string };
  theme: { color: string };
  config: {
    display: {
      blocks: {
        upi: {
          name: string;
          instruments: { method: "upi" }[];
        };
      };
      sequence: string[];
      preferences: { show_default_blocks: boolean };
    };
  };
  handler: (response: RazorpayCheckoutResponse) => void;
  modal: { ondismiss: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Could not load secure payment checkout.")),
        { once: true },
      );
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Could not load secure payment checkout."));
    document.body.appendChild(script);
  });
}

export default function Billing() {
  const { user, refreshUser } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState<BillingBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [changingPlan, setChangingPlan] = useState<string | null>(null);
  const [confirmPlan, setConfirmPlan] = useState<Plan | null>(null);
  const [filter, setFilter] = useState<TransactionFilter>("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

  const loadBilling = async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      billingService.getPlans(),
      billingService.getTransactions(),
      billingService.getBalance(),
    ]);
    if (results[0].status === "fulfilled") setPlans(results[0].value);
    if (results[1].status === "fulfilled") setTransactions(results[1].value);
    if (results[2].status === "fulfilled") setBalance(results[2].value);
    if (results.every((result) => result.status === "rejected"))
      setError("Could not load your billing data.");
    setLoading(false);
  };

  useEffect(() => {
    void loadBilling();
  }, []);

  const handleChangePlan = async () => {
    if (!confirmPlan || !user) return;
    const selectedPlan = confirmPlan;
    setError(null);
    setPaymentMessage("Opening secure payment...");
    setChangingPlan(selectedPlan.id);

    try {
      const order = await billingService.createOrder(selectedPlan.id);
      await loadRazorpayScript();
      if (!window.Razorpay)
        throw new Error("Secure payment checkout is unavailable.");
      setConfirmPlan(null);

      const checkout = new window.Razorpay({
        key: order.razorpay_key_id,
        amount: order.amount,
        currency: order.currency,
        name: "Nexora AI",
        description: `${selectedPlan.name} plan`,
        order_id: order.order_id,
        prefill: { name: user.name, email: user.email },
        theme: { color: "#7c5cfc" },
        config: {
          display: {
            blocks: {
              upi: {
                name: "UPI / QR",
                instruments: [{ method: "upi" }],
              },
            },
            sequence: ["block.upi"],
            preferences: { show_default_blocks: true },
          },
        },
        handler: (payment) => {
          void (async () => {
            try {
              setPaymentMessage("Verifying payment...");
              await billingService.verifyPayment({
                ...payment,
                plan_id: selectedPlan.id,
              });
              await refreshUser();
              await loadBilling();
              setPaymentMessage("Payment successful.");
            } catch (err) {
              setError(
                err instanceof ApiError
                  ? err.message
                  : "Payment verification failed. No credits were granted.",
              );
              setPaymentMessage(null);
            } finally {
              setChangingPlan(null);
            }
          })();
        },
        modal: {
          ondismiss: () => {
            setChangingPlan(null);
            setPaymentMessage(
              "Payment was not completed. No credits were deducted.",
            );
          },
        },
      });
      checkout.open();
    } catch (err) {
      const apiError = err instanceof ApiError ? err : null;
      setError(apiError?.message || "Could not start plan change.");
      setPaymentMessage(null);
      setChangingPlan(null);
    }
  };

  const exportCsv = () => {
    if (!transactions.length) return;
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const rows = [
      ["Date", "Description", "Credits"],
      ...transactions.map((transaction) => [
        transaction.date,
        transaction.description,
        String(transaction.credits),
      ]),
    ];
    const blob = new Blob(
      [rows.map((row) => row.map(escape).join(",")).join("\n")],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nexora-credit-activity-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const unlimited = balance?.unlimited === true;
  const limit = unlimited
    ? null
    : Math.max(0, balance?.limit ?? user?.creditLimit ?? 0);
  const credits = unlimited
    ? null
    : Math.max(0, balance?.credits ?? user?.credits ?? 0);
  const consumed = unlimited ? null : Math.max(0, balance?.credits_used ?? 0);
  const billingCycle = unlimited
    ? "unlimited"
    : balance?.billing_cycle || "monthly";
  const remainingPercent =
    limit && credits !== null ? Math.round((credits / limit) * 100) : 0;
  const warning = unlimited
    ? "healthy"
    : limit === 0 || credits === 0
      ? "exhausted"
      : remainingPercent <= 10
        ? "critical"
        : remainingPercent <= 25
          ? "low"
          : "healthy";
  const filteredTransactions = useMemo(
    () =>
      transactions
        .filter(
          (transaction) =>
            (filter === "all" ||
              (filter === "added"
                ? transaction.credits > 0
                : transaction.credits < 0)) &&
            transaction.description
              .toLowerCase()
              .includes(search.toLowerCase()),
        )
        .sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        ),
    [transactions, filter, search],
  );
  const activityMax = Math.max(
    1,
    ...transactions.map((transaction) => Math.abs(transaction.credits)),
  );
  const activityBars = transactions.slice(0, 10).reverse();

  if (!user) return null;

  return (
    <div className="min-h-full bg-[radial-gradient(circle_at_15%_0%,#263d55_0%,transparent_28%),radial-gradient(circle_at_90%_12%,#30204d_0%,transparent_25%),linear-gradient(135deg,#090d15_0%,#111722_55%,#0b1719_100%)] px-4 py-5 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1400px]">
        <header className="mb-7 flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Eyebrow>Your AI usage</Eyebrow>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white md:text-5xl">
              AI Credits
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">
              Keep track of your plan, remaining credits, and recent activity in
              one simple place.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-signal/20 bg-signal/5 px-3 py-2 text-xs text-signal">
            <span className="h-1.5 w-1.5 rounded-full bg-signal" /> Billing
            overview
          </div>
        </header>
        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember">
            <CircleAlert size={16} />
            {error}
            <button
              type="button"
              onClick={() => setError(null)}
              className="ml-auto"
            >
              <X size={15} />
            </button>
          </div>
        )}
        {paymentMessage && (
          <div className="mb-5 rounded-xl border border-signal/25 bg-signal/5 px-4 py-3 text-sm text-signal">
            {paymentMessage}
          </div>
        )}
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Summary
            label="Current plan"
            value={unlimited ? "Admin Account" : user.plan}
            icon={<CreditCard size={15} />}
          />
          <Summary
            label="Credits remaining"
            value={
              unlimited
                ? "Unlimited AI Credits"
                : credits!.toLocaleString("en-IN")
            }
            icon={<Zap size={15} />}
          />
          <Summary
            label="Credits used"
            value={unlimited ? "Unlimited" : consumed!.toLocaleString("en-IN")}
            icon={<TrendingUp size={15} />}
          />
          <Summary
            label="Billing cycle"
            value={billingCycle}
            icon={<Sparkles size={15} />}
          />
        </div>

        <section
          className={`relative mb-7 overflow-hidden rounded-2xl border p-5 shadow-2xl md:p-7 ${warning === "healthy" ? "border-signal/25 bg-[#121d20]" : "border-ember/30 bg-[#20191a]"}`}
        >
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-signal/10 blur-3xl" />
          <div className="relative grid gap-7 lg:grid-cols-[1fr_280px] lg:items-center">
            <div>
              <div className="flex items-center gap-2">
                <Zap
                  size={18}
                  className={
                    warning === "healthy" ? "text-signal" : "text-ember"
                  }
                />
                <p className="text-xs font-mono uppercase tracking-[0.18em] text-text-faint">
                  Credit overview
                </p>
              </div>
              {unlimited ? (
                <>
                  <div className="mt-4 font-display text-4xl font-semibold text-white">
                    Unlimited AI Credits
                  </div>
                  <p className="mt-3 text-sm text-text-faint">
                    No payment required
                  </p>
                </>
              ) : (
                <>
                  <div className="mt-4 flex items-end gap-3">
                    <span className="font-display text-5xl font-semibold text-white">
                      {credits!.toLocaleString("en-IN")}
                    </span>
                    <span className="pb-2 text-sm text-text-faint">
                      credits remaining
                    </span>
                  </div>
                  <div className="mt-5 flex items-center justify-between text-xs text-text-faint">
                    <span>Monthly capacity</span>
                    <span>{remainingPercent}% remaining</span>
                  </div>
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-signal to-nova transition-all"
                      style={{ width: `${remainingPercent}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs text-text-faint">
                    {limit!.toLocaleString("en-IN")} monthly credits · resets on
                    the 1st of each month
                  </p>
                </>
              )}
              {!unlimited && warning !== "healthy" && (
                <p className="mt-4 flex items-center gap-2 text-sm text-ember">
                  <CircleAlert size={15} />
                  {warning === "exhausted"
                    ? "Your AI capacity is exhausted."
                    : "You are running low on AI credits."}
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <p className="text-xs text-text-faint">Credit activity</p>
              {activityBars.length ? (
                <div className="mt-5 flex h-24 items-end gap-1">
                  {activityBars.map((transaction) => (
                    <div
                      key={transaction.id}
                      title={`${transaction.description}: ${transaction.credits}`}
                      className={`flex-1 rounded-t ${transaction.credits > 0 ? "bg-signal/70" : "bg-nova/70"}`}
                      style={{
                        height: `${Math.max(8, (Math.abs(transaction.credits) / activityMax) * 100)}%`,
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex h-24 items-center justify-center text-center text-xs text-text-faint">
                  No credit activity yet.
                </div>
              )}
              <div className="mt-3 flex justify-between text-[0.65rem] text-text-faint">
                <span>Recent activity</span>
                <span>{transactions.length} records</span>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card className="p-5 md:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-text-faint">
                  Your Nexora Plan
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-white">
                  {unlimited ? "Admin Account" : user.plan}
                </h2>
                <p className="mt-2 text-sm text-text-muted">
                  {unlimited
                    ? "Unlimited access to Nexora AI."
                    : plans.find((plan) => plan.name === user.plan)?.description ||
                      "Your current AI capacity plan."}
                </p>
              </div>
              <Badge tone="signal">
                <Check size={12} /> Active
              </Badge>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
                {!unlimited && plans
                .find((plan) => plan.name === user.plan)
                ?.features.slice(0, 4)
                .map((feature) => (
                  <span
                    key={feature}
                    className="rounded-lg border border-white/10 bg-white/[.03] px-2.5 py-1.5 text-xs text-text-muted"
                  >
                    {feature}
                  </span>
                ))}
            </div>
          </Card>
          <Card className="flex flex-col justify-between p-5 md:p-6">
            <div>
              <p className="text-xs text-text-faint">Plan capacity</p>
              <p className="mt-2 font-display text-xl text-white">
                {unlimited ? "Unlimited AI Credits" : `${limit!.toLocaleString("en-IN")} credits`}
              </p>
              <p className="mt-1 text-xs text-text-faint">
                {unlimited
                  ? "No payment required"
                  : `${plans.find((plan) => plan.name === user.plan)?.price || "Price unavailable"} ${plans.find((plan) => plan.name === user.plan)?.cadence || ""}`}
              </p>
            </div>
            <Button
              variant="secondary"
              className="mt-5 w-full"
              onClick={() =>
                document
                  .getElementById("capacity-plans")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Manage plan
            </Button>
          </Card>
        </section>

        <section id="capacity-plans" className="mb-7">
          <div className="mb-4">
            <p className="text-xs font-mono uppercase tracking-wider text-text-faint">
              Capacity options
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-white">
              Choose Your Capacity
            </h2>
          </div>
          {loading ? (
            <div className="grid gap-4 md:grid-cols-3">
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {plans.map((plan) => {
                const current = !unlimited && plan.name === user.plan;
                return (
                  <Card
                    key={plan.id}
                    className={`flex flex-col p-5 transition-all hover:-translate-y-0.5 ${current ? "border-nova/60 bg-nova/5 shadow-[0_18px_50px_-30px_#7c5cfc]" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-semibold text-white">
                        {plan.name}
                      </h3>
                      {current && <Badge tone="nova">Current</Badge>}
                    </div>
                    <p className="mt-3 flex items-baseline gap-1 font-display text-2xl text-white">
                      <span>{plan.price}</span>
                      <span className="text-xs font-body text-text-faint">
                        {plan.cadence}
                      </span>
                    </p>
                    <p className="mt-2 text-sm font-medium text-signal">
                      {plan.creditAllowance.toLocaleString("en-IN")} credits /
                      month
                    </p>
                    <p className="mt-2 text-xs leading-5 text-text-faint">
                      {plan.description}
                    </p>
                    <ul className="mt-4 flex-1 space-y-2">
                      {plan.features?.map((feature) => (
                        <li key={feature} className="text-xs text-text-muted">
                          <Check
                            size={12}
                            className="mr-2 inline text-signal"
                          />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    {!current && !unlimited && (
                      <Button
                        variant={plan.highlighted ? "primary" : "secondary"}
                        className="mt-5 w-full"
                        onClick={() => setConfirmPlan(plan)}
                        disabled={changingPlan !== null}
                      >
                        {changingPlan === plan.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : plan.id === "free" ? (
                          "Switch to Free"
                        ) : (
                          `Upgrade to ${plan.name}`
                        )}
                      </Button>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-5 md:p-6">
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-text-faint">
                Ledger / personal account
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-white">
                Credit Activity
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 py-2">
                <Search size={14} className="text-text-faint" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search activity"
                  className="w-32 bg-transparent text-xs text-white outline-none placeholder:text-text-faint"
                />
              </div>
              <select
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as TransactionFilter)
                }
                className="rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 text-xs text-text-muted outline-none"
              >
                <option value="all">All activity</option>
                <option value="added">Credits added</option>
                <option value="used">Credits used</option>
              </select>
              <Button
                variant="ghost"
                size="sm"
                icon={<Download size={14} />}
                onClick={exportCsv}
                disabled={!transactions.length}
              >
                Export CSV
              </Button>
            </div>
          </div>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : filteredTransactions.length ? (
            <div className="space-y-1">
              {filteredTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center gap-3 border-b border-white/8 px-1 py-3 last:border-0"
                >
                  <div
                    className={`rounded-lg p-2 ${transaction.credits > 0 ? "bg-signal/10 text-signal" : "bg-nova/10 text-nova"}`}
                  >
                    {transaction.credits > 0 ? (
                      <ArrowDown size={15} />
                    ) : (
                      <ArrowUp size={15} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white">
                      {transaction.description}
                    </p>
                    <p className="mt-1 text-xs text-text-faint">
                      {new Date(transaction.date).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-sm ${transaction.credits > 0 ? "text-signal" : "text-text-muted"}`}
                  >
                    {transaction.credits > 0 ? "+" : ""}
                    {transaction.credits}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-text-faint">
              {transactions.length
                ? "No activity matches your filters."
                : "No credit activity yet."}
            </div>
          )}
        </section>

        {confirmPlan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111722] p-5 shadow-2xl">
              <div className="flex items-start justify-between">
                <div>
                  <Eyebrow>Plan change</Eyebrow>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-white">
                    {confirmPlan.id === "free"
                      ? "Switch to Free?"
                      : `Upgrade to ${confirmPlan.name}?`}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmPlan(null)}
                  className="rounded-lg p-2 text-text-faint hover:bg-white/10 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="mt-4 text-sm leading-6 text-text-muted">
                You&apos;re currently on{" "}
                <strong className="text-white">{user.plan}</strong>.{" "}
                {confirmPlan.id === "free"
                  ? "This will switch you back to the free plan."
                  : "This starts the upgrade flow and requires a verified payment before the plan is activated."}
              </p>
              <div className="mt-4 rounded-xl border border-white/10 bg-white/[.03] p-3">
                <p className="text-sm text-white">
                  {confirmPlan.price} {confirmPlan.cadence}
                </p>
                <p className="mt-1 text-xs text-text-faint">
                  {confirmPlan.description}
                </p>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setConfirmPlan(null)}
                  disabled={Boolean(changingPlan)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => void handleChangePlan()}
                  disabled={Boolean(changingPlan)}
                >
                  {changingPlan ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : confirmPlan.id === "free" ? (
                    "Confirm switch"
                  ) : (
                    "Start upgrade"
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Summary({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs text-text-faint">
        {icon}
        {label}
      </div>
      <p className="mt-2 font-display text-xl text-white">{value}</p>
    </Card>
  );
}
function Skeleton({ className }: { className: string }) {
  return (
    <div className={`animate-pulse rounded-2xl bg-white/8 ${className}`} />
  );
}
