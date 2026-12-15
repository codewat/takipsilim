"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ROLE_ORDER, ROLES } from "@/lib/game/roles";
import type { AfterlifeForm, RoleId } from "@/lib/game/types";
import {
  getOrCreatePlayerId,
  getSavedPlayerName,
  getSocket,
  savePlayerName,
} from "@/lib/socket";
import { AfterlifeCard, RoleCard } from "@/components/RoleCard";
import { RoleEncyclopediaModal } from "@/components/RoleEncyclopediaModal";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Eye,
  FlaskConical,
  Moon,
  QrCode,
  Sparkles,
  Users,
  X,
} from "lucide-react";

const HERO_CARDS = [
  "tikbalang",
  "albularyo",
  "manananggal",
  "babaylan",
  "marites",
] as const;

export default function HomePage() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [soloPlayerCount, setSoloPlayerCount] = useState(7);
  const [showSoloAdvanced, setShowSoloAdvanced] = useState(false);
  const [soloModMode, setSoloModMode] = useState(false);
  const [soloForcedRole, setSoloForcedRole] = useState<RoleId | "">("");
  const [soloModPeek, setSoloModPeek] = useState(false);
  const [busyMode, setBusyMode] = useState<"solo" | "host" | "join" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [inspectedCard, setInspectedCard] = useState<
    { kind: "role"; id: RoleId } | { kind: "afterlife"; id: AfterlifeForm } | null
  >(null);
  const nicknameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPlayerName(getSavedPlayerName());
    const socket = getSocket();
    setSocketConnected(socket.connected);
    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  const ensureName = (): string | null => {
    const trimmed = playerName.trim();
    if (!trimmed) {
      setError("Please enter your Barrio Nickname first!");
      if (nicknameInputRef.current) {
        nicknameInputRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        setTimeout(() => nicknameInputRef.current?.focus(), 250);
      }
      return null;
    }
    savePlayerName(trimmed);
    setError(null);
    return trimmed;
  };

  const handleSoloPlay = () => {
    const name = ensureName();
    if (!name) return;
    setBusyMode("solo");
    const socket = getSocket();
    const playerId = getOrCreatePlayerId();

    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      setBusyMode(null);
      setError(
        "Server took too long to respond (if hosted on Render free tier, wait 20–30s while it wakes up and tap again!)."
      );
    }, 15000);

    socket.emit(
      "room:create",
      {
        playerName: name,
        playerId,
        autoBotCount: soloPlayerCount - 1,
        autoStart: true,
        modMode: soloModMode,
        hostForcedRole: soloModMode && soloForcedRole ? soloForcedRole : null,
        modPeekAllRoles: soloModMode ? soloModPeek : false,
      },
      (res: { ok: boolean; roomCode?: string; error?: string }) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (res.ok && res.roomCode) {
          router.push(`/room/${res.roomCode}`);
        } else {
          setBusyMode(null);
          setError(res.error ?? "Failed to start solo match.");
        }
      }
    );
  };

  const handleCreateRoom = () => {
    const name = ensureName();
    if (!name) return;
    setBusyMode("host");
    const socket = getSocket();
    const playerId = getOrCreatePlayerId();

    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      setBusyMode(null);
      setError(
        "Could not connect to game server in time. Check your internet connection or refresh and try again!"
      );
    }, 15000);

    socket.emit(
      "room:create",
      { playerName: name, playerId },
      (res: { ok: boolean; roomCode?: string; error?: string }) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (res.ok && res.roomCode) {
          router.push(`/room/${res.roomCode}`);
        } else {
          setBusyMode(null);
          setError(res.error ?? "Failed to create room.");
        }
      }
    );
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const name = ensureName();
    if (!name) return;
    const code = roomCode.trim().toUpperCase();
    if (code.length < 3) {
      setError("Enter a valid 4-character Room Code.");
      return;
    }
    setBusyMode("join");
    router.push(`/room/${code}`);
  };

  return (
    <div className="min-h-screen twilight-bg">
      {/* Navbar */}
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2">
          <Moon className="h-5 w-5 text-lantern-400" />
          <span className="font-display text-lg font-extrabold tracking-[0.22em] text-lantern-300">
            TAKIPSILIM
          </span>
        </div>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-lantern-400/35 bg-lantern-400/10 px-3.5 py-2 text-xs font-bold text-lantern-300 transition hover:bg-lantern-400/20"
        >
          <BookOpen className="h-4 w-4" />
          How to Play
        </button>
      </nav>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-2 sm:px-6 sm:pt-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-lantern-400/30 bg-lantern-400/10 px-3.5 py-1 text-[11px] font-semibold text-lantern-300">
            <Sparkles className="h-3.5 w-3.5" />
            Philippine Folklore Mafia &bull; Multi-Device + Smart AI Bots
          </div>

          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-wide text-white sm:text-5xl">
            Survive the Night in{" "}
            <span className="bg-gradient-to-r from-lantern-300 via-amber-400 to-rose-400 bg-clip-text text-transparent">
              Barangay Takipsilim
            </span>
          </h1>

          <p className="mx-auto mt-2.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            Outsmart the <strong className="text-rose-300">Manananggal</strong>,
            purify Enkanto as the{" "}
            <strong className="text-emerald-300">Babaylan</strong>, peek secret
            cards as <strong className="text-lantern-300">Marites</strong>, and
            never vote out the{" "}
            <strong className="text-purple-300">Tikbalang</strong>!
          </p>
        </div>

        {/* Hero Tarot Card Fan */}
        <div className="mx-auto mt-5 flex max-w-4xl items-center justify-center gap-2 overflow-hidden py-2 sm:mt-7 sm:gap-4 sm:py-3">
          {HERO_CARDS.map((roleId, idx) => {
            const role = ROLES[roleId];
            const rotations = [
              "-rotate-6 translate-y-3 hidden sm:block",
              "-rotate-3 translate-y-1",
              "z-10 scale-105 shadow-2xl",
              "rotate-3 translate-y-1",
              "rotate-6 translate-y-3 hidden sm:block",
            ];
            return (
              <div
                key={roleId}
                onClick={() => setInspectedCard({ kind: "role", id: roleId })}
                className={`w-24 shrink-0 cursor-pointer transition-transform duration-300 hover:z-20 hover:scale-110 sm:w-32 ${rotations[idx]}`}
              >
                <div className="overflow-hidden rounded-xl border border-lantern-400/45 bg-twilight-900 tarot-frame">
                  <div className="relative aspect-[3/4]">
                    <img
                      src={role.image}
                      alt={role.name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-twilight-950 via-transparent to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-2 text-center">
                      <p className="font-display text-xs font-bold text-lantern-300 sm:text-sm">
                        {role.name}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Nickname + Play Mode Cards */}
        <div className="mx-auto mt-5 max-w-4xl space-y-4 sm:mt-7">
          {/* Nickname Bar */}
          <div className="rounded-2xl border border-lantern-400/30 bg-twilight-900/85 p-4 backdrop-blur-md sm:p-5">
            <label
              htmlFor="nickname-input"
              className="block text-xs font-bold uppercase tracking-[0.2em] text-lantern-400"
            >
              Step 1 — Enter Your Barrio Nickname
            </label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                ref={nicknameInputRef}
                id="nickname-input"
                type="text"
                value={playerName}
                onChange={(e) => {
                  setPlayerName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. Kuya Nino, Ate Maya, Kapitan..."
                maxLength={20}
                className={`flex-1 rounded-xl border bg-twilight-950 px-4 py-3 text-base font-semibold text-white placeholder-slate-500 outline-none transition ${
                  error && !playerName.trim()
                    ? "border-rose-400 ring-2 ring-rose-500/40"
                    : "border-white/15 focus:border-lantern-400"
                }`}
              />
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <span
                  className={`h-2 w-2 rounded-full ${
                    socketConnected ? "bg-emerald-400" : "bg-amber-400 animate-pulse"
                  }`}
                />
                {socketConnected
                  ? "Connected — ready on mobile & desktop!"
                  : "Connecting to barrio server..."}
              </span>
            </div>
            {error && (
              <p className="mt-2.5 text-xs font-semibold text-rose-300">{error}</p>
            )}
          </div>

          {/* 3 Play Modes */}
          <div className="grid gap-4 md:grid-cols-3">
            {/* Mode 1: Solo vs AI */}
            <div className="flex flex-col justify-between rounded-2xl border border-mystic-400/35 bg-twilight-900/85 p-5 backdrop-blur-md">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-mystic-500/20 text-mystic-400">
                  <Bot className="h-5 w-5" />
                </div>
                <h2 className="mt-3 font-display text-lg font-bold text-white">
                  Solo vs AI Bots
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Jump straight into a match with witty Filipino AI bots who deduce
                  clues, bluff, and argue in chat!
                </p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Total Players:</span>
                    <span className="font-bold text-lantern-300">
                      {soloPlayerCount} ({soloPlayerCount - 1} AI Bots)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={12}
                    value={soloPlayerCount}
                    onChange={(e) => setSoloPlayerCount(Number(e.target.value))}
                    className="mt-1.5 w-full accent-mystic-400"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>5 (Quick)</span>
                    <span>7 (Classic)</span>
                    <span>9+ (All Roles)</span>
                  </div>
                </div>

                {/* Collapsible Solo Mod / Test Mode */}
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setShowSoloAdvanced((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-purple-300/90 transition hover:text-purple-200"
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    {showSoloAdvanced ? "Hide Mod / Test Options" : "Mod / Test Options"}
                    {soloModMode && (
                      <span className="rounded-full bg-purple-500/25 px-1.5 py-0.5 text-[9px] font-bold uppercase text-purple-200">
                        On
                      </span>
                    )}
                  </button>

                  {showSoloAdvanced && (
                    <div className="mt-2 rounded-xl border border-purple-400/25 bg-twilight-950/65 p-3">
                      <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-purple-200">
                        <span>Enable Mod / Test Mode</span>
                        <input
                          type="checkbox"
                          checked={soloModMode}
                          onChange={(e) => setSoloModMode(e.target.checked)}
                          className="h-4 w-4 accent-purple-400"
                        />
                      </label>

                      {soloModMode && (
                        <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
                          <div>
                            <label
                              htmlFor="solo-role-select"
                              className="block text-[10px] font-bold uppercase tracking-wider text-slate-400"
                            >
                              Play As Character
                            </label>
                            <select
                              id="solo-role-select"
                              value={soloForcedRole}
                              onChange={(e) =>
                                setSoloForcedRole(e.target.value as RoleId | "")
                              }
                              className="mt-1 w-full rounded-lg border border-white/15 bg-twilight-900 px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-purple-400"
                            >
                              <option value="">Random Role</option>
                              {ROLE_ORDER.map((roleId) => (
                                <option key={roleId} value={roleId}>
                                  {ROLES[roleId].name} (
                                  {ROLES[roleId].faction === "monsters"
                                    ? "Monster"
                                    : ROLES[roleId].faction === "neutral"
                                      ? "Neutral"
                                      : "Barrio"}
                                  )
                                </option>
                              ))}
                            </select>
                          </div>

                          <label className="flex cursor-pointer items-center justify-between gap-2 text-[11px] text-purple-200">
                            <span className="inline-flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              Mod Peek (See All Roles)
                            </span>
                            <input
                              type="checkbox"
                              checked={soloModPeek}
                              onChange={(e) => setSoloModPeek(e.target.checked)}
                              className="h-3.5 w-3.5 accent-purple-400"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={busyMode !== null}
                onClick={handleSoloPlay}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-mystic-500 to-emerald-400 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-twilight-950 transition hover:brightness-110 disabled:opacity-50"
              >
                {busyMode === "solo" ? "Summoning Bots..." : "Play Solo Now"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Mode 2: Host Multi-Device Party */}
            <div className="flex flex-col justify-between rounded-2xl border border-lantern-400/40 bg-twilight-900/85 p-5 backdrop-blur-md">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-lantern-400/20 text-lantern-300">
                  <QrCode className="h-5 w-5" />
                </div>
                <h2 className="mt-3 font-display text-lg font-bold text-white">
                  Host Multi-Device Room
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Create a room with a shareable Room Code &amp; QR code. Play with
                  friends on their phones—and add AI bots to fill extra seats!
                </p>
                <ul className="mt-3 space-y-1 text-[11px] text-slate-400">
                  <li>&bull; Auto-Moderator (no human GM needed)</li>
                  <li>&bull; Mix real friends + Smart AI bots</li>
                  <li>&bull; Custom timers &amp; Barrio Events</li>
                </ul>
              </div>

              <button
                type="button"
                disabled={busyMode !== null}
                onClick={handleCreateRoom}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-lantern-500 via-lantern-400 to-amber-300 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-twilight-950 transition hover:brightness-110 disabled:opacity-50"
              >
                {busyMode === "host" ? "Opening Barrio..." : "Create Party Room"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Mode 3: Join Room */}
            <form
              onSubmit={handleJoinRoom}
              className="flex flex-col justify-between rounded-2xl border border-rose-500/35 bg-twilight-900/85 p-5 backdrop-blur-md"
            >
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
                  <Users className="h-5 w-5" />
                </div>
                <h2 className="mt-3 font-display text-lg font-bold text-white">
                  Join a Room
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Got a 4-letter Room Code from the host? Type it below and join the
                  barrio instantly.
                </p>

                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="ROOM CODE (e.g. KUBO)"
                  maxLength={6}
                  className="mt-4 w-full rounded-xl border border-white/15 bg-twilight-950 px-4 py-2.5 text-center font-display text-lg font-bold uppercase tracking-[0.25em] text-lantern-300 placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-slate-500 outline-none focus:border-rose-400"
                />
              </div>

              <button
                type="submit"
                disabled={busyMode !== null}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/25 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-rose-100 transition hover:bg-rose-500/35 disabled:opacity-50"
              >
                {busyMode === "join" ? "Entering..." : "Join Barrio"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Full 12-Card Gallery (10 Playable Roles + 2 Afterlife Spirits) */}
        <div className="mt-12">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-lantern-400">
              12 Illustrated Philippine Folklore Cards
            </p>
            <h2 className="font-display text-2xl font-bold text-white">
              Meet the Creatures, Defenders &amp; Spirits
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Tap any card to view its abilities and role details.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {ROLE_ORDER.map((roleId) => (
              <button
                key={roleId}
                type="button"
                onClick={() => setInspectedCard({ kind: "role", id: roleId })}
                className="text-left focus:outline-none"
              >
                <RoleCard roleId={roleId} compact />
              </button>
            ))}
            {(["guardian_angel", "white_lady"] as const).map((formId) => (
              <button
                key={formId}
                type="button"
                onClick={() => setInspectedCard({ kind: "afterlife", id: formId })}
                className="text-left focus:outline-none"
              >
                <AfterlifeCard formId={formId} compact />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Pure Game Instructions Modal */}
      <RoleEncyclopediaModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        instructionsOnly
      />

      {/* Character / Afterlife Spirit Detail Modal (opens on clicking any card) */}
      {inspectedCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setInspectedCard(null)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setInspectedCard(null)}
              className="absolute right-2.5 top-2.5 z-20 rounded-full border border-white/20 bg-twilight-950/90 p-2 text-white shadow-lg transition hover:bg-twilight-800"
              aria-label="Close character info"
            >
              <X className="h-4 w-4" />
            </button>
            {inspectedCard.kind === "role" ? (
              <RoleCard roleId={inspectedCard.id} />
            ) : (
              <AfterlifeCard formId={inspectedCard.id} />
            )}
          </div>
        </div>
      )}

      {/* Sticky mobile-friendly error toast so errors are ALWAYS visible even when scrolled */}
      {error && (
        <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl border border-rose-400/60 bg-rose-950/95 px-4 py-3 text-center text-xs font-bold text-rose-100 shadow-2xl backdrop-blur-md">
          {error}
        </div>
      )}
    </div>
  );
}
