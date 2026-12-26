"use client";

import { ReactNode } from "react";

interface HorizontalScrollContainerProps {
  children: ReactNode;
  title?: string;
  appStyle?: boolean;
}

export function HorizontalScrollContainer({ children, title, appStyle = false }: HorizontalScrollContainerProps) {
  if (appStyle) return <div className="flex items-stretch gap-2">
    {title && <div className="grid w-8 shrink-0 place-items-center rounded-[16px] border border-[#e8e4f0] bg-[#f2eefb] py-3 text-xs font-bold text-violet-deep"><span className="[writing-mode:vertical-rl] rotate-180 whitespace-nowrap">{title}</span></div>}
    <div className="min-w-0 flex-1 overflow-x-auto px-1 pb-3 scrollbar-hide"><div className="flex min-w-min gap-3">{children}</div></div>
  </div>;
  return (
    <div className="space-y-3">
      {title && (
        <h2 className="font-display text-xl font-semibold text-ink" dir="auto">
          {title}
        </h2>
      )}
      <div className="overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
        <div className="flex gap-4 min-w-min">{children}</div>
      </div>
    </div>
  );
}
