import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from "react";
import { Children, forwardRef, isValidElement } from "react";
import { Tooltip } from "./Tooltip";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  CreditCard,
  Wallet,
} from "lucide-react";
import { ProgressChart } from "./FinancialCharts";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Transaction } from "../lib/model";
import { money } from "../lib/finance";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
function actionText(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => {
      if (typeof child === "string" || typeof child === "number")
        return String(child);
      return isValidElement<{ children?: ReactNode }>(child)
        ? actionText(child.props.children)
        : "";
    })
    .join(" ")
    .trim();
}
export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "default" | "outline" | "ghost" | "danger";
    tooltip?: string | false;
  }
>(function Button(
  { children, variant = "default", className, tooltip, title, ...props },
  ref,
) {
  const label =
    tooltip === false
      ? undefined
      : tooltip || title || props["aria-label"] || actionText(children);
  return (
    <Tooltip content={label}>
      <button
        ref={ref}
        className={cn("button", `button-${variant}`, className)}
        {...props}
      >
        {children}
      </button>
    </Tooltip>
  );
});
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn("input", props.className)} />;
}
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber" | "red";
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("panel", className)}>
      {(title || action) && (
        <div className="panel-heading">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function Metric({
  label,
  value,
  detail,
  icon,
  tone = "",
  children,
}: {
  label: string;
  value: string;
  detail?: string;
  icon: ReactNode;
  tone?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`metric ${tone}`}>
      <div className="metric-label">
        {label}
        <span className="metric-icon">{icon}</span>
      </div>
      <div className="metric-value sensitive">{value}</div>
      <div className="metric-detail">{children || detail}</div>
    </div>
  );
}
export function Progress({
  value,
  tone = "",
}: {
  value: number;
  tone?: string;
}) {
  return (
    <div
      className={`progress ${tone}`}
      role="progressbar"
      aria-valuenow={Math.max(0, Math.min(100, Math.round(value)))}
      aria-valuetext={`${Math.round(value)}%`}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <ProgressChart value={value} label="Progresso" tone={tone === "amber" ? "warning" : "income"} height="100%" />
    </div>
  );
}
export function Empty({
  title = "Tudo começa com um primeiro passo",
  description = "Adicione um registro para acompanhar suas finanças.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <Wallet size={32} strokeWidth={1.4} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="modal-overlay" />
        <DialogPrimitive.Content className={cn("modal", wide && "modal-wide")}>
          <div className="modal-heading">
            <div>
              <DialogPrimitive.Title>{title}</DialogPrimitive.Title>
              <DialogPrimitive.Description>
                {description || "Preencha as informações abaixo."}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close asChild>
              <Button
                variant="ghost"
                className="icon-button"
                aria-label="Fechar"
              >
                <X size={20} />
              </Button>
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
export function TransactionIcon({ transaction }: { transaction: Transaction }) {
  const Icon =
    transaction.cardId || transaction.kind === "invoice_payment"
      ? CreditCard
      : transaction.kind === "income"
        ? ArrowDownLeft
        : transaction.kind === "transfer"
          ? ArrowLeftRight
          : ArrowUpRight;
  return (
    <span
      className={cn(
        "transaction-icon",
        transaction.kind === "income" && "income",
        (transaction.kind === "expense" ||
          transaction.kind === "invoice_payment") &&
          "expense",
      )}
    >
      <Icon size={18} />
    </span>
  );
}
export function Amount({ transaction: t }: { transaction: Transaction }) {
  return (
    <span
      className={cn(
        "amount sensitive",
        t.kind === "income" && "text-green",
        (t.kind === "expense" || t.kind === "invoice_payment") && "text-red",
        t.status === "canceled" && "canceled",
      )}
    >
      {t.kind === "income" ? "+ " : t.kind === "transfer" ? "" : "− "}
      {money(t.amount)}
    </span>
  );
}
