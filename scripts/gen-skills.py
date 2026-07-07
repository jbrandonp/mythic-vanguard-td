import os

skills = [
    {
        "dir": "game-design-doc-writer",
        "name": "Game Design Document Writer",
        "desc": "Creates comprehensive Game Design Documents for mobile games",
        "triggers": "GDD, game design, design document, game spec, design bible",
        "category": "game-dev",
        "overview": "This skill creates professional Game Design Documents (GDDs) for mobile games. A GDD is the foundational document that every team member references throughout production. It covers the elevator pitch, core gameplay loop, monetization model, progression systems, character roster, level structure, art direction, and technical architecture.\n\nA well-written GDD prevents scope creep, aligns the team on vision, and serves as the source of truth when making design decisions. This skill follows industry-standard GDD structure used by studios like Supercell, Riot, and Blizzard.",
        "when": ["Starting a new game project", "Pivoting design direction mid-production", "Onboarding new team members", "Pitching to investors or publishers", "Documenting design decisions for future reference"],
        "steps": [
            ("Define the Core Concept", "Write a 2-sentence elevator pitch. Identify the genre fusion (e.g., Tower Defense + Hero Collection RPG). Define the target audience and platform. State the unique selling proposition (USP) — what makes this game different from competitors."),
            ("Document the Core Loop", "Map the minute-to-minute, session-to-session, and long-term gameplay loops. Identify the primary action, reward, and progression mechanics. Draw a loop diagram showing how players move between gameplay, rewards, and upgrades."),
            ("Design Progression Systems", "Define leveling curves, unlock schedules, and milestone rewards. Specify what unlocks at each level. Document the economy model (currencies, sources, sinks). Define the gacha/collectible system if applicable."),
            ("Specify Monetization", "List what IS and IS NOT monetized. Define IAP tiers, battle pass structure, and cosmetic offerings. Set target metrics (ARPPU, conversion rate, D30 retention). Document the anti-pay-to-win principles."),
            ("Detail Content Volume", "Specify hero count, stage count, chapter count at launch. Define post-launch content cadence. Document the enemy types and boss encounters. List all game modes."),
            ("Write Art & Audio Direction", "Define the visual style with reference images. Specify animation pipeline (e.g., Spine2D skeletal rigs). Describe the audio direction (original score, SFX, voice acting). Define UI/UX principles."),
        ],
        "best_practices": [
            "Keep the GDD living — update it as design evolves",
            "Use tables for data-heavy sections (stats, rewards, unlock schedules)",
            "Include wireframe sketches for key screens",
            "Reference competitor games for comparison points",
            "Separate 'locked decisions' from 'open questions'",
            "Version the document and track changes",
        ],
        "pitfalls": [
            "Writing 100+ pages nobody reads — keep it scannable",
            "Not specifying what's NOT in the game (negative scope)",
            "Vague descriptions like 'make it fun' without measurable criteria",
            "Not updating the GDD as the game evolves",
            "Mixing design decisions with implementation details",
        ],
        "output": "A structured markdown document with: Executive Summary, Core Loop, Progression Systems, Economy, Monetization, Content Volume, Art Direction, Technical Architecture, and Production Schedule sections.",
    },
    {
        "dir": "hero-balance-designer",
        "name": "Hero Balance Designer",
        "desc": "Balances hero stats, skills, and rarities for competitive fairness",
        "triggers": "balance, hero stats, DPS, TTK, nerf, buff, meta, counter",
        "category": "game-dev",
        "overview": "This skill designs and tunes hero balance for gacha/hero-collection games. Balance is the art of making every hero viable in some situation without making any hero dominate all situations. Good balance creates a healthy meta where multiple strategies are competitive.\n\nThis skill uses quantitative analysis (DPS calculations, TTK targets, win-rate tracking) combined with qualitative design philosophy (rock-paper-scissors counters, role identity, rarity scaling) to create a balanced roster.",
        "when": ["Designing a new hero roster from scratch", "Tuning balance after soft-launch telemetry", "Responding to community balance complaints", "Preparing for a new season/meta rotation", "Introducing a new rarity tier or element type"],
        "steps": [
            ("Establish Baseline Metrics", "Define target TTK (Time to Kill) for each rarity tier. Calculate expected DPS = damage * attack_speed. Define HP benchmarks for tanks vs DPS vs healers. Set range and mobility baselines per role."),
            ("Design Role Identities", "Tanks: high HP (2000+), low damage, taunt/shield skills. DPS: low HP (1000-1400), high damage (150-230), burst/chain skills. Healers: low HP (800-1000), low damage, heal/cleanse skills. Buffers: low HP, medium damage, buff aura skills."),
            ("Create Counter System", "Define elemental rock-paper-scissors (e.g., Frost slows fast enemies, Fire burns tanky enemies, Lightning chains grouped enemies, Elemental summons blockers). Set resistance values per enemy type."),
            ("Calculate Rarity Scaling", "Legendary: 100% power baseline, 2.5% pull rate. Epic: 85% power, 17.5% pull rate. Rare: 70% power, 35% pull rate. Common: 55% power, 45% pull rate. Verify that a full Legendary squad is only ~20% stronger than a full Common squad."),
            ("Define Skill Cooldowns", "Ultimate skills: 12-22 seconds. Damage skills: 10-15 seconds. Utility skills: 14-20 seconds. Ensure no skill can be permanently active. Test skill rotation in a 60-second battle."),
            ("Run Simulations", "Simulate 1000 battles per squad composition. Track win rates, average TTK, and damage distribution. Flag any hero with >55% or <45% win rate for adjustment. Document the meta tier list."),
        ],
        "best_practices": [
            "Buff underperformers rather than nerfing overperformers when possible",
            "Make small adjustments (5-10%) at a time, not 30% swings",
            "Track win rates by rank bracket — low-rank meta differs from high-rank",
            "Consider the 'fun factor' — a balanced but boring hero still needs a rework",
            "Document balance philosophy so future heroes follow the same rules",
            "Use Live Ops remote config for balance changes — no app-store resubmission",
        ],
        "pitfalls": [
            "Power creep — each new hero must be stronger to sell, but invalidates old heroes",
            "Homogenization — if every hero is 'balanced' they all feel the same",
            "Over-relying on win rates without considering pick rates and fun factor",
            "Not testing edge cases (e.g., 5 of the same hero squad)",
            "Ignoring soft counters — some matchups should be 60-40, not 50-50",
        ],
        "output": "A balance spreadsheet with all hero stats, a tier list, a counter diagram, and a changelog of adjustments with rationale.",
    },
    {
        "dir": "economy-tuning",
        "name": "Economy Tuning Specialist",
        "desc": "Tunes game economy for fair F2P progression and healthy monetization",
        "triggers": "economy, currency, inflation, reward curve, sink, source, F2P, payer",
        "category": "game-dev",
        "overview": "This skill designs and tunes the in-game economy to ensure fair Free-to-Play (F2P) progression while maintaining healthy monetization. A well-tuned economy means a dedicated F2P player can reach endgame within ~1 week of normal play compared to a paying player, with no pay-to-win mechanics.\n\nThe economy is defined by currency sources (where players earn resources) and sinks (where they spend them), balanced to prevent inflation (too many resources, nothing to buy) or deflation (too few resources, progression stalls).",
        "when": ["Setting up the economy for a new game", "Tuning economy after soft-launch data", "Addressing F2P progression complaints", "Preparing for a new content tier (e.g., level cap increase)", "Diagnosing retention drops caused by economy friction"],
        "steps": [
            ("Map All Currencies", "List every currency (Gold, Essence, Gems, Runestones, Event currencies). For each: define its primary purpose, earning rate per session, and primary sinks. Identify the premium currency (real-money purchase)."),
            ("Calculate Source Rates", "Per session: story completion (X gold), PvP match (Y gold), dungeon replay (Z gold). Per day: daily login (A), daily challenges (B), inner city production (C). Per week: battle pass (D), leaderboard (E). Total: target 2000-5000 gold/day for active F2P."),
            ("Calculate Sink Rates", "Hero deployment in battle: 60-250 gold. Hero level up: 5-80 essence per level. Rune crafting: 50 runestones. Tower upgrade: 100+ gold. Total: target 1500-4000 gold/day for active play."),
            ("Verify F2P vs Payer Gap", "Calculate how long it takes a F2P player to: collect 10 heroes, reach max level, clear all campaign stages. Do the same for a payer. Target: F2P should be within 1 week of payer for all milestones."),
            ("Set Reward Curves", "First-clear rewards: 3x repeat rewards. Daily cap on repeat farming: 10x per stage. Event currency: 2x normal rate during events. Battle pass: 50 tiers, 100 XP per tier, ~1 tier/day for active players."),
            ("Define Anti-Inflation Measures", "No trading between players (prevents bot farming). Daily caps on repeatable content. Escalating costs for consecutive upgrades. Time-gated progression (building construction, research timers)."),
        ],
        "best_practices": [
            "Always err on the side of generosity — stingy economies kill F2P retention",
            "Make the first 7 days feel rewarding (onboarding generosity)",
            "Use Live Ops remote config to adjust rates without app-store resubmission",
            "Track the 'F2P vs Payer gap' metric continuously post-launch",
            "Survey players about perceived fairness — data alone doesn't capture frustration",
            "Document the economy model so new team members understand the design intent",
        ],
        "pitfalls": [
            "Making premium currency the only way to progress (pay-to-win)",
            "Inflation from uncapped repeatable content",
            "Deflation from too-aggressive sink tuning",
            "Not accounting for event currency inflation during limited-time events",
            "Multiple currencies that confuse players — keep to 3-4 max",
        ],
        "output": "An economy spreadsheet with source/sink rates, F2P vs payer timeline comparison, and a reward curve chart.",
    },
    {
        "dir": "level-designer",
        "name": "Level Designer",
        "desc": "Designs tower defense levels with path layouts, waves, and difficulty curves",
        "triggers": "level design, wave design, stage, map, path, difficulty curve, placement",
        "category": "game-dev",
        "overview": "This skill designs tower defense levels that are challenging, fair, and fun. A good TD level has a clear path that enemies follow, strategic placement slots for towers, a wave composition that tests the player's elemental counters, and a difficulty curve that ramps smoothly without spikes.\n\nThe design philosophy follows Carrot Fantasy's puzzle-like environmental interaction — each level should have a unique twist (interactive objects, multiple paths, environmental hazards) that makes it memorable.",
        "when": ["Designing campaign stages for a new chapter", "Creating event-exclusive stages", "Tuning difficulty after playtester feedback", "Designing endless mode (Tower Climb) procedural generation", "Creating PvP arena layouts"],
        "steps": [
            ("Define the Path Layout", "Draw the enemy path on the map. Use 5-10 waypoints. Path should be visible and immediately legible (high contrast). Avoid overlapping paths (confusing). Consider branching paths for advanced levels."),
            ("Place Tower Slots", "Place 6-10 tower placement slots along the path. Slots should be near path corners (high coverage). Ensure no slot covers the entire path (forces strategic placement). Leave enough gap between slots for visual clarity."),
            ("Design Wave Composition", "3-5 waves per standard stage, 5+ for boss stages. Wave 1: easy enemies (grunts) to establish the pace. Wave 2-3: introduce enemy variety (runners, brutes). Wave 4: mixed composition testing all elements. Wave 5 (boss): boss + minions."),
            ("Set Difficulty Curve", "Stage 1-10: gentle ramp, introduce one new mechanic per stage. Stage 11-30: moderate challenge, require elemental counters. Stage 31-50: hard, require optimized squads. Stage 51-60: very hard, require specific strategies."),
            ("Configure Rewards", "First-clear: 100-300 gold + 30-80 essence + 5-30 runestones. Repeat-clear: 30% of first-clear. Boss stage: 3x normal runestone reward. Balance so 10 stage clears = enough for 1 hero level up."),
            ("Add Environmental Interactions", "Add 1-2 interactive objects per stage (destructible barriers, summonable blockers, elemental traps). These create puzzle-like depth without requiring new code. Document the interaction in the stage description."),
        ],
        "best_practices": [
            "Playtest each stage yourself before shipping — if you can't beat it, players can't either",
            "Watch for 'one strategy' stages — if only one squad comp works, the level is too restrictive",
            "Use wave delay (3-5 seconds between waves) to let players reposition",
            "Make the first wave easy enough that new players succeed on first try",
            "Boss stages should feel epic — add boss intro cinematic and unique boss mechanics",
            "Track stage completion rate — if <30% of players clear a stage, it's too hard",
        ],
        "pitfalls": [
            "Difficulty spikes that cause rage-quitting",
            "Path that's too short (enemies reach the exit too quickly)",
            "Too many placement slots (no strategic tension)",
            "Waves that are all the same enemy type (boring)",
            "Boss fights that are just HP sponges without mechanics",
        ],
        "output": "A stage definition with: path coordinates, slot positions, wave data (enemy types + counts + intervals), rewards, difficulty rating, and a description.",
    },
    {
        "dir": "monetization-strategist",
        "name": "Monetization Strategist",
        "desc": "Designs fair monetization that never creates a whale-vs-F2P power gap",
        "triggers": "monetization, IAP, battle pass, ARPPU, conversion, cosmetic, premium",
        "category": "game-dev",
        "overview": "This skill designs monetization systems for mobile games that are profitable without being predatory. The core principle: monetization is limited to cosmetics, convenience, and time-savers. Paying players never exceed what a dedicated F2P player earns within ~1 week of normal play.\n\nA well-designed monetization system builds player trust first (7-day onboarding gifts before any spending prompt) and offers value at every price tier ($0.99 impulse buys to $99.99 whale packs).",
        "when": ["Designing monetization for a new game", "Tuning IAP pricing after soft-launch", "Designing a battle pass structure", "Responding to 'pay-to-win' community perception", "Planning seasonal monetization events"],
        "steps": [
            ("Define Monetization Philosophy", "Write the anti-pay-to-win pledge: no instant power, no stat advantages, no dual-gear grind. Define what IS monetized: cosmetics, convenience (auto-battle, inventory), time-savers (capped so F2P catches up in 1 week)."),
            ("Design IAP Tiers", "Small ($0.99-$4.99): impulse currency packs. Mid ($9.99-$19.99): monthly card, mid-size packs. Whale ($49.99-$99.99): largest packs. Each tier should offer clear value at its price point. Price anchoring: show the $99.99 pack next to the $4.99 pack to make the small pack feel reasonable."),
            ("Design Battle Pass", "50 tiers, 100 XP per tier, ~1 tier/day for active players. Free track: baseline rewards (gold, essence, runestones). Premium track ($9.99/season): gems + exclusive cosmetics + select heroes. Season duration: 4-6 weeks. Gate before shipping: validate D30 retention >15% and season completion 40-60%."),
            ("Design the 7-Day Onboarding", "Day 1: free support hero. Day 2: free resource pack. Day 3: free mid-tier hero. Day 4-6: escalating rewards. Day 7: free Legendary carry hero. Players must have a functional squad nucleus before encountering any monetization prompt."),
            ("Set Target Metrics", "ARPPU: $40-80/month among paying users. Conversion rate: 2-5% of D1 players make a purchase within first week. D30 retention: 15%+ (gated for global launch). Season pass completion: 40-60%. ARPDAU: $0.15-$0.30."),
            ("Plan Live Ops Monetization", "Biweekly limited-time banners (rate-up heroes). Seasonal events with exclusive cosmetics. Double-drop weekends. Monthly card renewal incentives. All monetization changes via Live Ops remote config (no app-store resubmission)."),
        ],
        "best_practices": [
            "Never sell power — no 'instant Lv80' packs, no stat-boosting items",
            "Make the first IAP frictionless — $0.99 starter pack to convert first-time buyers",
            "Always show pull rates and pity counters (transparency builds trust)",
            "Exclude ads entirely — even optional ads undercut premium positioning",
            "Cap time-savers so F2P players catch up within 1 week",
            "Survey paying players about perceived value — don't just track revenue",
        ],
        "pitfalls": [
            "Aggressive monetization prompts in the first session (kills trust)",
            "Gacha without pity system (feels exploitative)",
            "Battle pass that's too grindy (completion rate <30% means it's too hard)",
            "Power creep that invalidates old purchases",
            "Multiple premium currencies that confuse players",
        ],
        "output": "A monetization design document with IAP catalog, battle pass structure, onboarding schedule, target metrics, and Live Ops monetization calendar.",
    },
]

