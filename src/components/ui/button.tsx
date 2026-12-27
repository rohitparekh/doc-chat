import Link from "next/link";

const base =
  "inline-flex min-h-11 items-center justify-center rounded-md px-4 py-2 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

const variants = {
  primary: "bg-ink text-surface hover:bg-accent",
  secondary: "border border-field bg-card text-ink hover:border-ink",
  danger: "border border-danger bg-card text-danger hover:bg-danger-soft",
};

type Variant = keyof typeof variants;

export function Button({
  variant = "primary",
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" {...props} className={`${base} ${variants[variant]}`} />;
}

export function ButtonLink({
  variant = "primary",
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={`${base} ${variants[variant]}`} />;
}
