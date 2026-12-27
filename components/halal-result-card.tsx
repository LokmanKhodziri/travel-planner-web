import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  ShieldAlert,
} from "lucide-react";
import type { HalalScanFlag, HalalVerdict } from "@/types/api";

export type HalalResultVerdict = HalalVerdict | "unknown";

export interface HalalResultCardProps {
  verdict: HalalResultVerdict;
  eyebrow?: string | null;
  subtitle?: string | null;
  flags: HalalScanFlag[];
  ingredientsText?: string | null;
  ingredientsTextEnglish?: string | null;
  textQuality?: "good" | "partial";
  logo?: {
    detected: boolean;
    detectedTitle: string;
    detectedDetail?: string | null;
    missingText: string;
  } | null;
  footer?: ReactNode;
  announce?: boolean;
}

const VERDICT_CONTENT: Record<
  HalalResultVerdict,
  {
    title: string;
    message: string;
    panel: string;
    accent: string;
    Icon: typeof ShieldAlert;
  }
> = {
  contains_haram: {
    title: "Prohibited ingredients detected",
    message:
      "The label lists ingredients that are not halal. Avoid this product.",
    panel: "border-destructive/30 bg-destructive/10",
    accent: "text-destructive",
    Icon: ShieldAlert,
  },
  doubtful: {
    title: "Needs verification",
    message:
      "Some ingredients may be animal-derived or contain alcohol, and the label does not confirm the source. Check with the brand or a recognised halal certifier.",
    panel: "border-saffron/40 bg-accent/60",
    accent: "text-accent-foreground",
    Icon: AlertTriangle,
  },
  no_haram_found: {
    title: "No prohibited ingredients detected",
    message:
      "The screened text does not list pork, alcohol or the source-dependent ingredients we flag. This is not a halal certification.",
    panel: "border-primary/30 bg-primary/5",
    accent: "text-primary",
    Icon: CheckCircle2,
  },
  unknown: {
    title: "Ingredients not listed",
    message:
      "This product has no ingredients text in the database yet. Scan the label in person to check it.",
    panel: "border-border bg-background/70",
    accent: "text-muted-foreground",
    Icon: CircleHelp,
  },
};

export default function HalalResultCard({
  verdict,
  eyebrow,
  subtitle,
  flags,
  ingredientsText,
  ingredientsTextEnglish,
  textQuality,
  logo,
  footer,
  announce = false,
}: HalalResultCardProps) {
  const content = VERDICT_CONTENT[verdict];
  const Icon = content.Icon;

  return (
    <div
      role={announce ? "status" : undefined}
      aria-live={announce ? "polite" : undefined}
      className={`rounded-xl border p-3 sm:p-4 ${content.panel}`}
    >
      <div className='flex items-start gap-2.5'>
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${content.accent}`} />
        <div className='min-w-0'>
          {eyebrow && (
            <p className='break-words text-[11px] font-semibold uppercase tracking-wide text-muted-foreground'>
              {eyebrow}
            </p>
          )}
          {subtitle && (
            <p className='break-words text-xs text-muted-foreground'>
              {subtitle}
            </p>
          )}
          <h3 className={`font-semibold ${content.accent}`}>{content.title}</h3>
          <p className='mt-1 text-sm leading-6 text-foreground/85'>
            {content.message}
          </p>
        </div>
      </div>

      {textQuality === "partial" && (
        <p className='mt-3 rounded-lg bg-accent/70 px-2.5 py-1.5 text-xs leading-5 text-accent-foreground'>
          Some parts of the label were hard to read. Check the extracted text
          and the full packaging.
        </p>
      )}

      {flags.length > 0 && (
        <ul className='mt-3 space-y-2'>
          {flags.map((flag) => (
            <li
              key={`${flag.category}-${flag.id}`}
              className='rounded-lg border border-border bg-background/75 p-2.5'
            >
              <div className='flex flex-wrap items-center gap-1.5'>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    flag.category === "haram"
                      ? "bg-destructive/15 text-destructive"
                      : "bg-accent text-accent-foreground"
                  }`}
                >
                  {flag.category === "haram" ? "Avoid" : "Verify"}
                </span>
                <span className='break-words text-sm font-semibold text-foreground'>
                  {flag.term}
                </span>
              </div>
              <p className='mt-1 text-xs leading-5 text-muted-foreground'>
                {flag.reason}
              </p>
            </li>
          ))}
        </ul>
      )}

      {logo &&
        (logo.detected ? (
          <p className='mt-3 rounded-lg border border-primary/25 bg-primary/5 p-2.5 text-xs leading-5 text-foreground'>
            <strong>{logo.detectedTitle}</strong> Check that the certifying
            body is recognised where you are and that the marking belongs to
            this product.
            {logo.detectedDetail ? ` See: ${logo.detectedDetail}.` : ""}
          </p>
        ) : (
          <p className='mt-3 text-xs leading-5 text-muted-foreground'>
            {logo.missingText}
          </p>
        ))}

      <details className='mt-3 rounded-lg border border-border bg-background/70 p-2.5'>
        <summary className='cursor-pointer text-xs font-medium text-foreground'>
          Show screened label text
        </summary>
        <div className='mt-2 space-y-2'>
          <p className='whitespace-pre-wrap break-words text-xs leading-5 text-muted-foreground'>
            {ingredientsText ||
              (verdict === "unknown"
                ? "No ingredients text is available."
                : "No label text was extracted.")}
          </p>
          {ingredientsTextEnglish && (
            <>
              <p className='text-[11px] font-semibold uppercase tracking-wide text-muted-foreground'>
                English reading
              </p>
              <p className='whitespace-pre-wrap break-words text-xs leading-5 text-muted-foreground'>
                {ingredientsTextEnglish}
              </p>
            </>
          )}
        </div>
      </details>

      {footer && (
        <div className='mt-3 text-xs leading-5 text-muted-foreground'>
          {footer}
        </div>
      )}

      <p className='mt-3 text-[11px] leading-5 text-muted-foreground'>
        Screening aid only — not a fatwa or halal certification. Recipes and
        sources change; confirm with the manufacturer or a recognised halal
        authority when in doubt.
      </p>
    </div>
  );
}
