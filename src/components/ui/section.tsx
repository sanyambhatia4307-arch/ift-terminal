import { cn } from "@/lib/utils";

/** A titled part of a page. No card and no border: spacing does the grouping. */
export function Section({
  title,
  right,
  hint,
  id,
  className,
  children,
}: {
  title?: React.ReactNode;
  right?: React.ReactNode;
  hint?: React.ReactNode;
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn("min-w-0", className)}>
      {(title || right) && (
        <div className="hd">
          <h2>{title}</h2>
          {right}
        </div>
      )}
      {hint && <p className="hint">{hint}</p>}
      {children}
    </section>
  );
}
