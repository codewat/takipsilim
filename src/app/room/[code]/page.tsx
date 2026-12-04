"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getOrCreatePlayerId,
  getSavedPlayerName,
  getSocket,
  savePlayerName,
} from "@/lib/socket";
import type {
  AfterlifeForm,
  ClientGameState,
  NightActionPayload,
  RoomSettings,
} from "@/lib/game/types";
import { LobbyView } from "@/components/LobbyView";
import { GameBoard } from "@/components/GameBoard";
import { RoleEncyclopediaModal } from "@/components/RoleEncyclopediaModal";
import { ArrowLeft, Loader2, Moon } from "lucide-react";

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default function RoomPage({ params }: RoomPageProps) {
  const { code } = use(params);
  const roomCode = decodeURIComponent(code).toUpperCase();
  const router = useRouter();

  const [gameState, setGameState] = useState<ClientGameState | null>(null);
  const [needsName, setNeedsName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const attemptJoin = useCallback(
    (name: string) => {
      const socket = getSocket();
      const playerId = getOrCreatePlayerId();
      setJoinError(null);

      socket.emit(
        "room:join",
        { roomCode, playerName: name, playerId },
        (res: { ok: boolean; error?: string }) => {
          if (!res.ok) {
            setJoinError(res.error ?? "Could not join room.");
          }
        }
      );
    },
    [roomCode]
  );

  useEffect(() => {
    const socket = getSocket();
    const saved = getSavedPlayerName();

    const onState = (nextState: ClientGameState) => {
      if (nextState.roomCode.toUpperCase() === roomCode) {
        setGameState(nextState);
        setNeedsName(false);
        setJoinError(null);
      }
    };

    const onConnect = () => {
      const currentName = getSavedPlayerName();
      if (currentName) {
        attemptJoin(currentName);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const s = getSocket();
        if (s.disconnected) s.connect();
        const currentName = getSavedPlayerName();
        if (currentName) attemptJoin(currentName);
      }
    };

    socket.on("room:state", onState);
    socket.on("connect", onConnect);
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (saved) {
      setNameInput(saved);
      attemptJoin(saved);
    } else {
      setNeedsName(true);
    }

    return () => {
      socket.off("room:state", onState);
      socket.off("connect", onConnect);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [roomCode, attemptJoin]);

  const showTempError = (msg?: string) => {
    if (!msg) return;
    setActionError(msg);
    setTimeout(() => setActionError(null), 4000);
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setJoinError("Please enter your nickname to enter the barrio.");
      return;
    }
    savePlayerName(trimmed);
    setNeedsName(false);
    attemptJoin(trimmed);
  };

  const playerId = typeof window !== "undefined" ? getOrCreatePlayerId() : "";

  const handleAddBot = () => {
    getSocket().emit(
      "room:addBot",
      { roomCode, playerId },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) showTempError(res.error);
      }
    );
  };

  const handleRemoveBot = (botId?: string) => {
    getSocket().emit(
      "room:removeBot",
      { roomCode, playerId, botId },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) showTempError(res.error);
      }
    );
  };

  const handleFillBots = (targetCount: number) => {
    getSocket().emit(
      "room:fillBots",
      { roomCode, playerId, targetCount },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) showTempError(res.error);
      }
    );
  };

  const handleUpdateSettings = (settings: Partial<RoomSettings>) => {
    getSocket().emit("room:settings", { roomCode, playerId, settings });
  };

  const handleStartGame = () => {
    getSocket().emit(
      "game:start",
      { roomCode, playerId },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) showTempError(res.error);
      }
    );
  };

  const handleLeaveRoom = () => {
    getSocket().emit("room:leave", { roomCode, playerId });
    router.push("/");
  };

  const handleReady = () => {
    getSocket().emit("game:ready", { roomCode, playerId });
  };

  const handleNightAction = (action: NightActionPayload) => {
    getSocket().emit(
      "game:nightAction",
      { roomCode, playerId, action },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) showTempError(res.error);
      }
    );
  };

  const handleVote = (targetId: string) => {
    getSocket().emit(
      "game:vote",
      { roomCode, playerId, targetId },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) showTempError(res.error);
      }
    );
  };

  const handleTanodRevenge = (targetId: string | null) => {
    getSocket().emit(
      "game:tanodRevenge",
      { roomCode, playerId, targetId },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) showTempError(res.error);
      }
    );
  };

  const handleChooseAfterlife = (form: AfterlifeForm) => {
    getSocket().emit(
      "game:chooseAfterlife",
      { roomCode, playerId, form },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) showTempError(res.error);
      }
    );
  };

  const handleHostAdvance = () => {
    getSocket().emit(
      "game:hostAdvance",
      { roomCode, playerId },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) showTempError(res.error);
      }
    );
  };

  const handleSendChat = (text: string, channel: "public" | "monsters") => {
    getSocket().emit("chat:send", { roomCode, playerId, text, channel });
  };

  const handleReturnLobby = () => {
    getSocket().emit("game:returnLobby", { roomCode, playerId });
  };

  // Name entry gate (when arriving directly via QR code or invite URL)
  if (!gameState && (needsName || joinError)) {
    return (
      <div className="flex min-h-screen items-center justify-center twilight-bg p-4">
        <div className="w-full max-w-md rounded-2xl border border-lantern-400/35 bg-twilight-900/90 p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 text-lantern-400">
            <Moon className="h-5 w-5" />
            <span className="font-display text-sm font-bold tracking-[0.2em]">
              TAKIPSILIM
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold text-white">
            Join Room{" "}
            <span className="text-lantern-300 tracking-widest">{roomCode}</span>
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Enter your Barrio Nickname to take your seat around the lamp.
          </p>

          {joinError && (
            <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
              {joinError}
            </div>
          )}

          <form onSubmit={handleNameSubmit} className="mt-4 space-y-3">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Your Nickname..."
              maxLength={20}
              autoFocus
              className="w-full rounded-xl border border-white/15 bg-twilight-950 px-4 py-3 text-sm font-semibold text-white placeholder-slate-500 outline-none focus:border-lantern-400"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-lantern-400 py-3 text-xs font-extrabold uppercase tracking-wider text-twilight-950 transition hover:bg-lantern-300"
            >
              Enter Barangay Takipsilim
            </button>
          </form>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-4 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  // Loading state while connecting
  if (!gameState) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 twilight-bg text-slate-300">
        <Loader2 className="h-8 w-8 animate-spin text-lantern-400" />
        <p className="font-display text-sm tracking-widest text-lantern-300">
          ENTERING ROOM {roomCode}...
        </p>
      </div>
    );
  }

  return (
    <>
      {gameState.phase === "lobby" ? (
        <LobbyView
          state={gameState}
          onAddBot={handleAddBot}
          onRemoveBot={handleRemoveBot}
          onFillBots={handleFillBots}
          onUpdateSettings={handleUpdateSettings}
          onStartGame={handleStartGame}
          onLeaveRoom={handleLeaveRoom}
          onSendChat={(text) => handleSendChat(text, "public")}
          onOpenGuide={() => setGuideOpen(true)}
          errorMsg={actionError}
        />
      ) : (
        <GameBoard
          state={gameState}
          onReady={handleReady}
          onNightAction={handleNightAction}
          onVote={handleVote}
          onTanodRevenge={handleTanodRevenge}
          onChooseAfterlife={handleChooseAfterlife}
          onHostAdvance={handleHostAdvance}
          onSendChat={handleSendChat}
          onReturnLobby={handleReturnLobby}
          onLeaveRoom={handleLeaveRoom}
          onOpenGuide={() => setGuideOpen(true)}
          errorMsg={actionError}
        />
      )}

      <RoleEncyclopediaModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
      />
    </>
  );
}
