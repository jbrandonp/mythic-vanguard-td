"use client";
import { useGameStore } from "@/lib/store";
import { useState, useEffect } from "react";
import { BackButton } from "@/components/game/BackButton";

export function GuildScreen() {
  const token = useGameStore((s) => s.token);
  const player = useGameStore((s) => s.player);
  const showToast = useGameStore((s) => s.showToast);
  const [guild, setGuild] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [guildName, setGuildName] = useState("");
  const [guildTag, setGuildTag] = useState("");

  const load = async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/guilds/create", { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setGuild(data.in_guild ? data.guild : null);
    } catch {
      setGuild(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [token]);

  const createGuild = async () => {
    if (!guildName || !guildTag) {
      showToast("Enter guild name and tag", "error");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/guilds/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: guildName, tag: guildTag }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Guild created!", "success");
        load();
      } else {
        showToast(data.error || "Failed to create guild", "error");
      }
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div className="flex-1 flex items-center justify-center">Loading...</div>;
  if (!player) return null;

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 to-slate-900" />
      <div className="relative z-10 max-w-3xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div>
          <h1 className="text-2xl font-black">Guilds</h1>
          <p className="text-xs text-slate-400 mt-1">Create or join a guild. Guild Dungeons activate as post-launch content.</p>
        </div>

        {guild ? (
          // In a guild
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-amber-900/40 to-purple-900/40 border border-amber-500/40 p-5">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-500 to-purple-700 flex items-center justify-center text-2xl font-bold">
                  {guild.tag}
                </div>
                <div>
                  <h2 className="text-xl font-bold">{guild.name}</h2>
                  <div className="text-xs text-slate-400">{guild.member_count} members · You are {guild.role}</div>
                </div>
              </div>
              {guild.description && <p className="text-sm text-slate-300 mt-3">{guild.description}</p>}
            </div>

            {/* Members */}
            <div>
              <h3 className="text-sm font-bold mb-2">Members ({guild.members.length})</h3>
              <div className="space-y-1">
                {guild.members.map((m: any, i: number) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-slate-900/60 border border-slate-700/50 p-2">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-amber-500 to-purple-700 flex items-center justify-center text-xs font-bold">
                        {m.username.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-semibold">{m.username}</div>
                        <div className="text-[10px] text-slate-500">Lv {m.level} · {m.rating} CR</div>
                      </div>
                    </div>
                    <div className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${m.role === "leader" ? "bg-amber-500/20 text-amber-400" : m.role === "officer" ? "bg-purple-500/20 text-purple-400" : "bg-slate-700 text-slate-400"}`}>
                      {m.role}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Guild Dungeon (locked) */}
            <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4 text-center">
              <div className="text-3xl mb-2">🏰</div>
              <h3 className="font-bold text-sm">Guild Dungeons</h3>
              <p className="text-xs text-slate-400 mt-1">Co-op boss raid — activates as first post-launch content drop.</p>
              <div className="mt-2 px-3 py-1 rounded-full bg-slate-800 text-[10px] text-slate-500 inline-block">🔒 Coming Soon</div>
            </div>
          </div>
        ) : (
          // Not in a guild
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-900/80 border border-slate-700/50 p-5">
              <h3 className="font-bold text-sm mb-3">Create a Guild</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Guild Name (max 30 chars)</label>
                  <input
                    type="text"
                    value={guildName}
                    onChange={(e) => setGuildName(e.target.value)}
                    maxLength={30}
                    placeholder="e.g., Wardens of Aethermoor"
                    className="w-full px-3 py-2.5 rounded-lg bg-slate-950/60 border border-slate-700 text-sm focus:outline-none focus:border-amber-500/60 min-h-[48px]"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Guild Tag (max 5 chars)</label>
                  <input
                    type="text"
                    value={guildTag}
                    onChange={(e) => setGuildTag(e.target.value.toUpperCase())}
                    maxLength={5}
                    placeholder="e.g., WARDN"
                    className="w-full px-3 py-2.5 rounded-lg bg-slate-950/60 border border-slate-700 text-sm focus:outline-none focus:border-amber-500/60 min-h-[48px]"
                  />
                </div>
                <button
                  onClick={createGuild}
                  disabled={creating || !guildName || !guildTag}
                  className="w-full min-h-[48px] px-4 py-3 rounded-lg bg-gradient-to-r from-amber-500 to-purple-600 text-white font-bold text-sm hover:from-amber-400 hover:to-purple-500 disabled:opacity-40 transition active:scale-95"
                >
                  {creating ? "Creating..." : "Create Guild"}
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4 text-xs text-slate-400">
              <p className="font-semibold text-amber-300 mb-1">Guild Benefits</p>
              <ul className="space-y-1 list-disc pl-4">
                <li>Co-op Guild Dungeon raids (post-launch)</li>
                <li>Guild-exclusive cosmetics and rewards</li>
                <li>Guild chat and community</li>
                <li>Guild leaderboard rankings</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
