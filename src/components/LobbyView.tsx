"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  buildRoleDeck,
  isMonsterRole,
  ROLE_ORDER,
  ROLES,
} from "@/lib/game/roles";
import type { ClientGameState, RoleId, RoomSettings } from "@/lib/game/types";
import {
  AlertCircle,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  Eye,
  FlaskConical,
  Lock,
  LogOut,
  MessageSquareOff,
  Minus,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  Send,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  TimerOff,
  Trash2,
  User,
  UserPlus,
  Users,
} from "lucide-react";

interface LobbyViewProps {
  state: ClientGameState;
  onAddBot: () => void;
  onRemoveBot: (botId?: string) => void;
  onFillBots: (targetCount: number) => void;
  onUpdateSettings: (partial: Partial<RoomSettings>) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onSendChat: (text: string) => void;
  onOpenGuide: () => void;
  errorMsg: string | null;
}

function getMaxCopies(roleId: RoleId): number {
  if (roleId === "lasinggero") return 10;
  if (roleId === "manananggal") return 3;
  return 1;
}

export function LobbyView({
  state,
  onAddBot,
  onRemoveBot,
  onFillBots,
  onUpdateSettings,
  onStartGame,
  onLeaveRoom,
  onSendChat,
  onOpenGuide,
  errorMsg,
}: LobbyViewProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [inviteUrl, setInviteUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showModPanel, setShowModPanel] = useState(false);
  const [chatText, setChatText] = useState("");

  const selfPlayer = state.players.find((p) => p.id === state.selfId);
  const isHost = Boolean(selfPlayer?.isHost);

  const isCustomDeck = state.settings.customDeck !== null;
  const targetSlotCount = Math.max(5, state.players.length);

  const activeDeck = useMemo(
    () =>
      state.settings.customDeck !== null
        ? state.settings.customDeck
        : buildRoleDeck(targetSlotCount, state.settings.gameMode),
    [state.settings.customDeck, targetSlotCount, state.settings.gameMode]
  );

  const roleCounts = useMemo(() => {
    const counts: Record<RoleId, number> = {
      manananggal: 0,
      tiktik: 0,
      sigbin: 0,
      babaylan: 0,
      albularyo: 0,
      marites: 0,
      tanod: 0,
      lasinggero: 0,
      tikbalang: 0,
      mangkukulam: 0,
    };
    for (const r of activeDeck) {
      counts[r] = (counts[r] ?? 0) + 1;
    }
    return counts;
  }, [activeDeck]);

  const customDeckValidation = useMemo(() => {
    if (!isCustomDeck) return { valid: true, reason: null as string | null };
    const deck = state.settings.customDeck ?? [];
    const monsterCount = deck.filter((r) => isMonsterRole(r)).length;
    const witchCount = deck.filter((r) => r === "mangkukulam").length;
    const nonMonsterCount = deck.length - monsterCount;

    if (deck.length !== state.players.length) {
      return {
        valid: false,
        reason: `Selected ${deck.length} card${deck.length === 1 ? "" : "s"}, need ${state.players.length} to match players.`,
      };
    }
    if (state.settings.gameMode === "kulam_outbreak") {
      if (witchCount < 1) {
        return {
          valid: false,
          reason: "Kulam Outbreak requires at least 1 Mangkukulam.",
        };
      }
      if (monsterCount + witchCount >= deck.length - (monsterCount + witchCount)) {
        return {
          valid: false,
          reason: "Keep more Taumbayan villagers than Monsters + Mangkukulam.",
        };
      }
      return { valid: true, reason: null as string | null };
    }
    if (monsterCount < 1) {
      return {
        valid: false,
        reason: "Include at least 1 Monster (Manananggal, Tiktik, Sigbin, or Tikbalang).",
      };
    }
    if (monsterCount >= nonMonsterCount) {
      return {
        valid: false,
        reason: "Monsters must be fewer than Barrio + Neutral players.",
      };
    }
    return { valid: true, reason: null as string | null };
  }, [
    isCustomDeck,
    state.settings.customDeck,
    state.settings.gameMode,
    state.players.length,
  ]);

  const handleEnableCustomDeck = () => {
    onUpdateSettings({
      customDeck: buildRoleDeck(targetSlotCount, state.settings.gameMode),
    });
  };

  const handleUseAutoDeck = () => {
    onUpdateSettings({ customDeck: null });
  };

  const handleAdjustRole = (roleId: RoleId, delta: 1 | -1) => {
    const current = [
      ...(state.settings.customDeck ??
        buildRoleDeck(targetSlotCount, state.settings.gameMode)),
    ];
    if (delta === 1) {
      const existing = current.filter((r) => r === roleId).length;
      if (existing >= getMaxCopies(roleId) || current.length >= 12) return;
      current.push(roleId);
    } else {
      const idx = current.lastIndexOf(roleId);
      if (idx === -1) return;
      current.splice(idx, 1);
    }
    onUpdateSettings({ customDeck: current });
  };

  const handleFillRemainingVillagers = () => {
    const current = [...(state.settings.customDeck ?? [])];
    const needed = state.players.length - current.length;
    if (needed <= 0) return;
    for (let i = 0; i < needed; i++) {
      current.push("lasinggero");
    }
    onUpdateSettings({ customDeck: current });
  };

  const handleAssignPlayerRole = (targetPlayerId: string, roleId: RoleId | "") => {
    const next = { ...state.settings.modPlayerRoles };
    if (!roleId) {
      delete next[targetPlayerId];
    } else {
      next[targetPlayerId] = roleId;
    }
    const hostPlayer = state.players.find((p) => p.isHost);
    onUpdateSettings({
      modPlayerRoles: next,
      hostForcedRole: hostPlayer ? (next[hostPlayer.id] ?? null) : null,
    });
  };

  const handleClearModRoles = () => {
    onUpdateSettings({ modPlayerRoles: {}, hostForcedRole: null });
  };

  // Build smart invite URL (uses LAN IP automatically if host is on localhost so phones on Wi-Fi can scan QR!)
  useEffect(() => {
    let active = true;
    async function resolveInviteUrl() {
      const origin = window.location.origin;
      const isLocal =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";

      let base = origin;
      if (isLocal) {
        try {
          const res = await fetch("/api/network");
          if (res.ok) {
            const data = (await res.json()) as { lanIp?: string | null; port?: string };
            if (data.lanIp) {
              const portPart = window.location.port || data.port || "3030";
              base = `http://${data.lanIp}:${portPart}`;
            }
          }
        } catch {
          // fallback to current origin
        }
      }

      const fullUrl = `${base}/room/${state.roomCode}`;
      if (!active) return;
      setInviteUrl(fullUrl);
      try {
        const dataUrl = await QRCode.toDataURL(fullUrl, {
          width: 220,
          margin: 1,
          color: { dark: "#070914", light: "#FDE293" },
        });
        if (active) setQrDataUrl(dataUrl);
      } catch {
        // ignore QR error
      }
    }
    resolveInviteUrl();
    return () => {
      active = false;
    };
  }, [state.roomCode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl || state.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText);
    setChatText("");
  };

  const canStart = state.players.length >= 5 && customDeckValidation.valid;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      {/* Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-lantern-400">
            Barangay Takipsilim Lobby
          </p>
          <h1 className="font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">
            Gather the Villagers
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded-xl border border-lantern-400/30 bg-lantern-400/10 px-3.5 py-2 text-xs font-semibold text-lantern-300 transition hover:bg-lantern-400/20"
          >
            <BookOpen className="h-4 w-4" />
            Role Guide
          </button>
          <button
            type="button"
            onClick={onLeaveRoom}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" />
            Leave
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Invite QR + Players + Custom Role Picker */}
        <div
          className={`space-y-6 ${
            state.settings.enableChat
              ? "lg:col-span-8"
              : "lg:col-span-10 lg:col-start-2"
          }`}
        >
          {/* Room Code & Multi-Device QR Invite Card */}
          <div className="rounded-2xl border border-lantern-400/25 bg-twilight-900/80 p-5 backdrop-blur-md">
            <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
              <div className="space-y-3 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-mystic-400/30 bg-mystic-500/10 px-3 py-1 text-xs font-medium text-mystic-400">
                  <QrCode className="h-3.5 w-3.5" />
                  Multi-Device Room Ready
                </div>
                <div>
                  <p className="text-xs uppercase tracking-widest text-slate-400">
                    Room Code
                  </p>
                  <p className="font-display text-4xl font-extrabold tracking-[0.22em] text-lantern-300 sm:text-5xl">
                    {state.roomCode}
                  </p>
                </div>
                <p className="max-w-md text-xs text-slate-300">
                  Friends on their phones can scan the QR code or open{" "}
                  <span className="font-mono text-lantern-300 break-all">
                    {inviteUrl || `/room/${state.roomCode}`}
                  </span>
                </p>
                <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-lantern-400 px-4 py-2 text-xs font-bold text-twilight-950 transition hover:bg-lantern-300"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied Invite Link!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Invite Link
                      </>
                    )}
                  </button>
                </div>
              </div>

              {qrDataUrl && (
                <div className="shrink-0 rounded-2xl border-2 border-lantern-400/50 bg-lantern-300 p-2 shadow-lg">
                  <img
                    src={qrDataUrl}
                    alt={`QR code to join room ${state.roomCode}`}
                    className="h-32 w-32 rounded-lg sm:h-36 sm:w-36"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Players Roster */}
          <div className="rounded-2xl border border-white/10 bg-twilight-900/80 p-5 backdrop-blur-md">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-lantern-400" />
                <h2 className="font-display text-lg font-bold text-white">
                  Barrio Roster ({state.players.length} / {state.settings.maxPlayers})
                </h2>
              </div>

              {isHost && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onAddBot}
                    disabled={state.players.length >= state.settings.maxPlayers}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-mystic-400/40 bg-mystic-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-mystic-500/25 disabled:opacity-40"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    + Add AI Bot
                  </button>
                  {state.players.length < 7 && (
                    <button
                      type="button"
                      onClick={() => onFillBots(7)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-lantern-400/35 bg-lantern-400/10 px-3 py-1.5 text-xs font-semibold text-lantern-300 transition hover:bg-lantern-400/20"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Fill to 7
                    </button>
                  )}
                  {state.players.length >= 7 && state.players.length < 9 && (
                    <button
                      type="button"
                      onClick={() => onFillBots(9)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/35 bg-purple-500/15 px-3 py-1.5 text-xs font-semibold text-purple-200 transition hover:bg-purple-500/25"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Fill to 9 (All Roles!)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowSettings((s) => !s)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      showSettings
                        ? "border-lantern-400/45 bg-lantern-400/15 text-lantern-200"
                        : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    Settings
                    {showSettings ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Game Mode Selector (Classic vs. Kulam Outbreak) */}
            <div className="mb-4 rounded-xl border border-white/10 bg-twilight-950/70 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-lantern-400">
                    Game Mode
                  </p>
                  <p className="text-xs text-slate-300">
                    {state.settings.gameMode === "kulam_outbreak"
                      ? "All Villagers + 1 Mangkukulam who converts up to 2 nights into Kampon ng Dilim!"
                      : "Classic balanced Kampon ng Dilim vs. Barrio from Night 1."}
                  </p>
                </div>

                {isHost ? (
                  <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-twilight-900 p-1">
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ gameMode: "classic" })}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        state.settings.gameMode === "classic"
                          ? "bg-lantern-400 text-twilight-950"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Classic
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ gameMode: "kulam_outbreak" })}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        state.settings.gameMode === "kulam_outbreak"
                          ? "bg-purple-500 text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Kulam Outbreak
                    </button>
                  </div>
                ) : (
                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                      state.settings.gameMode === "kulam_outbreak"
                        ? "border-purple-400/50 bg-purple-500/20 text-purple-200"
                        : "border-lantern-400/40 bg-lantern-400/15 text-lantern-200"
                    }`}
                  >
                    {state.settings.gameMode === "kulam_outbreak"
                      ? "Kulam Outbreak"
                      : "Classic Mode"}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Party Mode Toggles (Host) or Active Mode Badges (Guests) */}
            {isHost ? (
              <div className="mb-4 grid gap-2.5 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-twilight-950/70 px-3.5 py-2.5 text-xs transition hover:border-lantern-400/40">
                  <div className="flex items-center gap-2.5">
                    <MessageSquareOff
                      className={`h-4 w-4 shrink-0 ${
                        !state.settings.enableChat
                          ? "text-lantern-400"
                          : "text-slate-400"
                      }`}
                    />
                    <div>
                      <p className="font-bold text-white">No Chat Mode</p>
                      <p className="text-[10px] text-slate-400">
                        Hide chat for in-person talking
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={!state.settings.enableChat}
                    onChange={(e) =>
                      onUpdateSettings({ enableChat: !e.target.checked })
                    }
                    className="h-4 w-4 accent-lantern-400"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-twilight-950/70 px-3.5 py-2.5 text-xs transition hover:border-lantern-400/40">
                  <div className="flex items-center gap-2.5">
                    <TimerOff
                      className={`h-4 w-4 shrink-0 ${
                        state.settings.noTimerHostControl
                          ? "text-lantern-400"
                          : "text-slate-400"
                      }`}
                    />
                    <div>
                      <p className="font-bold text-white">
                        No Timer (Host Control)
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Host manually advances every phase
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.settings.noTimerHostControl}
                    onChange={(e) =>
                      onUpdateSettings({ noTimerHostControl: e.target.checked })
                    }
                    className="h-4 w-4 accent-lantern-400"
                  />
                </label>
              </div>
            ) : (
              (!state.settings.enableChat || state.settings.noTimerHostControl) && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {!state.settings.enableChat && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-lantern-400/35 bg-lantern-400/10 px-3 py-1 text-[11px] font-bold text-lantern-300">
                      <MessageSquareOff className="h-3.5 w-3.5" />
                      No Chat Mode (Talk In Person)
                    </span>
                  )}
                  {state.settings.noTimerHostControl && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-lantern-400/35 bg-lantern-400/10 px-3 py-1 text-[11px] font-bold text-lantern-300">
                      <TimerOff className="h-3.5 w-3.5" />
                      No Timer — Host Controls Phases
                    </span>
                  )}
                </div>
              )
            )}

            {/* Host settings panel */}
            {isHost && showSettings && (
              <div className="mb-4 grid gap-3 rounded-xl border border-white/10 bg-twilight-950/75 p-4 text-xs sm:grid-cols-2">
                {!state.settings.noTimerHostControl ? (
                  <>
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-slate-300">Night Timer (sec)</span>
                      <input
                        type="number"
                        min={15}
                        max={90}
                        value={state.settings.nightDurationSec}
                        onChange={(e) =>
                          onUpdateSettings({
                            nightDurationSec: Number(e.target.value),
                          })
                        }
                        className="w-20 rounded-lg border border-white/15 bg-twilight-900 px-2 py-1 text-right text-white"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-slate-300">
                        Discussion Timer (sec)
                      </span>
                      <input
                        type="number"
                        min={25}
                        max={180}
                        value={state.settings.discussionDurationSec}
                        onChange={(e) =>
                          onUpdateSettings({
                            discussionDurationSec: Number(e.target.value),
                          })
                        }
                        className="w-20 rounded-lg border border-white/15 bg-twilight-900 px-2 py-1 text-right text-white"
                      />
                    </label>
                  </>
                ) : (
                  <p className="rounded-lg border border-lantern-400/25 bg-lantern-400/10 px-3 py-2 text-lantern-200 sm:col-span-2">
                    Timers are OFF — you (Host) have full manual control over
                    when each phase starts and ends.
                  </p>
                )}
                <label className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">Reveal Role on Death</span>
                  <input
                    type="checkbox"
                    checked={state.settings.revealRoleOnDeath}
                    onChange={(e) =>
                      onUpdateSettings({ revealRoleOnDeath: e.target.checked })
                    }
                    className="h-4 w-4 accent-lantern-400"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 sm:col-span-2">
                  <span className="text-slate-300">
                    Afterlife Powers (Guardian Angel / White Lady when eliminated)
                  </span>
                  <input
                    type="checkbox"
                    checked={state.settings.enableAfterlife}
                    onChange={(e) =>
                      onUpdateSettings({ enableAfterlife: e.target.checked })
                    }
                    className="h-4 w-4 accent-lantern-400"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {state.players.map((p) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                    p.id === state.selfId
                      ? "border-lantern-400/50 bg-lantern-400/10"
                      : "border-white/10 bg-twilight-950/60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        p.isBot
                          ? "bg-mystic-500/20 text-mystic-400"
                          : "bg-lantern-400/20 text-lantern-300"
                      }`}
                    >
                      {p.isBot ? (
                        <Bot className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-white">
                          {p.name}
                        </span>
                        {p.isHost && (
                          <Crown className="h-3.5 w-3.5 shrink-0 text-lantern-400" />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {p.isBot
                          ? "Smart AI Bot"
                          : p.id === state.selfId
                            ? "You"
                            : p.connected
                              ? "Connected"
                              : "Reconnecting..."}
                      </span>
                    </div>
                  </div>

                  {isHost && p.isBot && (
                    <button
                      type="button"
                      onClick={() => onRemoveBot(p.id)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                      aria-label={`Remove ${p.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Start Button */}
            <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-4 sm:flex-row">
              <p className="text-xs text-slate-400">
                {state.players.length < 5
                  ? `Need ${5 - state.players.length} more player(s) to start (invite friends or click "+ Add AI Bot").`
                  : !customDeckValidation.valid
                    ? customDeckValidation.reason
                    : `Ready to deal ${state.players.length} ${isCustomDeck ? "custom" : "balanced"} folklore cards!`}
              </p>

              {isHost ? (
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={onStartGame}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-lantern-500 via-lantern-400 to-amber-300 px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-twilight-950 shadow-lg shadow-lantern-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Begin Twilight
                </button>
              ) : (
                <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300">
                  Waiting for Host to start...
                </span>
              )}
            </div>
          </div>

          {/* Role Deck & Custom Role Picker */}
          <div className="rounded-2xl border border-white/10 bg-twilight-900/80 p-5 backdrop-blur-md">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-lantern-400" />
                  <h3 className="font-display text-base font-bold text-white">
                    Creatures in Play
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isCustomDeck
                        ? "border border-lantern-400/40 bg-lantern-400/15 text-lantern-300"
                        : "border border-mystic-400/35 bg-mystic-500/15 text-emerald-200"
                    }`}
                  >
                    {isCustomDeck ? "Custom Deck" : "Auto Balanced"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isCustomDeck
                    ? "Host chooses the exact creatures for this match (works even with 5 players!)."
                    : `Automatically balanced for ${targetSlotCount} players.`}
                </p>
              </div>

              {isHost && (
                <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-twilight-950/70 p-1">
                  <button
                    type="button"
                    onClick={handleUseAutoDeck}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      !isCustomDeck
                        ? "bg-mystic-500/25 text-emerald-200"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Auto Balanced
                  </button>
                  <button
                    type="button"
                    onClick={handleEnableCustomDeck}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      isCustomDeck
                        ? "bg-lantern-400 text-twilight-950"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Custom Picker
                  </button>
                </div>
              )}
            </div>

            {/* Host Interactive Custom Picker Grid */}
            {isHost && isCustomDeck ? (
              <div className="space-y-4">
                {/* Deck status bar */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                    customDeckValidation.valid
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                      : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {customDeckValidation.valid ? (
                      <Check className="h-4 w-4 shrink-0 text-emerald-300" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
                    )}
                    <span>
                      {activeDeck.length} / {state.players.length} Cards Selected
                      {customDeckValidation.reason
                        ? ` — ${customDeckValidation.reason}`
                        : " — Ready to deal!"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeDeck.length < state.players.length && (
                      <button
                        type="button"
                        onClick={handleFillRemainingVillagers}
                        className="rounded-lg border border-lantern-400/40 bg-lantern-400/20 px-2.5 py-1 text-[11px] font-bold text-lantern-200 hover:bg-lantern-400/30"
                      >
                        + Fill {state.players.length - activeDeck.length} Lasinggero
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          customDeck: buildRoleDeck(
                            targetSlotCount,
                            state.settings.gameMode
                          ),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  </div>
                </div>

                {/* All 10 Roles Stepper Grid */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {ROLE_ORDER.map((roleId) => {
                    const role = ROLES[roleId];
                    const count = roleCounts[roleId];
                    const max = getMaxCopies(roleId);
                    const activeBorder =
                      count > 0
                        ? role.faction === "monsters"
                          ? "border-blood-500/50 bg-blood-600/15"
                          : role.faction === "neutral"
                            ? "border-purple-400/50 bg-purple-500/15"
                            : "border-mystic-400/45 bg-mystic-500/15"
                        : "border-white/10 bg-twilight-950/60 opacity-75";

                    return (
                      <div
                        key={roleId}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 transition ${activeBorder}`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <img
                            src={role.image}
                            alt={role.name}
                            className="h-11 w-9 shrink-0 rounded-lg border border-lantern-400/40 object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-white">
                              {role.name}
                            </p>
                            <p className="truncate text-[10px] text-slate-300">
                              {role.title}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={count <= 0}
                            onClick={() => handleAdjustRole(roleId, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-twilight-950 text-slate-200 transition hover:bg-white/10 disabled:opacity-30"
                            aria-label={`Remove ${role.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-extrabold text-lantern-300">
                            {count}
                          </span>
                          <button
                            type="button"
                            disabled={count >= max || activeDeck.length >= 12}
                            onClick={() => handleAdjustRole(roleId, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-twilight-950 text-slate-200 transition hover:bg-lantern-400 hover:text-twilight-950 disabled:opacity-30"
                            aria-label={`Add ${role.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Read-only pill preview (Auto mode or Non-host view) */
              <div className="flex flex-wrap gap-2">
                {activeDeck.map((roleId, i) => {
                  const role = ROLES[roleId];
                  const tone =
                    role.faction === "monsters"
                      ? "border-blood-500/40 bg-blood-600/15 text-rose-200"
                      : role.faction === "neutral"
                        ? "border-purple-400/40 bg-purple-500/15 text-purple-200"
                        : "border-mystic-400/35 bg-mystic-500/10 text-emerald-200";
                  return (
                    <span
                      key={`${roleId}-${i}`}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${tone}`}
                    >
                      <img
                        src={role.image}
                        alt={role.name}
                        className="h-4 w-4 rounded-full object-cover"
                      />
                      {role.name}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mod / Admin Mode (Host ONLY — collapsed by default for a clean lobby!) */}
          {isHost && (
            <div className="rounded-2xl border border-purple-400/25 bg-twilight-900/75 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setShowModPanel((v) => !v)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/20 text-purple-300">
                    <FlaskConical className="h-4 w-4" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-white">
                      Mod / Admin Mode
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-lantern-400/35 bg-lantern-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lantern-300">
                      <Lock className="h-2.5 w-2.5" />
                      Host Only
                    </span>
                    {state.settings.modMode && (
                      <span className="rounded-full border border-purple-400/50 bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-200">
                        Active
                      </span>
                    )}
                  </div>
                </div>
                {showModPanel ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                )}
              </button>

              {showModPanel && (
                <div className="border-t border-white/10 px-4 pb-4 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-400">
                      Secretly assign specific characters to each player — guests never
                      see this panel!
                    </p>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-twilight-950/70 px-3 py-1.5 text-xs font-bold text-slate-200">
                      <input
                        type="checkbox"
                        checked={state.settings.modMode}
                        onChange={(e) =>
                          onUpdateSettings({
                            modMode: e.target.checked,
                            hostForcedRole: e.target.checked
                              ? state.settings.hostForcedRole
                              : null,
                            modPlayerRoles: e.target.checked
                              ? state.settings.modPlayerRoles
                              : {},
                            modPeekAllRoles: e.target.checked
                              ? state.settings.modPeekAllRoles
                              : false,
                          })
                        }
                        className="h-4 w-4 accent-purple-400"
                      />
                      Enable Mod Mode
                    </label>
                  </div>

                  {state.settings.modMode && (
                    <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-purple-200">
                          Secret Assignments ({Object.keys(state.settings.modPlayerRoles).length})
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {Object.keys(state.settings.modPlayerRoles).length > 0 && (
                            <button
                              type="button"
                              onClick={handleClearModRoles}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reset All
                            </button>
                          )}
                          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-purple-400/30 bg-purple-500/10 px-3 py-1.5 text-xs font-semibold text-purple-200">
                            <Eye className="h-3.5 w-3.5" />
                            <span>Mod Peek</span>
                            <input
                              type="checkbox"
                              checked={state.settings.modPeekAllRoles}
                              onChange={(e) =>
                                onUpdateSettings({ modPeekAllRoles: e.target.checked })
                              }
                              className="h-3.5 w-3.5 accent-purple-400"
                            />
                          </label>
                        </div>
                      </div>

                      {/* Per-player secret role dropdowns */}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {state.players.map((p) => {
                          const assignedId =
                            state.settings.modPlayerRoles[p.id] ??
                            (p.isHost ? state.settings.hostForcedRole ?? "" : "");
                          const assignedRole = assignedId ? ROLES[assignedId] : null;

                          return (
                            <div
                              key={p.id}
                              className={`flex items-center justify-between gap-2 rounded-xl border p-2 transition ${
                                assignedRole
                                  ? "border-lantern-400/50 bg-lantern-400/10"
                                  : "border-white/10 bg-twilight-950/65"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                {assignedRole ? (
                                  <img
                                    src={assignedRole.image}
                                    alt={assignedRole.name}
                                    className="h-8 w-6 shrink-0 rounded-md border border-lantern-400/40 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-8 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-twilight-900 text-slate-400">
                                    {p.isBot ? (
                                      <Bot className="h-3.5 w-3.5" />
                                    ) : (
                                      <User className="h-3.5 w-3.5" />
                                    )}
                                  </div>
                                )}
                                <span className="truncate text-xs font-bold text-white">
                                  {p.name}
                                  {p.id === state.selfId ? " (You)" : ""}
                                </span>
                              </div>

                              <select
                                aria-label={`Secret character for ${p.name}`}
                                value={assignedId}
                                onChange={(e) =>
                                  handleAssignPlayerRole(
                                    p.id,
                                    e.target.value as RoleId | ""
                                  )
                                }
                                className="w-32 shrink-0 rounded-lg border border-white/15 bg-twilight-900 px-2 py-1 text-xs font-semibold text-white outline-none focus:border-lantern-400"
                              >
                                <option value="">Random</option>
                                {ROLE_ORDER.map((rId) => (
                                  <option key={rId} value={rId}>
                                    {ROLES[rId].name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Lobby Chat (hidden when No Chat Mode is enabled) */}
        {state.settings.enableChat && (
          <div className="flex h-[460px] flex-col rounded-2xl border border-white/10 bg-twilight-900/80 backdrop-blur-md lg:col-span-4 lg:h-auto lg:min-h-[540px]">
          <div className="border-b border-white/10 px-4 py-3">
            <h3 className="font-display text-sm font-bold tracking-wide text-lantern-300">
              Barrio Porch Chat
            </h3>
            <p className="text-[11px] text-slate-400">
              Say hi while waiting for everyone to arrive
            </p>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-sm">
            {state.publicMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  msg.channel === "system"
                    ? "border border-lantern-400/20 bg-lantern-400/10 text-lantern-300"
                    : msg.senderId === state.selfId
                      ? "ml-6 bg-mystic-500/20 text-emerald-100"
                      : "mr-4 bg-twilight-950/75 text-slate-200"
                }`}
              >
                {msg.channel !== "system" && (
                  <p className="mb-0.5 text-[11px] font-bold text-lantern-400">
                    {msg.senderName}
                  </p>
                )}
                <p>{msg.text}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSubmitChat}
            className="flex gap-2 border-t border-white/10 p-3"
          >
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Write a message..."
              maxLength={240}
              className="flex-1 rounded-xl border border-white/10 bg-twilight-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-lantern-400/50"
            />
            <button
              type="submit"
              className="rounded-xl bg-lantern-400 px-3 py-2 text-twilight-950 transition hover:bg-lantern-300"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
        )}
      </div>
    </div>
  );
}
