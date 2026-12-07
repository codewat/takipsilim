"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EVENT_INFO } from "@/lib/game/narration";
import { AFTERLIFE_FORMS, isMonsterRole, ROLES } from "@/lib/game/roles";
import type {
  AfterlifeForm,
  ClientGameState,
  NightActionPayload,
} from "@/lib/game/types";
import {
  isSfxMuted,
  playDawnSfx,
  playNightfallSfx,
  playVictorySfx,
  playVoteSfx,
  setSfxMuted,
} from "@/lib/sfx";
import { RoleCard } from "./RoleCard";
import {
  BookOpen,
  Bot,
  Check,
  Clock,
  Crown,
  Flame,
  Gavel,
  Ghost,
  LogOut,
  MessageSquare,
  Moon,
  RotateCcw,
  ScrollText,
  Send,
  SkipForward,
  Skull,
  Sparkles,
  Sun,
  TimerOff,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";

interface GameBoardProps {
  state: ClientGameState;
  onReady: () => void;
  onNightAction: (action: NightActionPayload) => void;
  onVote: (targetId: string) => void;
  onTanodRevenge: (targetId: string | null) => void;
  onChooseAfterlife: (form: AfterlifeForm) => void;
  onHostAdvance: () => void;
  onSendChat: (text: string, channel: "public" | "monsters") => void;
  onReturnLobby: () => void;
  onLeaveRoom: () => void;
  onOpenGuide: () => void;
  errorMsg: string | null;
}

function useCountdown(endsAt: number | null): number {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!endsAt) {
      setRemaining(0);
      return;
    }
    const update = () => {
      setRemaining(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    };
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [endsAt]);
  return remaining;
}

