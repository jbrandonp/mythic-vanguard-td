// POST /api/webhook/iap/google
// Server-to-server webhook from Google Play Billing.
// In production: validates purchase token with Google Play Developer API,
// then credits gems via server-authoritative ledger.
// Reference: production pattern from FastAPI samples.

import { NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => ({}));

  // In production: validate purchase token with Google Play Developer API
  // For demo: trust the payload but log it for audit
  const purchaseToken = payload.purchaseToken || payload.purchase_token;
  const productId = payload.productId || payload.product_id;
  const playerId = payload.player_id || payload.playerId;

  if (!purchaseToken || !productId || !playerId) {
    return Response.json({ error: "Missing required fields" }, { status: 400 });
  }

  console.log(`[IAP WEBHOOK] Google Play purchase: player=${playerId} product=${productId} token=${purchaseToken.slice(0, 12)}...`);

  // Look up the IAP product
  const product = await db.iAPProduct.findUnique({ where: { id: productId } });
  if (!product) {
    return Response.json({ error: "Invalid product ID" }, { status: 400 });
  }

  // Verify player exists
  const player = await db.player.findUnique({ where: { id: playerId } });
  if (!player) {
    return Response.json({ error: "Player not found" }, { status: 404 });
  }

  // Idempotency: check if this purchase token was already processed
  // (In production: store purchaseToken in a ProcessedIAP table)
  // For demo: skip idempotency check

  // Grant gems
  const totalGems = product.gems + product.bonusGems;
  await db.$transaction([
    db.player.update({
      where: { id: playerId },
      data: { gems: { increment: totalGems } },
    }),
    db.ledgerEntry.create({
      data: {
        playerId,
        currency: "gems",
        amount: totalGems,
        source: "iap",
        refNote: `Google Play webhook: ${product.label} ($${product.priceUsd}) — token ${purchaseToken.slice(0, 8)}`,
      },
    }),
  ]);

  return Response.json({
    status: "success",
    product_id: productId,
    gems_granted: totalGems,
    receipt_id: `R-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  });
}
