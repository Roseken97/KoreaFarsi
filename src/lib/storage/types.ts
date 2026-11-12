export interface StorageUsage {
  category: "database" | "files" | "auth" | "functions";
  name: string;
  used: number; // bytes
  limit: number; // bytes
  percentage: number;
  trend?: "up" | "down" | "stable";
}

export interface StorageStats {
  total: {
    used: number;
    limit: number;
    percentage: number;
  };
  breakdown: StorageUsage[];
  lastUpdated: string;
  projectName?: string;
}

export interface StorageWarning {
  level: "info" | "warning" | "critical";
  message: string;
  category: string;
  percentage: number;
}

export interface FileStats {
  totalFiles: number;
  totalSize: number;
  byType: Record<string, { count: number; size: number }>;
  byBucket: Record<string, { count: number; size: number }>;
  /** Per app section (Music, Podcast, Courses…), worked out from each file's bucket and top folder. */
  bySection: Record<string, { count: number; size: number }>;
  largestFiles: Array<{ name: string; size: number; path: string }>;
}

export interface DatabaseStats {
  tables: Array<{
    name: string;
    rows: number;
    size: number;
  }>;
  totalSize: number;
  totalRows: number;
}

export const STORAGE_LIMITS = {
  database: {
    free: 500 * 1024 * 1024, // 500 MB
    pro: 8 * 1024 * 1024 * 1024, // 8 GB
  },
  files: {
    free: 1 * 1024 * 1024 * 1024, // 1 GB
    pro: 100 * 1024 * 1024 * 1024, // 100 GB
  },
  auth: {
    free: 100000, // users
    pro: 1000000,
  },
} as const;
