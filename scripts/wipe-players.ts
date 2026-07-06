// One-off: wipe existing player for testing
import { db } from "../src/lib/db";

async function main() {
  const players = await db.player.findMany();
  console.log(`Found ${players.length} players, deleting...`);
  for (const p of players) {
    await db.player.delete({ where: { id: p.id } });
  }
  console.log("Done.");
}
main().finally(() => db.$disconnect());
