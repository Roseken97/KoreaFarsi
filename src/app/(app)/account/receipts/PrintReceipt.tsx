"use client";
export function PrintReceipt({ label }: { label: string }) {
  return <button type="button" onClick={()=>window.print()} className="w-full rounded-full border border-violet/30 bg-white px-4 py-2.5 text-sm font-semibold text-violet print:hidden">{label}</button>;
}