for skill in skills:
    dir_path = os.path.join("/home/z/my-project/skills", skill["dir"])
    os.makedirs(dir_path, exist_ok=True)
    filepath = os.path.join(dir_path, "SKILL.md")
    
    content = f"""# {skill['name']}

## Metadata
- **Name**: {skill['dir']}
- **Description**: {skill['desc']}
- **Trigger Words**: {skill['triggers']}
- **Category**: {skill['category']}

## Overview

{skill['overview']}

## When to Use

{chr(10).join(f"- {w}" for w in skill['when'])}

## Workflow

"""
    for i, (step_name, step_desc) in enumerate(skill['steps'], 1):
        content += f"### Step {i}: {step_name}\n\n{step_desc}\n\n"
    
    content += f"""## Best Practices

{chr(10).join(f"- {b}" for b in skill['best_practices'])}

## Common Pitfalls

{chr(10).join(f"- {p}" for p in skill['pitfalls'])}

## Output Format

{skill['output']}

## Examples

### Example 1: Input
A game designer asks: "I need to balance my hero roster for soft launch."

### Example 1: Output
1. Establish baseline TTK targets: Common hero kills grunt in 3 hits, Legendary in 1.5 hits
2. Calculate DPS for each hero: DPS = damage * attack_speed
3. Verify rarity scaling: Legendary should be ~1.8x Common power, not 3x
4. Run 1000 simulations per squad composition
5. Flag heroes with >55% or <45% win rate
6. Document changes in a changelog with rationale

### Example 2: Input
"I want to add a new Legendary hero without power creep."

### Example 2: Output
1. Check existing Legendary baseline: avg HP 1250, avg damage 195
2. Design new hero within +/-5% of baseline stats
3. Give unique skill mechanic (not just higher numbers)
4. Test against current meta — should win ~50% of matchups
5. Set pullWeight to 6 (same as other Legendaries)
6. Document the hero's intended role and counter-matchups
"""
    
    with open(filepath, 'w') as f:
        f.write(content)
    print(f"  Created {skill['dir']}/SKILL.md ({len(content)} bytes)")

print(f"\nCreated {len(skills)} skill files")
