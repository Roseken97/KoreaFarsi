"use client";

import { useState, useEffect } from "react";
import type { StorageStats, StorageWarning } from "@/lib/storage/types";
import { logger } from "@/lib/logger";

interface StorageIndicatorProps {
  stats: StorageStats;
  warnings: StorageWarning[];
}

export function StorageIndicator({ stats, warnings }: StorageIndicatorProps) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    logger.userInfo("Storage indicator rendered", {
      totalPercentage: Math.round(stats.total.percentage),
      warningCount: warnings.length,
    });
  }, [stats, warnings]);

  const getStatusColor = (percentage: number): string => {
    if (percentage >= 90) return "bg-red-500";
    if (percentage >= 70) return "bg-orange-500";
    if (percentage >= 50) return "bg-yellow-500";
    return "bg-teal-500";
  };

  const getStatusText = (percentage: number): string => {
    if (percentage >= 90) return "Critical";
    if (percentage >= 70) return "Warning";
    if (percentage >= 50) return "Good";
    return "Excellent";
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const totalPercentage = Math.round(stats.total.percentage);

  return (
    <div className="space-y-4 rounded-card bg-surface p-5 shadow-soft">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`h-3 w-3 rounded-full ${getStatusColor(totalPercentage)}`} />
          <div>
            <h3 className="font-medium text-ink">Storage Usage</h3>
            <p className="text-xs text-ink-soft">{getStatusText(totalPercentage)}</p>
          </div>
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-ink-soft hover:text-ink transition"
        >
          {collapsed ? "▼" : "▲"}
        </button>
      </div>

      {/* Main Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-soft">Total Usage</span>
          <span className="font-medium text-ink">
            {formatBytes(stats.total.used)} / {formatBytes(stats.total.limit)}
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
          <div
            className={`h-full ${getStatusColor(totalPercentage)} transition-all duration-500`}
            style={{ width: `${Math.min(totalPercentage, 100)}%` }}
          />
        </div>
        <div className="text-right text-xs font-medium text-ink">{totalPercentage}%</div>
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="space-y-2 rounded-field border-l-2 border-orange-500 bg-orange-soft/50 p-3">
          {warnings.slice(0, 3).map((warning, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span
                className={`mt-1 h-2 w-2 rounded-full ${
                  warning.level === "critical" ? "bg-red-500" : warning.level === "warning" ? "bg-orange-500" : "bg-yellow-500"
                }`}
              />
              <p className="text-xs text-orange-700">{warning.message}</p>
            </div>
          ))}
          {warnings.length > 3 && <p className="text-xs text-orange-600">+{warnings.length - 3} more</p>}
        </div>
      )}

      {/* Breakdown */}
      {!collapsed && (
        <div className="space-y-3 border-t border-surface-muted pt-4">
          {stats.breakdown.map((item) => {
            const itemPercentage = Math.round(item.percentage);
            return (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-soft">{item.name}</span>
                  <span className="font-medium text-ink">
                    {formatBytes(item.used)} / {formatBytes(item.limit)}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                  <div
                    className={`h-full ${getStatusColor(itemPercentage)} transition-all duration-500`}
                    style={{ width: `${Math.min(itemPercentage, 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-ink-faint">{itemPercentage}%</span>
                  {item.category === "database" && (
                    <span className="text-xs text-ink-faint">{stats.breakdown[0].used || 0} rows</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-surface-muted pt-3">
        <span className="text-xs text-ink-faint">Last updated: {new Date(stats.lastUpdated).toLocaleTimeString()}</span>
        <button className="text-xs font-medium text-teal hover:text-teal-dark transition">Refresh</button>
      </div>
    </div>
  );
}