export function GameBoard({
  state,
  onReady,
  onNightAction,
  onVote,
  onTanodRevenge,
  onChooseAfterlife,
  onHostAdvance,
  onSendChat,
  onReturnLobby,
  onLeaveRoom,
  onOpenGuide,
  errorMsg,
}: GameBoardProps) {
  const secondsLeft = useCountdown(state.phaseEndsAt);
  const [muted, setMuted] = useState(false);
  const [showMyCard, setShowMyCard] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [sigbinMode, setSigbinMode] = useState<"block" | "kill">("block");
  const [maritesMode, setMaritesMode] = useState<"player" | "center">("player");
  const [pickedCenterCards, setPickedCenterCards] = useState<number[]>([]);
  const [angelSkill, setAngelSkill] = useState<
    "angel_shield" | "angel_ward" | "angel_omen"
  >("angel_shield");
  const [ladySkill, setLadySkill] = useState<
    "lady_haunt" | "lady_fog" | "lady_chill"
  >("lady_haunt");
  const prevPhaseRef = useRef(state.phase);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const selfPlayer = state.players.find((p) => p.id === state.selfId);
  const isHost = Boolean(selfPlayer?.isHost);
  const selfRoleDef = state.selfRole ? ROLES[state.selfRole] : null;
  const selfIsMonster = isMonsterRole(state.selfRole);

  // Play subtle phase SFX on phase transitions
  useEffect(() => {
    if (prevPhaseRef.current !== state.phase) {
      if (state.phase === "night") {
        playNightfallSfx();
      } else if (state.phase === "dawn") {
        playDawnSfx();
      } else if (state.phase === "day_vote") {
        playVoteSfx();
      } else if (state.phase === "game_over") {
        playVictorySfx();
      }
      prevPhaseRef.current = state.phase;
    }
  }, [state.phase]);

  // Auto-scroll chat
  const activeMessages = state.publicMessages;
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length]);

  // Reset Marites local center-card selection on new Night
  useEffect(() => {
    if (state.phase === "night") {
      setPickedCenterCards(
        state.selfNightCenterIndices ? [...state.selfNightCenterIndices] : []
      );
    }
  }, [state.phase, state.dayNumber, state.selfNightCenterIndices]);

  // Auto-default Sigbin mode: forced to Sabotage (block) when hungover, or Hunt (kill) if last Enkanto standing
  useEffect(() => {
    if (state.selfRole === "sigbin") {
      if (state.monstersHungover) {
        setSigbinMode("block");
      } else if (state.aliveMonsterCount === 1 && !state.selfNightSubmitted) {
        setSigbinMode("kill");
      }
    }
  }, [
    state.selfRole,
    state.monstersHungover,
    state.aliveMonsterCount,
    state.selfNightSubmitted,
    state.dayNumber,
  ]);

  // Auto-select available afterlife skill if one was used
  useEffect(() => {
    if (state.selfAfterlifeForm === "guardian_angel") {
      if (angelSkill === "angel_shield" && state.selfAngelShieldUsed) {
        setAngelSkill(state.selfAngelWardUsed ? "angel_omen" : "angel_ward");
      } else if (angelSkill === "angel_ward" && state.selfAngelWardUsed) {
        setAngelSkill("angel_omen");
      }
    } else if (state.selfAfterlifeForm === "white_lady") {
      if (ladySkill === "lady_haunt" && state.selfLadyHauntUsed) {
        setLadySkill(state.selfLadyFogUsed ? "lady_chill" : "lady_fog");
      } else if (ladySkill === "lady_fog" && state.selfLadyFogUsed) {
        setLadySkill("lady_chill");
      }
    }
  }, [
    state.selfAfterlifeForm,
    state.selfAngelShieldUsed,
    state.selfAngelWardUsed,
    state.selfLadyHauntUsed,
    state.selfLadyFogUsed,
    angelSkill,
    ladySkill,
  ]);

  // Sync mute state
  const toggleMute = () => {
    const next = !isSfxMuted();
    setSfxMuted(next);
    setMuted(next);
  };

  const voteCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const targetId of Object.values(state.dayVotes)) {
      map[targetId] = (map[targetId] ?? 0) + 1;
    }
    return map;
  }, [state.dayVotes]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput, "public");
    setChatInput("");
  };

  const canSendInCurrentTab = useMemo(() => {
    if (state.phase === "game_over") return true;
    if (state.phase === "day_discussion" || state.phase === "day_vote") {
      return state.selfAlive;
    }
    return false;
  }, [state.selfAlive, state.phase]);

  // Helper for night action buttons
  const handleSelectNightTarget = (targetId: string) => {
    if (!state.selfRole || !state.selfAlive) return;
    switch (state.selfRole) {
      case "manananggal":
      case "tiktik":
        onNightAction({ actionType: "kill", targetId });
        break;
      case "sigbin":
        onNightAction({ actionType: sigbinMode, targetId });
        break;
      case "babaylan":
        onNightAction({ actionType: "purify", targetId });
        break;
      case "albularyo":
        onNightAction({ actionType: "protect", targetId });
        break;
      case "marites":
        onNightAction({ actionType: "peek_player", targetId });
        break;
      case "mangkukulam":
        onNightAction({ actionType: "convert", targetId });
        break;
      default:
        break;
    }
  };

  const handleToggleCenterCard = (idx: number) => {
    if (state.selfRole !== "marites" || !state.selfAlive) return;
    setPickedCenterCards((prev) => {
      let next: number[];
      if (prev.includes(idx)) {
        next = prev.filter((i) => i !== idx);
      } else if (prev.length >= 2) {
        next = [prev[1], idx];
      } else {
        next = [...prev, idx];
      }
      if (next.length === 2) {
        const sorted = [...next].sort((a, b) => a - b) as [number, number];
        onNightAction({
          actionType: "peek_center",
          targetId: null,
          centerIndices: sorted,
        });
      }
      return next;
    });
  };

  const phaseMeta = useMemo(() => {
    switch (state.phase) {
      case "role_reveal":
        return {
          label: "Secret Identity",
          icon: Sparkles,
          tone: "border-lantern-400/40 bg-lantern-400/15 text-lantern-300",
        };
      case "night":
        return {
          label: `Night ${state.dayNumber}`,
          icon: Moon,
          tone: "border-indigo-400/40 bg-indigo-500/20 text-indigo-200",
        };
      case "dawn":
        return {
          label: `Dawn — Day ${state.dayNumber}`,
          icon: Sun,
          tone: "border-amber-400/40 bg-amber-500/20 text-amber-200",
        };
      case "tanod_revenge":
        return {
          label: "Tanod Last Stand!",
          icon: Zap,
          tone: "border-rose-400/50 bg-rose-500/25 text-rose-200",
        };
      case "day_discussion":
        return {
          label: `Town Hall — Day ${state.dayNumber}`,
          icon: MessageSquare,
          tone: "border-mystic-400/40 bg-mystic-500/20 text-emerald-200",
        };
      case "day_vote":
        return {
          label: `Barrio Trial — Day ${state.dayNumber}`,
          icon: Gavel,
          tone: "border-rose-400/45 bg-rose-500/20 text-rose-200",
        };
      case "game_over":
        return {
          label: "Match Over",
          icon: Trophy,
          tone: "border-lantern-400/50 bg-lantern-400/20 text-lantern-300",
        };
      default:
        return {
          label: "Lobby",
          icon: Moon,
          tone: "border-white/20 bg-white/10 text-white",
        };
    }
  }, [state.phase, state.dayNumber]);

  const PhaseIcon = phaseMeta.icon;
  const bgClass =
    state.phase === "night"
      ? "night-bg"
      : state.phase === "dawn"
        ? "dawn-bg"
        : "twilight-bg";

  const alivePlayers = state.players.filter((p) => p.alive);
  const deadPlayers = state.players.filter((p) => !p.alive);

  return (
    <div className={`min-h-screen ${bgClass} transition-colors duration-700`}>
      {/* Sticky Top HUD */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-twilight-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-base font-extrabold tracking-widest text-lantern-300 sm:text-lg">
              TAKIPSILIM
            </span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-xs text-slate-300">
              {state.roomCode}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold ${phaseMeta.tone}`}
            >
              <PhaseIcon className="h-3.5 w-3.5" />
              {phaseMeta.label}
            </span>
            {state.phaseEndsAt && secondsLeft > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-twilight-900 px-2.5 py-0.5 font-mono text-xs font-bold text-lantern-300">
                <Clock className="h-3.5 w-3.5" />
                {secondsLeft}s
              </span>
            ) : (
              state.settings.noTimerHostControl &&
              state.phase !== "game_over" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-lantern-400/35 bg-lantern-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lantern-300">
                  <TimerOff className="h-3 w-3" />
                  Host Control
                </span>
              )
            )}
            {isHost && state.settings.modMode && state.settings.modPeekAllRoles && (
              <span className="rounded-full border border-purple-400/50 bg-purple-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-200">
                Mod Peek
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {selfRoleDef && (
              <button
                type="button"
                onClick={() => setShowMyCard(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-lantern-400/40 bg-lantern-400/15 px-3 py-1.5 text-xs font-bold text-lantern-300 transition hover:bg-lantern-400/25"
              >
                <img
                  src={selfRoleDef.image}
                  alt={selfRoleDef.name}
                  className="h-4 w-4 rounded-full object-cover"
                />
                <span className="hidden sm:inline">{selfRoleDef.name}</span>
                <span className="sm:hidden">My Card</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenGuide}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
              title="Creature Field Guide"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
              title={muted ? "Unmute SFX" : "Mute SFX"}
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-rose-300" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-200"
              title="Leave Room"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-5 sm:py-6">
        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs font-medium text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* HOST PHASE CONTROL BAR (when No Timer / Host Control is enabled) */}
        {isHost &&
          state.settings.noTimerHostControl &&
          state.phase !== "game_over" && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lantern-400/45 bg-gradient-to-r from-lantern-500/15 via-twilight-900/90 to-twilight-900/90 px-4 py-3 shadow-lg">
              <div className="flex items-center gap-2.5 text-xs">
                <Crown className="h-4 w-4 shrink-0 text-lantern-400" />
                <div>
                  <p className="font-bold uppercase tracking-wider text-lantern-300">
                    Host Phase Control (No Timer)
                  </p>
                  <p className="text-slate-300">
                    {state.phase === "role_reveal" &&
                      "Wait until everyone has peeked at their secret card, then start Night 1."}
                    {state.phase === "night" &&
                      `Night Actions Submitted: ${state.nightSubmittedCount} / ${state.nightExpectedCount}`}
                    {state.phase === "dawn" &&
                      "Read the Morning Gazette aloud, then advance when ready."}
                    {state.phase === "tanod_revenge" &&
                      "Waiting for the Barangay Tanod's buntot pagi pick (or skip)."}
                    {state.phase === "day_discussion" &&
                      "Discuss freely in person! Open voting whenever the barrio is ready."}
                    {state.phase === "day_vote" &&
                      `Votes Cast: ${state.voteSubmittedCount} / ${state.voteExpectedCount}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onHostAdvance}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-lantern-500 to-lantern-300 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-twilight-950 shadow transition hover:brightness-110"
              >
                <SkipForward className="h-4 w-4" />
                {state.phase === "role_reveal" && "Start Night 1"}
                {state.phase === "night" && "End Night → Dawn"}
                {state.phase === "dawn" && "Continue → Town Hall"}
                {state.phase === "tanod_revenge" && "Skip Last Stand"}
                {state.phase === "day_discussion" && "Open Voting"}
                {state.phase === "day_vote" && "Tally Votes & Resolve"}
              </button>
            </div>
          )}

        {/* Latest System Announcement Banner (shown when Chat is OFF so No-Chat rooms never miss outcomes!) */}
        {!state.settings.enableChat &&
          state.phase !== "role_reveal" &&
          state.phase !== "game_over" &&
          (() => {
            const latestSys = [...state.publicMessages]
              .reverse()
              .find((m) => m.senderId === "system");
            if (!latestSys) return null;
            return (
              <div className="mb-4 rounded-xl border border-lantern-400/25 bg-twilight-900/80 px-4 py-2.5 text-xs text-lantern-200">
                <span className="mr-2 font-bold uppercase tracking-wider text-lantern-400">
                  Narrator:
                </span>
                {latestSys.text}
              </div>
            );
          })()}

        {/* Special Barrio Event Banner */}
        {state.currentEvent !== "calm" &&
          (state.phase === "night" || state.phase === "dawn") && (
            <div className="mb-4 flex items-center gap-3 rounded-xl border border-lantern-400/35 bg-lantern-500/10 px-4 py-2.5 text-xs text-lantern-200">
              <Sparkles className="h-4 w-4 shrink-0 text-lantern-400" />
              <div>
                <strong className="uppercase tracking-wider text-lantern-300">
                  {EVENT_INFO[state.currentEvent].name}:
                </strong>{" "}
                {EVENT_INFO[state.currentEvent].desc}
              </div>
            </div>
          )}

        {/* ROLE REVEAL FULL FOCUS */}
        {state.phase === "role_reveal" && state.selfRole && (
          <div className="mx-auto max-w-xl space-y-5 py-2 text-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-lantern-400">
                Keep Your Screen Secret
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Your Role in Barangay Takipsilim
              </h2>
            </div>

            <RoleCard roleId={state.selfRole} />

            {selfIsMonster && state.aliveMonsterCount !== null && (
              <div className="rounded-xl border border-blood-500/45 bg-blood-600/15 p-3.5 text-xs text-rose-200">
                <p className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-rose-300">
                  <Flame className="h-3.5 w-3.5" />
                  Dark Sense: {state.aliveMonsterCount} Kampon ng Dilim Alive
                </p>
                <p className="mt-1 text-rose-100/90">
                  You do <strong>not</strong> know who the other Enkanto are! Watch
                  your Dark Sense count and Secret Clues Notebook for conversion or
                  purification tremors.
                </p>
              </div>
            )}

            {!state.settings.noTimerHostControl ? (
              <button
                type="button"
                onClick={onReady}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-lantern-500 to-lantern-300 px-7 py-3 text-sm font-extrabold uppercase tracking-wider text-twilight-950 shadow-lg transition hover:brightness-110"
              >
                <Check className="h-4 w-4" />
                {selfPlayer?.readyForNext
                  ? "Waiting for other players..."
                  : "I'm Ready — Enter Night 1"}
              </button>
            ) : (
              !isHost && (
                <p className="text-xs font-semibold text-lantern-300">
                  Waiting for the Host to start Night 1...
                </p>
              )
            )}
          </div>
        )}

        {/* GAME OVER FULL STAGE */}
        {state.phase === "game_over" && state.winner && (
          <div className="space-y-6">
            <div
              className={`rounded-2xl border p-6 text-center shadow-2xl ${
                state.winner.faction === "monsters"
                  ? "border-blood-500/50 bg-gradient-to-b from-blood-600/25 to-twilight-900/90"
                  : state.winner.faction === "tikbalang"
                    ? "border-purple-400/50 bg-gradient-to-b from-purple-600/25 to-twilight-900/90"
                    : "border-mystic-400/50 bg-gradient-to-b from-mystic-500/25 to-twilight-900/90"
              }`}
            >
              <Trophy className="mx-auto h-12 w-12 text-lantern-400" />
              <p className="mt-2 text-xs font-bold uppercase tracking-[0.28em] text-lantern-300">
                Final Outcome
              </p>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
                {state.winner.title}
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-200">
                {state.winner.subtitle}
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {isHost ? (
                  <button
                    type="button"
                    onClick={onReturnLobby}
                    className="inline-flex items-center gap-2 rounded-xl bg-lantern-400 px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-twilight-950 transition hover:bg-lantern-300"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again (Return to Lobby)
                  </button>
                ) : (
                  <span className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-300">
                    Waiting for Host to start another match...
                  </span>
                )}
              </div>
            </div>

            {/* 3 Center Cards Reveal (Game Over) */}
            {state.revealedCenterCards.length === 3 && (
              <div className="rounded-2xl border border-lantern-400/30 bg-twilight-900/80 p-5">
                <h3 className="mb-3 font-display text-lg font-bold text-lantern-300">
                  3 Center Cards Revealed (Unused in the Barrio)
                </h3>
                <div className="grid grid-cols-3 gap-3 max-w-xl">
                  {state.revealedCenterCards.map((roleId, idx) => (
                    <div key={idx} className="space-y-1">
                      {roleId && (
                        <RoleCard
                          roleId={roleId}
                          compact
                          subtitleOverride={`Center #${idx + 1}`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Full Cast Reveal */}
            <div className="rounded-2xl border border-white/10 bg-twilight-900/80 p-5">
              <h3 className="mb-4 font-display text-lg font-bold text-lantern-300">
                Full Cast Reveal
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {state.players.map((p) => {
                  const won = state.winner?.winnerIds.includes(p.id);
                  return (
                    <div key={p.id} className="space-y-1.5">
                      {p.revealedRole && (
                        <RoleCard
                          roleId={p.revealedRole}
                          compact
                          subtitleOverride={p.name}
                        />
                      )}
                      <div className="flex items-center justify-between px-1 text-[11px]">
                        <span className="truncate font-semibold text-white">
                          {p.name} {p.id === state.selfId ? "(You)" : ""}
                        </span>
                        <span
                          className={
                            won
                              ? "font-bold text-lantern-400"
                              : p.alive
                                ? "text-emerald-300"
                                : "text-slate-400"
                          }
                        >
                          {won ? "WINNER" : p.alive ? "Alive" : "Fallen"}
                        </span>
                      </div>
                      {p.afterlifeForm && (
                        <p
                          className={`px-1 text-[10px] font-semibold ${
                            p.afterlifeForm === "guardian_angel"
                              ? "text-amber-300"
                              : "text-cyan-300"
                          }`}
                        >
                          Afterlife:{" "}
                          {p.afterlifeForm === "guardian_angel"
                            ? "Guardian Angel"
                            : "White Lady"}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE MATCH LAYOUT (12-col centered when No Chat Mode is active) */}
        {state.phase !== "role_reveal" && state.phase !== "game_over" && (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* LEFT: Phase Stage + Players + Private Notebook */}
            <div
              className={`space-y-5 ${
                state.settings.enableChat
                  ? "lg:col-span-8"
                  : "lg:col-span-10 lg:col-start-2"
              }`}
            >
              {/* DARK SENSE STATUS FOR LIVING MONSTERS (count only, identities hidden!) */}
              {selfIsMonster &&
                state.selfAlive &&
                state.aliveMonsterCount !== null && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blood-500/40 bg-blood-600/15 px-4 py-3 text-xs text-rose-100">
                    <div className="flex items-center gap-2">
                      <Flame className="h-4 w-4 shrink-0 text-rose-400" />
                      <div>
                        <strong className="uppercase tracking-wider text-rose-300">
                          Dark Sense: {state.aliveMonsterCount} Enkanto Alive
                        </strong>
                        <p className="text-[11px] text-rose-200/80">
                          Fellow Enkanto identities are hidden — check your Clues
                          Notebook if someone gets converted or purified!
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              {/* DEAD SPECTATOR OR AFTERLIFE CHOICE */}
              {!state.selfAlive && state.phase !== "tanod_revenge" && (
                <>
                  {state.settings.enableAfterlife && !state.selfAfterlifeForm ? (
                    <div className="rounded-2xl border-2 border-lantern-400/45 bg-gradient-to-b from-twilight-800/95 to-twilight-950/95 p-5 shadow-2xl">
                      <div className="text-center">
                        <p className="text-xs font-bold uppercase tracking-[0.28em] text-lantern-400">
                          Your Body Fell — Your Spirit Awakens
                        </p>
                        <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
                          Choose Your Afterlife Path
                        </h2>
                        <p className="mt-1 text-xs text-slate-300">
                          Keep playing every night! Aid the living Barrio as a{" "}
                          <strong className="text-amber-300">Guardian Angel</strong>, or
                          help the Enkanto &amp; Monsters as a{" "}
                          <strong className="text-cyan-300">White Lady</strong>!
                        </p>
                      </div>

                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        {(["guardian_angel", "white_lady"] as const).map((formId) => {
                          const info = AFTERLIFE_FORMS[formId];
                          const isAngel = formId === "guardian_angel";
                          return (
                            <div
                              key={formId}
                              className={`flex flex-col justify-between overflow-hidden rounded-2xl border p-4 ${
                                isAngel
                                  ? "border-amber-400/45 bg-amber-500/10"
                                  : "border-cyan-400/40 bg-cyan-950/35"
                              }`}
                            >
                              <div>
                                <div className="flex items-start gap-3">
                                  <img
                                    src={info.image}
                                    alt={info.name}
                                    className="h-28 w-20 shrink-0 rounded-xl border border-lantern-400/50 object-cover shadow-lg"
                                  />
                                  <div className="min-w-0">
                                    <span
                                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                        isAngel
                                          ? "bg-amber-400/20 text-amber-200"
                                          : "bg-cyan-400/20 text-cyan-200"
                                      }`}
                                    >
                                      {info.allyLabel}
                                    </span>
                                    <h3 className="mt-1 font-display text-lg font-bold text-white">
                                      {info.name}
                                    </h3>
                                    <p className="text-[11px] text-slate-300">
                                      {info.shortDesc}
                                    </p>
                                  </div>
                                </div>

                                <ul className="mt-3 space-y-1.5 text-xs">
                                  {info.skills.map((s) => (
                                    <li
                                      key={s.id}
                                      className="rounded-lg border border-white/10 bg-twilight-950/70 px-2.5 py-1.5"
                                    >
                                      <span className="font-bold text-lantern-300">
                                        {s.name}
                                      </span>{" "}
                                      <span className="text-[10px] text-slate-400">
                                        ({s.uses})
                                      </span>
                                      <p className="text-[11px] text-slate-300">
                                        {s.desc}
                                      </p>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <button
                                type="button"
                                onClick={() => onChooseAfterlife(formId)}
                                className={`mt-4 w-full rounded-xl py-2.5 text-xs font-extrabold uppercase tracking-wider transition ${
                                  isAngel
                                    ? "bg-gradient-to-r from-amber-400 to-lantern-300 text-twilight-950 hover:brightness-110"
                                    : "bg-gradient-to-r from-cyan-400 to-indigo-400 text-twilight-950 hover:brightness-110"
                                }`}
                              >
                                {isAngel
                                  ? "Ascend as Guardian Angel"
                                  : "Awaken as White Lady"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-500/30 bg-slate-900/75 px-4 py-3 text-xs text-slate-300">
                      {state.selfAfterlifeForm ? (
                        <img
                          src={AFTERLIFE_FORMS[state.selfAfterlifeForm].image}
                          alt={AFTERLIFE_FORMS[state.selfAfterlifeForm].name}
                          className="h-11 w-9 shrink-0 rounded-lg border border-lantern-400/50 object-cover"
                        />
                      ) : (
                        <Ghost className="h-5 w-5 shrink-0 text-slate-400" />
                      )}
                      <div>
                        <strong className="text-white">
                          {state.selfAfterlifeForm
                            ? `Active Afterlife Spirit: ${AFTERLIFE_FORMS[state.selfAfterlifeForm].name} (${AFTERLIFE_FORMS[state.selfAfterlifeForm].allyLabel})`
                            : "You are now a Barrio Ghost."}
                        </strong>{" "}
                        {state.selfAfterlifeForm
                          ? "Watch the Day debate closely—your supernatural Night powers awaken every Nightfall!"
                          : "Watch the rest of the match unfold—just don't whisper spoilers to living friends!"}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* DAWN MORNING GAZETTE */}
              {state.phase === "dawn" && state.lastNightReport && (
                <div className="rounded-2xl border border-lantern-400/35 bg-twilight-900/90 p-5 shadow-xl">
                  <div className="flex items-center justify-between border-b border-lantern-400/20 pb-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-lantern-400">
                        Barangay Takipsilim Morning Gazette
                      </p>
                      <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                        Dawn of Day {state.lastNightReport.nightNumber}
                      </h2>
                    </div>
                    <Sun className="h-8 w-8 text-lantern-400" />
                  </div>

                  <p className="mt-4 text-base font-semibold leading-relaxed text-amber-100">
                    {state.lastNightReport.headline}
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {state.lastNightReport.subtext}
                  </p>

                  {state.lastNightReport.deaths.length > 0 && (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {state.lastNightReport.deaths.map((d) => (
                        <div
                          key={d.playerId}
                          className="flex items-center gap-3 rounded-xl border border-rose-500/35 bg-rose-950/35 p-3"
                        >
                          {d.role ? (
                            <img
                              src={ROLES[d.role].image}
                              alt={ROLES[d.role].name}
                              className="h-16 w-12 rounded-lg object-cover border border-lantern-400/40"
                            />
                          ) : (
                            <div className="flex h-16 w-12 items-center justify-center rounded-lg bg-twilight-950 text-rose-400">
                              <Skull className="h-6 w-6" />
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-white">{d.playerName}</p>
                            <p className="text-xs text-rose-300">
                              {d.role ? ROLES[d.role].name : "Role Hidden"}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {d.cause}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {!state.settings.noTimerHostControl && (
                    <div className="mt-5 flex justify-end">
                      <button
                        type="button"
                        onClick={onReady}
                        className="inline-flex items-center gap-2 rounded-xl bg-lantern-400 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-twilight-950 transition hover:bg-lantern-300"
                      >
                        <Check className="h-4 w-4" />
                        {selfPlayer?.readyForNext
                          ? "Waiting for others..."
                          : "Continue to Town Hall"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TANOD REVENGE LAST STAND */}
              {state.phase === "tanod_revenge" && (
                <div className="rounded-2xl border-2 border-amber-400/60 bg-gradient-to-b from-amber-500/20 to-twilight-900/95 p-5 shadow-2xl">
                  <div className="flex items-center gap-3">
                    <Zap className="h-7 w-7 text-amber-300" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300">
                        Barangay Tanod Last Stand
                      </p>
                      <h2 className="font-display text-xl font-bold text-white">
                        The Buntot Pagi Strikes Back!
                      </h2>
                    </div>
                  </div>

                  {state.pendingTanodId === state.selfId ? (
                    <div className="mt-4 space-y-3">
                      <p className="text-sm text-amber-100">
                        You were eliminated—but you never go down alone! Pick 1 living
                        suspect to drag down with your stingray-tail whip:
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {alivePlayers.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onTanodRevenge(p.id)}
                            className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-twilight-950/80 px-3.5 py-3 text-left text-sm font-bold text-white transition hover:border-rose-400 hover:bg-rose-500/20"
                          >
                            <span className="truncate">{p.name}</span>
                            <Zap className="h-4 w-4 shrink-0 text-amber-400" />
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => onTanodRevenge(null)}
                        className="text-xs text-slate-400 underline hover:text-white"
                      >
                        Mercy — spare everyone
                      </button>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-200">
                      Hold your breath! The fallen Barangay Tanod is choosing who to
                      take down with their buntot pagi...
                    </p>
                  )}
                </div>
              )}

              {/* AFTERLIFE NIGHT ACTION PANEL (Guardian Angel & White Lady) */}
              {state.phase === "night" &&
                !state.selfAlive &&
                state.settings.enableAfterlife &&
                state.selfAfterlifeForm && (
                  <div
                    className={`rounded-2xl border p-5 shadow-xl ${
                      state.selfAfterlifeForm === "guardian_angel"
                        ? "border-amber-400/45 bg-gradient-to-b from-amber-500/15 to-twilight-900/95"
                        : "border-cyan-400/45 bg-gradient-to-b from-cyan-500/15 to-twilight-900/95"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={AFTERLIFE_FORMS[state.selfAfterlifeForm].image}
                          alt={AFTERLIFE_FORMS[state.selfAfterlifeForm].name}
                          className="h-14 w-11 rounded-lg border border-lantern-400/50 object-cover"
                        />
                        <div>
                          <p
                            className={`text-xs font-bold uppercase tracking-[0.22em] ${
                              state.selfAfterlifeForm === "guardian_angel"
                                ? "text-amber-300"
                                : "text-cyan-300"
                            }`}
                          >
                            Night {state.dayNumber} Afterlife —{" "}
                            {AFTERLIFE_FORMS[state.selfAfterlifeForm].name}
                          </p>
                          <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                            {state.selfAfterlifeForm === "guardian_angel"
                              ? "Bless a Living Villager"
                              : "Haunt the Living Barrio"}
                          </h2>
                          <p className="mt-0.5 text-xs text-slate-300">
                            Choose a spirit power below, then pick a living player!
                          </p>
                        </div>
                      </div>
                      {state.selfNightSubmitted && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
                          <Check className="h-3.5 w-3.5" />
                          Spirit Power Locked
                        </span>
                      )}
                    </div>

                    {/* Skill Mode Buttons */}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {state.selfAfterlifeForm === "guardian_angel" ? (
                        <>
                          <button
                            type="button"
                            disabled={state.selfAngelShieldUsed}
                            onClick={() => setAngelSkill("angel_shield")}
                            className={`rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                              angelSkill === "angel_shield"
                                ? "border-amber-400 bg-amber-400/25 text-amber-100"
                                : "border-white/10 bg-white/5 text-slate-300"
                            }`}
                          >
                            Divine Shield{" "}
                            {state.selfAngelShieldUsed ? "• USED" : "• 1 Left"}
                          </button>
                          <button
                            type="button"
                            disabled={state.selfAngelWardUsed}
                            onClick={() => setAngelSkill("angel_ward")}
                            className={`rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                              angelSkill === "angel_ward"
                                ? "border-emerald-400 bg-emerald-500/25 text-emerald-100"
                                : "border-white/10 bg-white/5 text-slate-300"
                            }`}
                          >
                            Ward of Light{" "}
                            {state.selfAngelWardUsed ? "• USED" : "• 1 Left"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setAngelSkill("angel_omen")}
                            className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                              angelSkill === "angel_omen"
                                ? "border-lantern-400 bg-lantern-400/20 text-lantern-200"
                                : "border-white/10 bg-white/5 text-slate-300"
                            }`}
                          >
                            Angel&apos;s Whisper • Unlimited
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={state.selfLadyHauntUsed}
                            onClick={() => setLadySkill("lady_haunt")}
                            className={`rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                              ladySkill === "lady_haunt"
                                ? "border-rose-400 bg-rose-500/25 text-rose-100"
                                : "border-white/10 bg-white/5 text-slate-300"
                            }`}
                          >
                            Balete Haunt (Block){" "}
                            {state.selfLadyHauntUsed ? "• USED" : "• 1 Left"}
                          </button>
                          <button
                            type="button"
                            disabled={state.selfLadyFogUsed}
                            onClick={() => setLadySkill("lady_fog")}
                            className={`rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                              ladySkill === "lady_fog"
                                ? "border-cyan-400 bg-cyan-500/25 text-cyan-100"
                                : "border-white/10 bg-white/5 text-slate-300"
                            }`}
                          >
                            Phantom Fog (Hide){" "}
                            {state.selfLadyFogUsed ? "• USED" : "• 1 Left"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setLadySkill("lady_chill")}
                            className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                              ladySkill === "lady_chill"
                                ? "border-purple-400 bg-purple-500/25 text-purple-100"
                                : "border-white/10 bg-white/5 text-slate-300"
                            }`}
                          >
                            Eerie Chill • Unlimited
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          onNightAction({ actionType: "skip", targetId: null })
                        }
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          state.selfNightActionType === "skip"
                            ? "border-white/40 bg-white/20 text-white"
                            : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        Rest Tonight (Skip)
                      </button>
                    </div>

                    {/* Living Target Grid */}
                    <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {alivePlayers.map((p) => {
                        const chosenAction =
                          state.selfAfterlifeForm === "guardian_angel"
                            ? angelSkill
                            : ladySkill;
                        const selected =
                          state.selfNightTargetId === p.id &&
                          state.selfNightActionType === chosenAction;

                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              onNightAction({
                                actionType: chosenAction,
                                targetId: p.id,
                              })
                            }
                            className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                              selected
                                ? "border-lantern-400 bg-lantern-400/20 ring-1 ring-lantern-400"
                                : "border-white/10 bg-twilight-950/75 hover:border-white/30 hover:bg-white/10"
                            }`}
                          >
                            <span className="truncate text-sm font-bold text-white">
                              {p.name}
                            </span>
                            {selected && (
                              <Check className="h-4 w-4 shrink-0 text-lantern-300" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* NIGHT ACTION PANEL */}
              {state.phase === "night" && state.selfAlive && selfRoleDef && (
                <div className="rounded-2xl border border-indigo-400/30 bg-twilight-900/90 p-5 shadow-xl">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.22em] text-indigo-300">
                        Night {state.dayNumber} — {selfRoleDef.name}
                      </p>
                      <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                        {selfRoleDef.hasNightAction
                          ? selfRoleDef.nightActionLabel ?? "Take Your Night Action"
                          : "Lock Your Nipa Hut Door"}
                      </h2>
                      <p className="mt-1 text-xs text-slate-300">
                        {selfRoleDef.nightActionDesc}
                      </p>
                    </div>
                    {state.selfNightSubmitted && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
                        <Check className="h-3.5 w-3.5" />
                        Action Locked
                      </span>
                    )}
                  </div>

                  {/* Lambanog Hangover Warning for Kampon ng Dilim */}
                  {selfIsMonster && state.monstersHungover && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-950/50 p-3.5 text-xs text-amber-100">
                      <p>
                        <strong>Lambanog Hangover!</strong> Kampon ng Dilim drank a
                        Lasinggero&apos;s 100-proof blood last night—monsters{" "}
                        <strong>CANNOT kill anyone tonight</strong>!
                        {state.selfRole === "sigbin"
                          ? " You can still Sabotage (Block) a villager's power."
                          : ""}
                      </p>
                      {state.selfRole !== "sigbin" && (
                        <button
                          type="button"
                          onClick={() =>
                            onNightAction({ actionType: "skip", targetId: null })
                          }
                          className="rounded-xl bg-amber-400/30 px-3.5 py-2 text-xs font-bold text-amber-100 hover:bg-amber-400/45"
                        >
                          {state.selfNightSubmitted
                            ? "Sleeping It Off ✓"
                            : "Sleep It Off (Skip)"}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Sigbin Mode Switcher (Sabotage Block OR Hunt Kill) */}
                  {state.selfRole === "sigbin" && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSigbinMode("block")}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                          sigbinMode === "block"
                            ? "border-amber-400 bg-amber-500/25 text-amber-100"
                            : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        Sabotage Power (Block)
                      </button>
                      <button
                        type="button"
                        disabled={state.monstersHungover}
                        onClick={() => setSigbinMode("kill")}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          sigbinMode === "kill" && !state.monstersHungover
                            ? "border-rose-400 bg-rose-500/25 text-rose-100"
                            : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        Hunt Victim (Kill)
                        {state.monstersHungover
                          ? " • Hungover!"
                          : state.aliveMonsterCount === 1
                            ? " • Recommended!"
                            : ""}
                      </button>
                    </div>
                  )}

                  {/* Mangkukulam Status & Skip */}
                  {state.selfRole === "mangkukulam" && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                          state.selfKulamUsed
                            ? "border-white/10 bg-white/5 text-slate-400"
                            : "border-purple-400 bg-purple-500/25 text-purple-100"
                        }`}
                      >
                        Kulam: Turn into Enkanto{" "}
                        {state.selfKulamUsed ? "• USED" : "• 1 Left"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onNightAction({ actionType: "skip", targetId: null })
                        }
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                          state.selfNightActionType === "skip"
                            ? "border-lantern-400 bg-lantern-400/20 text-lantern-200"
                            : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {state.selfKulamUsed
                          ? "Rest Tonight (Skip)"
                          : "Save Curse (Skip Night)"}
                      </button>
                    </div>
                  )}

                  {/* Babaylan Status & Skip */}
                  {state.selfRole === "babaylan" && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                          state.selfBabaylanPurifiedSomeone ||
                          state.selfBabaylanAttemptsLeft <= 0
                            ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                            : "border-mystic-400 bg-mystic-500/20 text-emerald-100"
                        }`}
                      >
                        {state.selfBabaylanPurifiedSomeone
                          ? "Sacred Purification • ENKANTO CLEANSED ✓"
                          : `Sacred Purification • ${state.selfBabaylanAttemptsLeft} Attempt${state.selfBabaylanAttemptsLeft === 1 ? "" : "s"} Left`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onNightAction({ actionType: "skip", targetId: null })
                        }
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                          state.selfNightActionType === "skip"
                            ? "border-lantern-400 bg-lantern-400/20 text-lantern-200"
                            : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {state.selfBabaylanPurifiedSomeone ||
                        state.selfBabaylanAttemptsLeft <= 0
                          ? "Rest Tonight (Skip)"
                          : "Save Ritual (Skip Night)"}
                      </button>
                    </div>
                  )}

                  {/* Blood Moon Warning for Albularyo */}
                  {state.selfRole === "albularyo" &&
                    state.currentEvent === "blood_moon" && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/45 bg-rose-950/50 p-3.5 text-xs text-rose-200">
                        <p>
                          <strong>Pulang Buwan (Blood Moon)!</strong> Crimson
                          moonlight weakened your garlic—you cannot protect anyone
                          tonight.
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onNightAction({ actionType: "skip", targetId: null })
                          }
                          className="rounded-xl bg-rose-500/30 px-3.5 py-2 text-xs font-bold text-rose-100 hover:bg-rose-500/45"
                        >
                          {state.selfNightSubmitted
                            ? "Resting Tonight ✓"
                            : "Rest Tonight (Skip)"}
                        </button>
                      </div>
                    )}

                  {/* Marites (Barrio Seer): Choose 1 Player Card OR 2 of 3 Center Cards */}
                  {state.selfRole === "marites" ? (
                    <div className="mt-4 space-y-4">
                      {/* Seer Mode Toggle */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMaritesMode("player")}
                          className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                            maritesMode === "player"
                              ? "border-mystic-400 bg-mystic-500/25 text-emerald-100"
                              : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          Option 1: Peek 1 Player&apos;s Card
                        </button>
                        <button
                          type="button"
                          onClick={() => setMaritesMode("center")}
                          className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                            maritesMode === "center"
                              ? "border-lantern-400 bg-lantern-400/25 text-lantern-100"
                              : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          Option 2: Peek 2 of 3 Center Cards
                        </button>
                      </div>

                      {maritesMode === "player" ? (
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                          {alivePlayers
                            .filter((p) => p.id !== state.selfId)
                            .map((p) => {
                              const selected =
                                state.selfNightActionType === "peek_player" &&
                                state.selfNightTargetId === p.id;
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => handleSelectNightTarget(p.id)}
                                  className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                                    selected
                                      ? "border-lantern-400 bg-lantern-400/20 ring-1 ring-lantern-400"
                                      : "border-white/10 bg-twilight-950/75 hover:border-mystic-400/60 hover:bg-mystic-500/15"
                                  }`}
                                >
                                  <span className="truncate text-sm font-bold text-white">
                                    {p.name}
                                  </span>
                                  {selected && (
                                    <Check className="h-4 w-4 shrink-0 text-lantern-300" />
                                  )}
                                </button>
                              );
                            })}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <p className="text-xs text-slate-300">
                            Tap any <strong>2 of the 3 Center Cards</strong> below to
                            peek at them tonight ({pickedCenterCards.length}/2 selected):
                          </p>
                          <div className="grid grid-cols-3 gap-3">
                            {[0, 1, 2].map((idx) => {
                              const alreadyRevealed = state.revealedCenterCards[idx];
                              const isPicked = pickedCenterCards.includes(idx);
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => handleToggleCenterCard(idx)}
                                  className={`flex flex-col items-center justify-center rounded-xl border p-3 text-center transition ${
                                    isPicked
                                      ? "border-lantern-400 bg-lantern-400/20 ring-2 ring-lantern-400/70"
                                      : "border-white/15 bg-twilight-950/80 hover:border-lantern-400/50 hover:bg-lantern-400/10"
                                  }`}
                                >
                                  {alreadyRevealed ? (
                                    <>
                                      <img
                                        src={ROLES[alreadyRevealed].image}
                                        alt={ROLES[alreadyRevealed].name}
                                        className="h-20 w-16 rounded-lg border border-lantern-400/50 object-cover"
                                      />
                                      <p className="mt-1.5 text-xs font-bold text-lantern-300">
                                        {ROLES[alreadyRevealed].name}
                                      </p>
                                      <span className="text-[10px] text-slate-400">
                                        Center #{idx + 1} (Seen)
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <div className="flex h-20 w-16 items-center justify-center rounded-lg border border-lantern-400/35 bg-gradient-to-b from-twilight-800 to-twilight-950">
                                        <Moon className="h-6 w-6 text-lantern-400/80" />
                                      </div>
                                      <p className="mt-1.5 font-display text-xs font-bold text-white">
                                        Center #{idx + 1}
                                      </p>
                                      <span className="text-[10px] text-slate-400">
                                        {isPicked ? "Selected ✓" : "Tap to peek"}
                                      </span>
                                    </>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : selfRoleDef.hasNightAction ? (
                    <div className="mt-4">
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {alivePlayers
                          .filter((p) => {
                            // Albularyo can target self; everyone else (including blind Monsters!) targets any other living player
                            if (state.selfRole === "albularyo") {
                              return true;
                            }
                            return p.id !== state.selfId;
                          })
                          .map((p) => {
                            const selected = state.selfNightTargetId === p.id;
                            const bloodMoonBlocked =
                              state.selfRole === "albularyo" &&
                              state.currentEvent === "blood_moon";
                            const blockedRepeat =
                              state.selfRole === "albularyo" &&
                              state.currentEvent !== "full_moon" &&
                              state.selfLastProtectedId === p.id;
                            const witchOut =
                              state.selfRole === "mangkukulam" &&
                              state.selfKulamUsed;
                            const babaylanOut =
                              state.selfRole === "babaylan" &&
                              (state.selfBabaylanPurifiedSomeone ||
                                state.selfBabaylanAttemptsLeft <= 0);
                            const hangoverBlocked =
                              state.monstersHungover &&
                              (state.selfRole === "manananggal" ||
                                state.selfRole === "tiktik" ||
                                (state.selfRole === "sigbin" &&
                                  sigbinMode === "kill"));

                            return (
                              <button
                                key={p.id}
                                type="button"
                                disabled={
                                  bloodMoonBlocked ||
                                  blockedRepeat ||
                                  witchOut ||
                                  babaylanOut ||
                                  hangoverBlocked
                                }
                                onClick={() => handleSelectNightTarget(p.id)}
                                className={`flex flex-col items-start rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                  selected
                                    ? "border-lantern-400 bg-lantern-400/20 ring-1 ring-lantern-400"
                                    : "border-white/10 bg-twilight-950/75 hover:border-indigo-400/60 hover:bg-indigo-500/15"
                                }`}
                              >
                                <div className="flex w-full items-center justify-between gap-2">
                                  <span className="truncate text-sm font-bold text-white">
                                    {p.name}
                                    {p.id === state.selfId ? " (You)" : ""}
                                  </span>
                                  {selected && (
                                    <Check className="h-4 w-4 shrink-0 text-lantern-300" />
                                  )}
                                </div>
                                {blockedRepeat && (
                                  <span className="mt-1 text-[10px] text-amber-300">
                                    Protected last night
                                  </span>
                                )}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-white/10 bg-twilight-950/70 p-4 sm:flex-row sm:items-center">
                      <p className="text-xs text-slate-300">
                        {state.selfRole === "lasinggero"
                          ? "Take another sip of lambanog and lock your hut! If Kampon ng Dilim kills you tonight, your 100-proof blood will knock them out so they can't kill anyone tomorrow night!"
                          : "You hear strange flapping sounds outside your window... Clutch your broomstick and wait for sunrise!"}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onNightAction({ actionType: "skip", targetId: null })
                        }
                        className="shrink-0 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-400"
                      >
                        {state.selfNightSubmitted
                          ? "Doors Locked ✓"
                          : "Lock Door & Ready for Dawn"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* DAY DISCUSSION HEADER & FAST-FORWARD */}
              {state.phase === "day_discussion" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mystic-400/30 bg-twilight-900/85 p-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-mystic-400">
                      Day {state.dayNumber} Town Hall
                    </p>
                    <h2 className="font-display text-lg font-bold text-white">
                      Debate & Expose the Monsters!
                    </h2>
                    <p className="text-xs text-slate-300">
                      {!state.settings.enableChat
                        ? "Chat is OFF — discuss face-to-face and expose the monsters!"
                        : "Click any villager below to mention them in chat—AI bots will react to your accusations!"}
                    </p>
                  </div>

                  {state.selfAlive && !state.settings.noTimerHostControl && (
                    <button
                      type="button"
                      onClick={onReady}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider transition ${
                        state.selfReadyToSkip
                          ? "border border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                          : "bg-lantern-400 text-twilight-950 hover:bg-lantern-300"
                      }`}
                    >
                      <Gavel className="h-4 w-4" />
                      {state.selfReadyToSkip
                        ? `Ready to Vote (${state.readyToSkipCount}/${state.aliveHumanCount})`
                        : "Ready to Vote"}
                    </button>
                  )}
                </div>
              )}

              {/* DAY VOTE TRIAL PANEL */}
              {state.phase === "day_vote" && (
                <div className="rounded-2xl border border-rose-500/40 bg-twilight-900/90 p-5 shadow-xl">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-rose-400">
                        Barrio Trial — Day {state.dayNumber}
                      </p>
                      <h2 className="font-display text-xl font-bold text-white">
                        Who Should Be Banished?
                      </h2>
                    </div>
                    <button
                      type="button"
                      disabled={!state.selfAlive}
                      onClick={() => onVote("SKIP")}
                      className={`rounded-xl border px-4 py-2 text-xs font-bold transition disabled:opacity-40 ${
                        state.selfVoteTargetId === "SKIP"
                          ? "border-lantern-400 bg-lantern-400/25 text-lantern-200"
                          : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                      }`}
                    >
                      Skip Banishment ({voteCounts["SKIP"] ?? 0})
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {alivePlayers.map((p) => {
                      const count = voteCounts[p.id] ?? 0;
                      const isPicked = state.selfVoteTargetId === p.id;
                      const isSelf = p.id === state.selfId;

                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={!state.selfAlive || isSelf}
                          onClick={() => onVote(p.id)}
                          className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                            isPicked
                              ? "border-rose-400 bg-rose-500/25 ring-1 ring-rose-400"
                              : "border-white/10 bg-twilight-950/75 hover:border-rose-400/50 hover:bg-rose-500/10"
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-white">
                              {p.name} {isSelf ? "(You)" : ""}
                            </span>
                            {count > 0 && (
                              <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-extrabold text-white">
                                {count}
                              </span>
                            )}
                          </div>
                          <span className="mt-1 text-[11px] text-slate-400">
                            {isPicked
                              ? "Your vote ✓"
                              : isSelf
                                ? "Cannot vote self"
                                : "Tap to accuse"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PRIVATE CLUES NOTEBOOK */}
              {state.privateNotes.length > 0 && (
                <div className="rounded-2xl border border-lantern-400/25 bg-twilight-900/80 p-4">
                  <div className="mb-3 flex items-center gap-2 text-lantern-300">
                    <ScrollText className="h-4 w-4" />
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                      Your Secret Clues Notebook
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {[...state.privateNotes].reverse().map((note) => {
                      const tone =
                        note.tone === "danger"
                          ? "border-rose-500/40 bg-rose-500/15 text-rose-100"
                          : note.tone === "success"
                            ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                            : note.tone === "warning"
                              ? "border-amber-400/40 bg-amber-500/15 text-amber-100"
                              : "border-indigo-400/30 bg-indigo-500/10 text-indigo-100";
                      return (
                        <div
                          key={note.id}
                          className={`rounded-xl border px-3.5 py-2.5 text-xs ${tone}`}
                        >
                          <div className="flex items-center justify-between gap-2 font-bold">
                            <span>{note.title}</span>
                            <span className="text-[10px] opacity-75">
                              Night {note.night}
                            </span>
                          </div>
                          <p className="mt-1 leading-relaxed opacity-90">
                            {note.message}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3 CENTER CARDS TABLE STRIP */}
              {state.revealedCenterCards.length === 3 && (
                <div className="rounded-2xl border border-lantern-400/25 bg-twilight-900/75 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Moon className="h-4 w-4 text-lantern-400" />
                      <h3 className="font-display text-sm font-bold uppercase tracking-wider text-lantern-300">
                        Center of the Barrio (3 Unused Cards)
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {state.selfRole === "marites"
                        ? "Marites can peek 2 at night!"
                        : "Hidden until Game Over"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                    {state.revealedCenterCards.map((roleId, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-2.5 rounded-xl border p-2.5 ${
                          roleId
                            ? "border-lantern-400/50 bg-lantern-400/10"
                            : "border-white/10 bg-twilight-950/75"
                        }`}
                      >
                        {roleId ? (
                          <>
                            <img
                              src={ROLES[roleId].image}
                              alt={ROLES[roleId].name}
                              className="h-12 w-9 shrink-0 rounded-md border border-lantern-400/50 object-cover"
                            />
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold uppercase text-lantern-400">
                                Center #{idx + 1}
                              </p>
                              <p className="truncate text-xs font-bold text-white">
                                {ROLES[roleId].name}
                              </p>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded-md border border-lantern-400/30 bg-gradient-to-b from-twilight-800 to-twilight-950">
                              <Moon className="h-4 w-4 text-lantern-400/70" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold uppercase text-slate-400">
                                Center #{idx + 1}
                              </p>
                              <p className="truncate text-xs font-semibold text-slate-300">
                                Face Down
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* VILLAGE ROSTER STATUS */}
              <div className="rounded-2xl border border-white/10 bg-twilight-900/75 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-300">
                    Villagers ({alivePlayers.length} Alive • {deadPlayers.length} Fallen)
                  </h3>
                  {state.phase === "day_discussion" &&
                    state.selfAlive &&
                    state.settings.enableChat && (
                      <span className="text-[11px] text-slate-400">
                        Tap a name to mention in chat
                      </span>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                  {state.players.map((p) => {
                    const roleInfo = p.revealedRole ? ROLES[p.revealedRole] : null;
                    const clickable =
                      state.settings.enableChat &&
                      state.phase === "day_discussion" &&
                      state.selfAlive &&
                      p.alive &&
                      p.id !== state.selfId;

                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={!clickable}
                        onClick={() => {
                          if (!clickable) return;
                          setChatInput((prev) =>
                            prev ? `${prev} ${p.name} ` : `Hey ${p.name}, `
                          );
                        }}
                        className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                          !p.alive
                            ? "border-white/5 bg-twilight-950/40 opacity-55"
                            : p.id === state.selfId
                              ? "border-lantern-400/50 bg-lantern-400/10"
                              : clickable
                                ? "border-white/10 bg-twilight-950/75 hover:border-mystic-400/50 hover:bg-mystic-500/10"
                                : "border-white/10 bg-twilight-950/65"
                        }`}
                      >
                        {roleInfo ? (
                          <img
                            src={roleInfo.image}
                            alt={roleInfo.name}
                            className={`h-8 w-8 shrink-0 rounded-full object-cover border ${
                              p.alive
                                ? "border-lantern-400/50"
                                : "border-slate-600 grayscale"
                            }`}
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-slate-300">
                            {!p.alive ? (
                              <Skull className="h-4 w-4 text-rose-400" />
                            ) : p.isBot ? (
                              <Bot className="h-4 w-4 text-mystic-400" />
                            ) : (
                              <User className="h-4 w-4 text-lantern-300" />
                            )}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <span
                              className={`truncate text-xs font-bold ${
                                p.alive
                                  ? "text-white"
                                  : "text-slate-400 line-through"
                              }`}
                            >
                              {p.name}
                            </span>
                            {p.isHost && (
                              <Crown className="h-3 w-3 shrink-0 text-lantern-400" />
                            )}
                          </div>
                          <p className="truncate text-[10px] text-slate-400">
                            {roleInfo
                              ? roleInfo.name
                              : p.alive
                                ? p.isBot
                                  ? "AI Bot"
                                  : "Alive"
                                : "Fallen"}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT: Live Barrio Chat (hidden in No Chat Mode) */}
            {state.settings.enableChat && (
              <div className="flex h-[480px] flex-col rounded-2xl border border-white/10 bg-twilight-900/85 backdrop-blur-md lg:col-span-4 lg:h-[calc(100vh-110px)] lg:sticky lg:top-[76px]">
                {/* Header */}
                <div className="border-b border-white/10 px-4 py-3">
                  <h3 className="font-display text-sm font-bold tracking-wide text-lantern-300">
                    Barrio Chat
                  </h3>
                </div>

                {/* Messages */}
                <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5 text-xs">
                  {activeMessages.length === 0 && (
                    <p className="py-8 text-center text-slate-500">
                      No barrio chatter yet.
                    </p>
                  )}
                  {activeMessages.map((msg) => {
                    const isSys = msg.senderId === "system";
                    const isSelf = msg.senderId === state.selfId;
                    return (
                      <div
                        key={msg.id}
                        className={`rounded-xl px-3 py-2 leading-relaxed ${
                          isSys
                            ? "border border-lantern-400/20 bg-lantern-400/10 text-lantern-200"
                            : isSelf
                              ? "ml-6 bg-mystic-500/20 text-emerald-100"
                              : "mr-4 bg-twilight-950/80 text-slate-200"
                        }`}
                      >
                        {!isSys && (
                          <div className="mb-0.5 flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-lantern-400">
                              {msg.senderName}
                            </span>
                            {msg.senderIsBot && (
                              <span className="rounded bg-white/10 px-1 py-0.2 text-[9px] uppercase text-slate-400">
                                AI
                              </span>
                            )}
                          </div>
                        )}
                        <p>{msg.text}</p>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                {/* Chat Input */}
                <form
                  onSubmit={handleChatSubmit}
                  className="border-t border-white/10 p-3"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      disabled={!canSendInCurrentTab}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={
                        !canSendInCurrentTab
                          ? state.phase === "night"
                            ? "Shhh... barrio sleeps at night!"
                            : "Chat unavailable right now"
                          : "Accuse someone or share clues..."
                      }
                      maxLength={240}
                      className="flex-1 rounded-xl border border-white/10 bg-twilight-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-lantern-400/50 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!canSendInCurrentTab || !chatInput.trim()}
                      className="rounded-xl bg-lantern-400 px-3 py-2 text-twilight-950 transition hover:bg-lantern-300 disabled:opacity-40"
                      aria-label="Send chat"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </main>

      {/* MY ROLE CARD PEEK MODAL */}
      {showMyCard && state.selfRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setShowMyCard(false)}
        >
          <div
            className="relative w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowMyCard(false)}
              className="absolute -right-2 -top-2 z-10 rounded-full border border-white/20 bg-twilight-900 p-2 text-white shadow-lg hover:bg-twilight-800"
              aria-label="Close card"
            >
              <X className="h-4 w-4" />
            </button>
            <RoleCard roleId={state.selfRole} />
          </div>
        </div>
      )}
    </div>
  );
}
