// POST /api/guilds/create
// Create a guild. Per Live Ops config, guilds_enabled flag must be true.
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  // Check Live Ops feature flag
  const configRes = await fetch(`${req.nextUrl.origin}/api/config`);
  const config = await configRes.json();
  if (!config.guilds_enabled && !config.feature_flags?.guild_dungeons_active) {
    return Response.json({
      error: "Guilds are not yet enabled. They activate as the first post-launch content drop.",
      enabled_at: "Sprint 12 (post global launch)",
    }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const { name, tag, description } = body;
  if (!name || !tag) return Response.json({ error: "Missing name or tag" }, { status: 400 });
  if (name.length > 30) return Response.json({ error: "Name too long (max 30)" }, { status: 400 });
  if (tag.length > 5) return Response.json({ error: "Tag too long (max 5)" }, { status: 400 });

  // Check if player is already in a guild
  const existing = await db.guildMember.findUnique({ where: { playerId: player.id } });
  if (existing) return Response.json({ error: "Already in a guild" }, { status: 400 });

  // Check name/tag uniqueness
  const nameTaken = await db.guild.findUnique({ where: { name } });
  if (nameTaken) return Response.json({ error: "Guild name already taken" }, { status: 400 });
  const tagTaken = await db.guild.findUnique({ where: { tag } });
  if (tagTaken) return Response.json({ error: "Guild tag already taken" }, { status: 400 });

  // Create guild + add creator as leader
  const guild = await db.$transaction([
    db.guild.create({
      data: {
        name,
        tag,
        description: description || "",
        leaderId: player.id,
      },
    }),
    db.guildMember.create({
      data: {
        playerId: player.id,
        guildId: (await db.guild.findUnique({ where: { name } }))!.id,
        role: "leader",
      },
    }),
  ]);

  return Response.json({
    success: true,
    guild: guild[0],
    role: "leader",
  });
}

// GET /api/guilds/create — return player's current guild (if any)
export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const membership = await db.guildMember.findUnique({
    where: { playerId: player.id },
    include: { guild: { include: { members: { include: { player: { select: { username: true, level: true, rankedRating: true } } } } } } },
  });

  if (!membership) {
    return Response.json({ in_guild: false });
  }

  return Response.json({
    in_guild: true,
    guild: {
      id: membership.guild.id,
      name: membership.guild.name,
      tag: membership.guild.tag,
      description: membership.guild.description,
      role: membership.role,
      member_count: membership.guild.members.length,
      members: membership.guild.members.map((m) => ({
        username: m.player.username,
        level: m.player.level,
        rating: m.player.rankedRating,
        role: m.role,
      })),
    },
  });
}
