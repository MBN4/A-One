import type { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/services/auth/adminAuth";
import { cached } from "@/server/utils/cache";

const DASHBOARD_KEY = "admin:dashboard:stats";
const DASHBOARD_TTL = 60; // seconds
const LOW_STOCK_THRESHOLD = 5;

export interface DashboardStats {
  totalOrders: number;
  revenueThisMonth: number; // paisa
  pendingCount: number;
  lowStockCount: number;
  recentOrders: {
    id: string;
    orderNumber: string;
    status: string;
    total: number;
    createdAt: Date;
  }[];
}

async function computeStats(): Promise<DashboardStats> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalOrders, revenueAgg, pendingCount, lowStockCount, recentOrders] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: { total: true },
        where: { createdAt: { gte: monthStart }, status: { not: "CANCELLED" } },
      }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.variant.count({ where: { stock: { lt: LOW_STOCK_THRESHOLD } } }),
      prisma.order.findMany({
        select: {
          id: true,
          orderNumber: true,
          status: true,
          total: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

  return {
    totalOrders,
    revenueThisMonth: revenueAgg._sum.total ?? 0,
    pendingCount,
    lowStockCount,
    recentOrders,
  };
}

/** Dashboard aggregates, cached in Redis for 60s (degrades to live query). */
export async function stats(req: NextRequest): Promise<DashboardStats> {
  await requireAdmin(req);
  return cached(DASHBOARD_KEY, DASHBOARD_TTL, computeStats);
}
