// Generate hero portrait art for all 30 heroes + 4 realm backgrounds + UI assets
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import path from 'path';

const HEROES_DIR = '/home/z/my-project/public/heroes';
const REALMS_DIR = '/home/z/my-project/public/realms';
const UI_DIR = '/home/z/my-project/public/ui';

for (const d of [HEROES_DIR, REALMS_DIR, UI_DIR]) {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
}

// Hero portraits — anime-influenced with painterly detailing per GDD spec
const HERO_PORTRAITS: { id: string; name: string; prompt: string }[] = [
  // Eastern Deities
  { id: 'wukong', name: 'Sun Wukong', prompt: 'Anime-style hero portrait of Sun Wukong the Monkey King, golden armor, red cape, holding golden staff, lightning crackling around him, fierce expression, painterly digital art, mobile game character art, vibrant colors, detailed' },
  { id: 'nezha', name: 'Nezha', prompt: 'Anime-style hero portrait of Nezha, young warrior with fire wheels on feet, red and gold armor, holding spear, flames around him, determined expression, painterly digital art, mobile game character art' },
  { id: 'change', name: "Chang'e", prompt: 'Anime-style hero portrait of Chang e moon goddess, flowing white and silver robes, lunar halo behind her, gentle expression, frost crystals, painterly digital art, mobile game character art' },
  { id: 'bajie', name: 'Zhu Bajie', prompt: 'Anime-style hero portrait of Zhu Bajie the pig demon warrior, heavy build, iron rake weapon, brown and bronze armor, tough expression, painterly digital art, mobile game character art' },
  { id: 'erlang', name: 'Erlang Shen', prompt: 'Anime-style hero portrait of Erlang Shen, third eye on forehead, silver and blue armor, holding trident, lightning aura, serious expression, painterly digital art, mobile game character art' },
  { id: 'leigong', name: 'Leigong', prompt: 'Anime-style hero portrait of Leigong Duke of Thunder, blue skin, holding drum sticks and thunder drum, lightning bolts, fierce expression, painterly digital art, mobile game character art' },
  { id: 'guanyin', name: 'Guanyin', prompt: 'Anime-style hero portrait of Guanyin bodhisattva of compassion, white and gold robes, willow branch, serene expression, soft glow, painterly digital art, mobile game character art' },
  { id: 'yanwang', name: 'Yan Wang', prompt: 'Anime-style hero portrait of Yan Wang king of underworld, dark purple robes, skull crown, judge staff, stern expression, painterly digital art, mobile game character art' },
  { id: 'nwa', name: 'Nuwa', prompt: 'Anime-style hero portrait of Nuwa creator goddess, snake tail, colorful five-stone aura, pink and teal robes, gentle but powerful expression, painterly digital art, mobile game character art' },
  { id: 'jingwei', name: 'Jingwei', prompt: 'Anime-style hero portrait of Jingwei the bird princess, small blue bird spirit carrying twigs, determined expression, frost feathers, painterly digital art, mobile game character art' },
  // Greco-Roman
  { id: 'zeus', name: 'Zeus', prompt: 'Anime-style hero portrait of Zeus king of gods, white beard, golden laurel crown, holding thunderbolt, lightning storm around him, majestic expression, painterly digital art, mobile game character art' },
  { id: 'medusa', name: 'Medusa', prompt: 'Anime-style hero portrait of Medusa the gorgon, snake hair, green skin tones, glowing eyes, petrifying gaze, tragic expression, painterly digital art, mobile game character art' },
  { id: 'spartan', name: 'Spartan Hoplite', prompt: 'Anime-style hero portrait of Spartan hoplite warrior, bronze Corinthian helmet, red cape, round shield with lambda, spear, stoic expression, painterly digital art, mobile game character art' },
  { id: 'saint', name: 'Sword Saint', prompt: 'Anime-style hero portrait of a wandering sword saint, flowing robes, katana, fire aura around blade, calm but deadly expression, painterly digital art, mobile game character art' },
  { id: 'athena', name: 'Athena', prompt: 'Anime-style hero portrait of Athena goddess of wisdom, golden helmet, aegis shield with gorgon face, owl on shoulder, wise expression, painterly digital art, mobile game character art' },
  { id: 'hades', name: 'Hades', prompt: 'Anime-style hero portrait of Hades lord of underworld, dark robes, flaming hair, bident staff, skull motif, brooding expression, painterly digital art, mobile game character art' },
  { id: 'apollo', name: 'Apollo', prompt: 'Anime-style hero portrait of Apollo god of light, golden hair, golden bow, sun halo, lyre on back, radiant expression, painterly digital art, mobile game character art' },
  { id: 'hermes', name: 'Hermes', prompt: 'Anime-style hero portrait of Hermes messenger god, winged sandals, winged helmet, caduceus staff, mischievous expression, motion blur, painterly digital art, mobile game character art' },
  { id: 'minotaur', name: 'Minotaur', prompt: 'Anime-style hero portrait of Minotaur beast, bull head, muscular body, bronze axe, labyrinth background, raging expression, painterly digital art, mobile game character art' },
  { id: 'nymph', name: 'Forest Nymph', prompt: 'Anime-style hero portrait of a forest nymph spirit, green hair, leaf dress, glowing nature aura, gentle expression, painterly digital art, mobile game character art' },
  // Neutral Spirits
  { id: 'warden', name: 'Aether Warden', prompt: 'Anime-style hero portrait of an aether warden construct, glowing blue crystal body, ancient armor, shield, stoic guardian expression, painterly digital art, mobile game character art' },
  { id: 'voidcaller', name: 'Void Caller', prompt: 'Anime-style hero portrait of a void caller, purple and black robes, glowing void energy, multiple eyes, mysterious expression, cosmic background, painterly digital art, mobile game character art' },
  { id: 'emberdrake', name: 'Ember Drake', prompt: 'Anime-style hero portrait of an ember drake baby dragon, orange and red scales, fire breath, wings spread, fierce cute expression, painterly digital art, mobile game character art' },
  { id: 'frostweaver', name: 'Frost Weaver', prompt: 'Anime-style hero portrait of a frost weaver ice spider spirit, crystalline body, ice web, blue and white colors, eerie expression, painterly digital art, mobile game character art' },
  { id: 'stoneguard', name: 'Stone Guard', prompt: 'Anime-style hero portrait of a stone guardian golem, mossy stone body, ancient runes, shield, slow but loyal expression, painterly digital art, mobile game character art' },
  { id: 'shadowmender', name: 'Shadow Mender', prompt: 'Anime-style hero portrait of a shadow mender spirit, dark purple robes, glowing hands, healing aura, mysterious but kind expression, painterly digital art, mobile game character art' },
  { id: 'sproutling', name: 'Sproutling', prompt: 'Anime-style hero portrait of a sproutling sentient seedling, small green plant creature, leaf cap, glowing photosynthesis aura, cute expression, painterly digital art, mobile game character art' },
  { id: 'moltling', name: 'Moltling', prompt: 'Anime-style hero portrait of a moltling baby salamander, orange fire lizard, glowing tail, cute expression, painterly digital art, mobile game character art' },
  { id: 'pixie', name: 'Aether Pixie', prompt: 'Anime-style hero portrait of an aether pixie, tiny glowing fairy, lightning sparkles, yellow and pink colors, cheerful expression, painterly digital art, mobile game character art' },
  { id: 'tideling', name: 'Tide Spirit', prompt: 'Anime-style hero portrait of a tide spirit water elemental, flowing water body, cyan colors, wave aura, serene expression, painterly digital art, mobile game character art' },
  // Norse teaser
  { id: 'spirit_valkyrie', name: 'Spirit Valkyrie', prompt: 'Anime-style hero portrait of a Valkyrie warrior, winged helmet, spear, green and gold armor, glowing celestial aura, noble expression, painterly digital art, mobile game character art' },
];

