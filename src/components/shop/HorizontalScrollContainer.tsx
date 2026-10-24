"use client";

import { ReactNode } from "react";

interface HorizontalScrollContainerProps {
  children: ReactNode;
  title?: string;
}

export function HorizontalScrollContainer({ children, title }: HorizontalScrollContainerProps) {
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
