// GET /api/iap/list
import { db } from "@/lib/db";

export async function GET() {
  const products = await db.iAPProduct.findMany({
    where: { active: true },
    orderBy: { priceUsd: "asc" },
  });
  return Response.json({ products });
}
