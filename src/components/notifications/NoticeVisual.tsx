"use client";

import { ApprovedArt } from "@/components/approved-dlgn/art";
import "./notice.css";

export function NoticeArtwork({ kind = "announcement" }: { kind?: "announcement" | "update" }) {
  return <div className="kf-notice-art" data-kind={kind} aria-hidden="true">
    <span className="kf-notice-art-stripe" />
    <span className="kf-notice-art-star">✦</span>
    <span className="kf-notice-art-dot" />
    <ApprovedArt name={kind === "update" ? "guide22" : "popup0"} />
  </div>;
}
