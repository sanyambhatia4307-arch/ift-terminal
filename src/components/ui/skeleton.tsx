import { cn } from "@/lib/utils";

/** A quiet block that holds the space while data loads. */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div aria-hidden className={cn("skel", className)} {...props} />;
}

export function SkeletonRows({ rows = 6, height = 48, className }: { rows?: number; height?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("flex flex-col", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center" style={{ height }}>
          <div className="skel h-4" style={{ width: `${88 - ((i * 17) % 34)}%` }} />
        </div>
      ))}
    </div>
  );
}