const REALM_BACKGROUNDS = [
  { id: 'eastern_heavens', prompt: 'Tower defense game map background, Eastern Heavens realm, celestial palace path, cherry blossom trees, golden clouds, jade pillars, winding stone path, top-down isometric view, painterly digital art, mobile game art, no characters, atmospheric' },
  { id: 'olympian_peaks', prompt: 'Tower defense game map background, Olympian Peaks realm, marble columns, greek temple ruins, blue sky with clouds, winding marble path, top-down isometric view, painterly digital art, mobile game art, no characters, atmospheric' },
  { id: 'neutral_zones', prompt: 'Tower defense game map background, Shattered Neutral Zones, crystal caves, purple and teal crystals, floating rocks, mystical portal, winding crystal path, top-down isometric view, painterly digital art, mobile game art, no characters, atmospheric' },
  { id: 'yggdrasil', prompt: 'Tower defense game map background, Yggdrasil World Tree roots, frozen nordic landscape, gnarled roots, ice crystals, aurora in sky, winding root path, top-down isometric view, painterly digital art, mobile game art, no characters, atmospheric' },
];

const UI_ASSETS = [
  { id: 'logo', prompt: 'Game logo for Mythic Vanguard TD tower defense game, golden sword crossed with lightning bolt, purple and amber gradient, mythological theme, vector art, transparent background, mobile game logo', size: '1024x1024' as const },
  { id: 'boot_bg', prompt: 'Epic fantasy splash art for mobile game, mythological heroes silhouettes, Eastern deity Sun Wukong, Greek god Zeus, neutral spirits, dimensional rift in sky, dramatic lighting, painterly digital art, no text', size: '1440x720' as const },
];

