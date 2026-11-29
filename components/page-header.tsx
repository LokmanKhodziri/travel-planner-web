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
          <div className='mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700'>
            {eyebrow}
          </div>
        )}
        <h1 className='text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl'>
          {title}
        </h1>
        {description && (
          <p className='mt-2 max-w-2xl text-sm leading-6 text-gray-600 sm:text-base'>
            {description}
          </p>
        )}
      </div>
      {actions && <div className='flex flex-wrap gap-2 sm:justify-end'>{actions}</div>}
    </header>
  );
}
