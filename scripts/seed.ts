// Seed script — populate HeroTemplate + IAPProduct tables
import { db } from "../src/lib/db";
import { HEROES } from "../src/lib/heroes";

async function main() {
  console.log("Seeding hero templates...");
  for (const hero of HEROES) {
    await db.heroTemplate.upsert({
      where: { id: hero.id },
      update: {
        name: hero.name,
        pantheon: hero.pantheon,
        role: hero.role,
        rarity: hero.rarity,
        element: hero.element,
        hp: hero.hp,
        damage: hero.damage,
        attackRange: hero.attackRange,
        attackSpeed: hero.attackSpeed,
        moveSpeed: hero.moveSpeed,
        skillName: hero.skillName,
        skillDesc: hero.skillDesc,
        pullWeight: hero.pullWeight,
        lore: hero.lore,
        color: hero.color,
      },
      create: {
        id: hero.id,
        name: hero.name,
        pantheon: hero.pantheon,
        role: hero.role,
        rarity: hero.rarity,
        element: hero.element,
        hp: hero.hp,
        damage: hero.damage,
        attackRange: hero.attackRange,
        attackSpeed: hero.attackSpeed,
        moveSpeed: hero.moveSpeed,
        skillName: hero.skillName,
        skillDesc: hero.skillDesc,
        pullWeight: hero.pullWeight,
        lore: hero.lore,
        color: hero.color,
      },
    });
    console.log("  + " + hero.name + " (" + hero.rarity + ")");
  }

  console.log("Seeding IAP products...");
  const iaps = [
    { id: "iap_starter", sku: "iap_starter", priceUsd: 0.99, gems: 60, bonusGems: 0, label: "Warden's Starter Pack", description: "60 gems", tier: "small" },
    { id: "iap_small", sku: "iap_small", priceUsd: 4.99, gems: 300, bonusGems: 30, label: "Adventurer's Bundle", description: "300 + 30 bonus gems", tier: "small" },
    { id: "iap_mid", sku: "iap_mid", priceUsd: 9.99, gems: 620, bonusGems: 80, label: "Hero's Chest", description: "620 + 80 bonus gems", tier: "mid" },
    { id: "iap_monthly", sku: "iap_monthly", priceUsd: 14.99, gems: 1050, bonusGems: 150, label: "Monthly Card (30d)", description: "Daily 35 gems x 30 days + 150 instant", tier: "mid" },
    { id: "iap_large", sku: "iap_large", priceUsd: 19.99, gems: 1350, bonusGems: 250, label: "Champion's Hoard", description: "1350 + 250 bonus gems", tier: "mid" },
    { id: "iap_whale1", sku: "iap_whale1", priceUsd: 49.99, gems: 3500, bonusGems: 700, label: "Pantheon Vault", description: "3500 + 700 bonus gems", tier: "whale" },
    { id: "iap_whale2", sku: "iap_whale2", priceUsd: 99.99, gems: 7500, bonusGems: 1800, label: "Celestial Treasury", description: "7500 + 1800 bonus gems - best value", tier: "whale" },
  ];
  for (const iap of iaps) {
    await db.iAPProduct.upsert({
      where: { id: iap.id },
      update: iap,
      create: iap,
    });
    console.log("  + " + iap.label + " ($" + iap.priceUsd + ")");
  }

  console.log("\nSeed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
