import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: ReactNode;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className='min-w-0'>
        {eyebrow && (
          <div className='mb-2 flex items-center gap-2'>
            <span className='h-px w-6 bg-saffron' />
            <span className='eyebrow'>{eyebrow}</span>
          </div>
        )}
        <h1 className='font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
          {title}
        </h1>
        {description && (
          <p className='mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base'>
            {description}
          </p>
        )}
      </div>
      {actions && <div className='flex flex-wrap gap-2 sm:justify-end'>{actions}</div>}
    </header>
  );
}
