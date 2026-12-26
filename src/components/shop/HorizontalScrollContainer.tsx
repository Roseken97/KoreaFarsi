"use client";

import { ReactNode } from "react";

interface HorizontalScrollContainerProps {
  children: ReactNode;
  title?: string;
}

export function HorizontalScrollContainer({ children, title }: HorizontalScrollContainerProps) {
  return (
    <div className="grid min-w-0 grid-cols-[78px_minmax(0,1fr)] items-center gap-2.5 border-b border-line pb-4 last:border-b-0">
      {title && (
        <h2 className="grid min-h-[78px] place-items-center rounded-[14px] border border-violet/10 bg-violet/5 px-2 text-center font-display text-[11px] leading-5 font-bold text-violet-deep" dir="auto">
          {title}
        </h2>
      )}
      <div className="min-w-0 overflow-x-auto pb-2 scrollbar-hide snap-x snap-proximity">
        <div className="flex w-max min-w-full gap-2.5">{children}</div>
      </div>
    </div>
  );
}
