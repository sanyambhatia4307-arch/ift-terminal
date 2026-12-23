import { cn } from "@/lib/utils";
import { conceptId, type Concept, type Example } from "@/app/methodology/content";

/** Clears the fixed top row, and on phones the contents control under it. */
const STOP = "scroll-mt-[92px] max-[821px]:scroll-mt-[124px]";
/** Name on the left, text on the right. Stacked on phones. */
const PAIR = "grid grid-cols-[minmax(150px,220px)_minmax(0,1fr)] gap-x-7 max-[821px]:block";
const H4 = "text-[17px] leading-snug font-medium [font-stretch:110%]";

export function Part({
  id,
  title,
  where,
  lede,
  children,
}: {
  id: string;
  title: string;
  where?: React.ReactNode;
  lede?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn(STOP, "mt-28 first:mt-0 max-[821px]:mt-20")}>
      <h2>{title}</h2>
      {where && <p className="cap mt-2">Where you see it: {where}</p>}
      {lede && <p className="mt-4 max-w-[62ch] text-[18px] leading-[1.55] text-pretty">{lede}</p>}
      {children}
    </section>
  );
}

export function Sub({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-14 mb-4 max-[821px]:mt-11">{children}</h3>;
}

export function Note({ children }: { children: React.ReactNode }) {
  return <p className="mt-5 max-w-[68ch] text-pretty text-second">{children}</p>;
}

/** Named lines of text. With "lift" they sit on a tint and hold formulas. */
export function Rows({ rows, lift }: { rows: Array<[string, React.ReactNode]>; lift?: boolean }) {
  return (
    <dl className={cn(lift && "rounded-[4px] bg-lift px-6 py-3 max-[821px]:px-4")}>
      {rows.map(([k, v]) => (
        <div key={k} className={cn(PAIR, lift ? "py-2" : "border-t border-rule py-3")}>
          <dt className="font-medium">{k}</dt>
          <dd className={cn("max-w-[68ch] whitespace-pre-line text-pretty", !lift && "text-second")}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Line({ label, text }: { label: string; text?: string }) {
  if (!text) return null;
  return (
    <p className="mt-2 text-second">
      <span className="font-medium text-ink">{label}</span> {text}
    </p>
  );
}

export function Concepts({ items }: { items: Concept[] }) {
  return (
    <dl>
      {items.map((c) => (
        <div
          key={c.term}
          id={conceptId(c)}
          className={cn(PAIR, STOP, "-mx-3 border-t border-rule px-3 py-5 target:bg-lift")}
        >
          <dt className={cn(H4, "max-[821px]:mb-1.5")}>{c.term}</dt>
          <dd className="max-w-[68ch] text-pretty">
            <p>{c.what}</p>
            <Line label="Why it matters." text={c.why} />
            <Line label="How to read it." text={c.read} />
            <Line label="Watch out." text={c.watch} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Examples({ items }: { items: Example[] }) {
  return items.map((e) => (
    <div key={e.title} className="mt-12">
      <h4 className={cn(H4, "mb-3")}>Worked example: {e.title}</h4>
      <dl>
        {e.rows.map(([label, working, result]) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(150px,220px)_minmax(0,1fr)_minmax(96px,170px)] gap-x-7 border-t border-rule py-2.5 max-[821px]:grid-cols-[minmax(0,1fr)_auto] max-[821px]:gap-x-4"
          >
            <dt>{label}</dt>
            <dd className="text-second max-[821px]:order-3 max-[821px]:col-span-2">{working}</dd>
            {result && <dd className="text-right font-medium max-[821px]:max-w-[150px]">{result}</dd>}
          </div>
        ))}
      </dl>
      {e.note && <Note>{e.note}</Note>}
    </div>
  ));
}

/** One scoring input. Conditions read left to right and the first match sets the score. */
export function Ladder({
  label,
  steps,
  otherwise,
}: {
  label: string;
  steps: Array<[string, number]>;
  otherwise?: number;
}) {
  const all: Array<[string, number]> = otherwise === undefined ? steps : [...steps, ["otherwise", otherwise]];
  return (
    <div role="group" aria-label={label} className={cn(PAIR, "border-t border-rule py-3")}>
      <p>{label}</p>
      <dl className="grid max-w-[640px] grid-cols-5 gap-x-4 gap-y-3 max-[821px]:mt-2 max-[821px]:grid-cols-3">
        {all.map(([when, score]) => (
          <div key={when}>
            <dt className="text-[13px] text-second">{when}</dt>
            <dd className="text-[17px] font-medium">{score}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** One part of a score: what it means, its concepts, then its rules. */
export function ScorePart({
  name,
  weight,
  note,
  concepts,
  children,
}: {
  name: string;
  weight: string;
  note?: string;
  concepts?: Concept[];
  children: React.ReactNode;
}) {
  return (
    <div className="mt-14 first:mt-0">
      <div className="mb-4 flex items-baseline justify-between gap-6">
        <h4 className="text-[23px] leading-tight [font-stretch:116%]">{name}</h4>
        <span className="cap shrink-0">{weight}</span>
      </div>
      {note && <p className="mb-6 max-w-[68ch] text-pretty text-second">{note}</p>}
      {concepts && <Concepts items={concepts} />}
      {concepts && <h5 className={cn(H4, "mt-7 mb-3")}>How {name.toLowerCase()} is scored</h5>}
      {children}
    </div>
  );
}
