import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  (() => {
    // DATABASE_URL should point at a POOLED connection string in production
    // (PgBouncer / the managed-Postgres pooler endpoint) — each app instance
    // still keeps its own small pg.Pool on top of that, sized well below the
    // pooler's limit so N horizontally-scaled instances don't exhaust it.
    // `prisma migrate deploy` must instead target the DIRECT (non-pooled)
    // connection string — see .env.example / PROGRESS.md.
    const connectionString = process.env.DATABASE_URL;
    const pool = new Pool({
      connectionString,
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    });
    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
  })();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
