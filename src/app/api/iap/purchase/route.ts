// POST /api/iap/purchase — purchase an IAP product (mock — credits gems to player)
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  const body = await req.json().catch(() => ({}));
  const productId = body.productId;
  if (!productId) return Response.json({ error: "Missing productId" }, { status: 400 });

  const product = await db.iAPProduct.findUnique({ where: { id: productId } });
  if (!product || !product.active) return Response.json({ error: "Product not found" }, { status: 404 });

  const totalGems = product.gems + product.bonusGems;

  await db.$transaction([
    db.player.update({
      where: { id: player.id },
      data: { gems: { increment: totalGems } },
    }),
    db.ledgerEntry.create({
      data: {
        playerId: player.id,
        currency: "gems",
        amount: totalGems,
        source: "iap",
        refNote: `${product.label} ($${product.priceUsd})`,
      },
    }),
  ]);

  const updated = await db.player.findUnique({ where: { id: player.id } });
  return Response.json({
    success: true,
    product: { label: product.label, price: product.priceUsd },
    gemsGranted: totalGems,
    newGemBalance: updated?.gems,
    receiptId: `R-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  });
}