async function generateAll() {
  const zai = await ZAI.create();
  
  // Generate hero portraits (skip if exists)
  console.log('=== Generating Hero Portraits ===');
  for (const hero of HERO_PORTRAITS) {
    const outPath = path.join(HEROES_DIR, `${hero.id}.png`);
    if (fs.existsSync(outPath)) {
      console.log(`  SKIP ${hero.name} (exists)`);
      continue;
    }
    try {
      console.log(`  Generating ${hero.name}...`);
      const response = await zai.images.generations.create({
        prompt: hero.prompt,
        size: '864x1152', // portrait
      });
      const buffer = Buffer.from(response.data[0].base64, 'base64');
      fs.writeFileSync(outPath, buffer);
      console.log(`  ✓ ${hero.name} (${(buffer.length / 1024).toFixed(1)}KB)`);
    } catch (e: any) {
      console.error(`  ✗ ${hero.name}: ${e.message}`);
    }
  }

  // Generate realm backgrounds
  console.log('\n=== Generating Realm Backgrounds ===');
  for (const realm of REALM_BACKGROUNDS) {
    const outPath = path.join(REALMS_DIR, `${realm.id}.png`);
    if (fs.existsSync(outPath)) {
      console.log(`  SKIP ${realm.id} (exists)`);
      continue;
    }
    try {
      console.log(`  Generating ${realm.id}...`);
      const response = await zai.images.generations.create({
        prompt: realm.prompt,
        size: '1440x720', // wide landscape
      });
      const buffer = Buffer.from(response.data[0].base64, 'base64');
      fs.writeFileSync(outPath, buffer);
      console.log(`  ✓ ${realm.id} (${(buffer.length / 1024).toFixed(1)}KB)`);
    } catch (e: any) {
      console.error(`  ✗ ${realm.id}: ${e.message}`);
    }
  }

  // Generate UI assets
  console.log('\n=== Generating UI Assets ===');
  for (const asset of UI_ASSETS) {
    const outPath = path.join(UI_DIR, `${asset.id}.png`);
    if (fs.existsSync(outPath)) {
      console.log(`  SKIP ${asset.id} (exists)`);
      continue;
    }
    try {
      console.log(`  Generating ${asset.id}...`);
      const response = await zai.images.generations.create({
        prompt: asset.prompt,
        size: asset.size,
      });
      const buffer = Buffer.from(response.data[0].base64, 'base64');
      fs.writeFileSync(outPath, buffer);
      console.log(`  ✓ ${asset.id} (${(buffer.length / 1024).toFixed(1)}KB)`);
    } catch (e: any) {
      console.error(`  ✗ ${asset.id}: ${e.message}`);
    }
  }

  console.log('\n=== Done ===');
  console.log(`Heroes: ${fs.readdirSync(HEROES_DIR).length} files`);
  console.log(`Realms: ${fs.readdirSync(REALMS_DIR).length} files`);
  console.log(`UI: ${fs.readdirSync(UI_DIR).length} files`);
}

generateAll().catch(console.error);
