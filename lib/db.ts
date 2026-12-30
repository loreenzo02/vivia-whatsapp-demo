import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/app/generated/prisma";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" });

export const db = globalForPrisma.prisma ?? new PrismaClient({ adapter });

// En desarrollo, Next recarga los módulos: así no se abre una conexión cada vez.
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

/** Error de Prisma por violar una restricción única. */
export function isUniqueViolation(err: unknown): boolean {
  return (err as { code?: string }).code === "P2002";
}
