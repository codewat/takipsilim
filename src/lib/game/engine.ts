import {
  adjustSuspicion,
  BOT_NAMES,
  createBotMemory,
  generateBotDayLine,
  generateBotReplyToMention,
  pickBotAfterlifeAction,
  pickBotAfterlifeForm,
  pickBotDayVote,
  pickBotNightAction,
  pickBotTanodRevenge,
  type BotMemory,
} from "./bots";
import {
  EVENT_INFO,
  getBanishLine,
  getMonsterDeathHeadline,
  getPeacefulDawnHeadline,
  getTieVoteLine,
  pickRandom,
} from "./narration";
import {
  buildRoleDeck,
  isMonsterRole,
  pickExtraCenterRoles,
  ROLES,
} from "./roles";
import type {
  AfterlifeForm,
  ChatMessage,
  ClientGameState,
  ClientPlayerView,
  GamePhase,
  NightActionPayload,
  NightEventType,
  NightReport,
  Player,
  PrivateNote,
  RoleId,
  RoomSettings,
  WinnerInfo,
} from "./types";

const DEFAULT_SETTINGS: RoomSettings = {
  maxPlayers: 12,
  nightDurationSec: 35,
  discussionDurationSec: 65,
  voteDurationSec: 30,
  enableBarrioEvents: true,
  revealRoleOnDeath: true,
  enableAfterlife: true,
  enableChat: true,
  noTimerHostControl: false,
  customDeck: null,
  modMode: false,
  hostForcedRole: null,
  modPeekAllRoles: false,
  modPlayerRoles: {},
};

interface InternalRoom {
  roomCode: string;
  phase: GamePhase;
  dayNumber: number;
  phaseEndsAt: number | null;
  settings: RoomSettings;
  players: Player[];
  centerCards: RoleId[];
  monstersHungoverNight: number | null; // Night number when Monsters cannot kill (after killing Lasinggero)
  botMemories: Map<string, BotMemory>;
  nightActions: Map<string, NightActionPayload>;
  monsterKillVotes: Record<string, string>;
  dayVotes: Record<string, string>;
  readyToSkipIds: Set<string>;
  currentEvent: NightEventType;
  lastNightReport: NightReport | null;
  pendingTanodId: string | null;
  afterTanodPhase: "day_discussion" | "night" | null;
  publicMessages: ChatMessage[];
  monsterMessages: ChatMessage[];
  privateNotes: Map<string, PrivateNote[]>;
  winner: WinnerInfo | null;
  phaseTimer: ReturnType<typeof setTimeout> | null;
  botTimers: ReturnType<typeof setTimeout>[];
  lastActivity: number;
}

type BroadcastCallback = (roomCode: string) => void;

function uid(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function generateRoomCode(existing: Set<string>): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = "";
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!existing.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class GameManager {
  private rooms = new Map<string, InternalRoom>();
  private socketToPlayer = new Map<string, { roomCode: string; playerId: string }>();
  private onBroadcast: BroadcastCallback;

  constructor(onBroadcast: BroadcastCallback) {
    this.onBroadcast = onBroadcast;

    // Periodic cleanup of stale idle rooms (> 2 hours inactive)
    setInterval(() => {
      const now = Date.now();
      for (const [code, room] of this.rooms.entries()) {
        if (now - room.lastActivity > 2 * 60 * 60 * 1000) {
          this.clearAllTimers(room);
          this.rooms.delete(code);
        }
      }
    }, 10 * 60 * 1000).unref();
  }

  private clearPhaseTimer(room: InternalRoom): void {
    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
      room.phaseTimer = null;
    }
  }

  private clearBotTimers(room: InternalRoom): void {
    for (const t of room.botTimers) {
      clearTimeout(t);
    }
    room.botTimers = [];
  }

  private clearAllTimers(room: InternalRoom): void {
    this.clearPhaseTimer(room);
    this.clearBotTimers(room);
  }

  private scheduleBotTimer(room: InternalRoom, fn: () => void, ms: number): void {
    const t = setTimeout(() => {
      if (!this.rooms.has(room.roomCode)) return;
      fn();
    }, ms);
    room.botTimers.push(t);
  }

  private broadcast(room: InternalRoom): void {
    room.lastActivity = Date.now();
    this.onBroadcast(room.roomCode);
  }

  private addSystemMessage(
    room: InternalRoom,
    text: string,
    channel: "public" | "monsters" = "public"
  ): void {
    const msg: ChatMessage = {
      id: uid(),
      senderId: "system",
      senderName: "Barrio Narrator",
      senderIsBot: false,
      channel: channel === "monsters" ? "monsters" : "system",
      text,
      timestamp: Date.now(),
    };
    if (channel === "monsters") {
      room.monsterMessages.push(msg);
      if (room.monsterMessages.length > 80) room.monsterMessages.shift();
    } else {
      room.publicMessages.push(msg);
      if (room.publicMessages.length > 150) room.publicMessages.shift();
    }
  }

  private addPrivateNote(
    room: InternalRoom,
    playerId: string,
    note: Omit<PrivateNote, "id">
  ): void {
    const list = room.privateNotes.get(playerId) ?? [];
    list.push({ id: uid(), ...note });
    room.privateNotes.set(playerId, list);
  }

  public getRoomPlayerSockets(roomCode: string): Array<{ playerId: string; socketId: string }> {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return [];
    return room.players
      .filter((p) => !p.isBot && p.socketId)
      .map((p) => ({ playerId: p.id, socketId: p.socketId! }));
  }

  private getNeighborIds(
    room: InternalRoom,
    playerId: string
  ): { leftId: string | null; rightId: string | null } {
    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1 || room.players.length < 2) {
      return { leftId: null, rightId: null };
    }
    const n = room.players.length;
    let leftId: string | null = null;
    for (let step = 1; step < n; step++) {
      const candidate = room.players[(idx - step + n) % n];
      if (candidate.alive && candidate.id !== playerId) {
        leftId = candidate.id;
        break;
      }
    }
    let rightId: string | null = null;
    for (let step = 1; step < n; step++) {
      const candidate = room.players[(idx + step) % n];
      if (candidate.alive && candidate.id !== playerId) {
        rightId = candidate.id;
        break;
      }
    }
    return { leftId, rightId };
  }

  public getClientState(roomCode: string, playerId: string): ClientGameState | null {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return null;
    const self = room.players.find((p) => p.id === playerId);
    if (!self) return null;

    const selfIsMonster = isMonsterRole(self.role);
    const modPeek =
      self.isHost && room.settings.modMode && room.settings.modPeekAllRoles;
    const showAllRoles = room.phase === "game_over" || modPeek;

    const players: ClientPlayerView[] = room.players.map((p) => {
      let revealedRole: RoleId | null = null;
      if (showAllRoles) {
        revealedRole = p.role;
      } else if (p.id === self.id) {
        revealedRole = p.role;
      } else if (!p.alive && room.settings.revealRoleOnDeath) {
        revealedRole = p.role;
      }

      const showAfterlife =
        showAllRoles || p.id === self.id;

      return {
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        isHost: p.isHost,
        connected: p.connected,
        alive: p.alive,
        readyForNext: p.readyForNext,
        avatarSeed: p.avatarSeed,
        revealedRole,
        afterlifeForm: showAfterlife ? (p.afterlifeForm ?? null) : null,
        eliminatedOnDay: p.eliminatedOnDay,
        eliminatedBy: p.eliminatedBy,
      };
    });

    // Blind pack: monsters NEVER see who fellow monsters are — only how many are alive!
    const aliveMonsterCount =
      selfIsMonster || showAllRoles
        ? room.players.filter((p) => p.alive && isMonsterRole(p.role)).length
        : null;

    const selfNightAction = room.nightActions.get(self.id);
    const aliveHumans = room.players.filter((p) => !p.isBot && p.alive);
    const { leftId, rightId } = this.getNeighborIds(room, self.id);

    const nightExpectedActors = room.players.filter(
      (p) =>
        p.alive ||
        (room.settings.enableAfterlife && !p.alive && Boolean(p.afterlifeForm))
    );
    const nightSubmittedCount = nightExpectedActors.filter((p) =>
      room.nightActions.has(p.id)
    ).length;
    const aliveAll = room.players.filter((p) => p.alive);
    const voteSubmittedCount = aliveAll.filter((p) =>
      Boolean(room.dayVotes[p.id])
    ).length;

    const clientSettings: RoomSettings = self.isHost
      ? room.settings
      : {
          ...room.settings,
          modMode: false,
          hostForcedRole: null,
          modPeekAllRoles: false,
          modPlayerRoles: {},
        };

    return {
      roomCode: room.roomCode,
      phase: room.phase,
      dayNumber: room.dayNumber,
      phaseEndsAt: room.phaseEndsAt,
      settings: clientSettings,
      selfId: self.id,
      selfRole: self.role,
      selfAlive: self.alive,
      selfAfterlifeForm: self.afterlifeForm ?? null,
      selfAngelShieldUsed: Boolean(self.angelShieldUsed),
      selfAngelWardUsed: Boolean(self.angelWardUsed),
      selfLadyHauntUsed: Boolean(self.ladyHauntUsed),
      selfLadyFogUsed: Boolean(self.ladyFogUsed),
      selfLunasUsed: Boolean(self.lunasUsed),
      selfKulamUsed: Boolean(self.kulamUsed),
      selfMaritesLeftUsed: Boolean(self.maritesLeftUsed),
      selfMaritesRightUsed: Boolean(self.maritesRightUsed),
      selfLeftNeighborId: leftId,
      selfRightNeighborId: rightId,
      selfBabaylanAttemptsLeft: self.babaylanAttemptsLeft ?? 0,
      selfBabaylanPurifiedSomeone: Boolean(self.babaylanPurifiedSomeone),
      selfLastProtectedId: self.lastProtectedId ?? null,
      selfNightSubmitted: room.nightActions.has(self.id),
      selfNightTargetId: selfNightAction?.targetId ?? null,
      selfNightCenterIndices: selfNightAction?.centerIndices ?? null,
      selfNightActionType: selfNightAction?.actionType ?? null,
      revealedCenterCards: room.centerCards.map((roleId, idx) =>
        showAllRoles || self.maritesPeekedCenterIndices?.includes(idx)
          ? roleId
          : null
      ),
      selfVoteTargetId: room.dayVotes[self.id] ?? null,
      selfReadyToSkip: room.readyToSkipIds.has(self.id),
      readyToSkipCount: room.readyToSkipIds.size,
      aliveHumanCount: aliveHumans.length,
      nightSubmittedCount,
      nightExpectedCount: nightExpectedActors.length,
      voteSubmittedCount,
      voteExpectedCount: aliveAll.length,
      players,
      aliveMonsterCount,
      monstersHungover:
        room.phase === "night" &&
        room.monstersHungoverNight === room.dayNumber &&
        (selfIsMonster || showAllRoles),
      monsterTeammates: [],
      monsterKillVotes: {},
      dayVotes:
        room.phase === "day_vote" || room.phase === "game_over"
          ? { ...room.dayVotes }
          : {},
      currentEvent: room.currentEvent,
      lastNightReport: room.lastNightReport,
      pendingTanodId: room.pendingTanodId,
      publicMessages: room.publicMessages,
      monsterMessages: [],
      privateNotes: room.privateNotes.get(self.id) ?? [],
      winner: room.winner,
    };
  }

  public createRoom(
    hostName: string,
    playerId: string,
    socketId: string,
    options?: {
      autoBotCount?: number;
      autoStart?: boolean;
      modMode?: boolean;
      hostForcedRole?: RoleId | null;
      modPeekAllRoles?: boolean;
    }
  ): { roomCode: string } {
    const cleanName = hostName.trim().slice(0, 20) || "Player 1";
    const roomCode = generateRoomCode(new Set(this.rooms.keys()));

    const host: Player = {
      id: playerId,
      socketId,
      name: cleanName,
      isBot: false,
      isHost: true,
      connected: true,
      alive: true,
      role: null,
      readyForNext: false,
      avatarSeed: Math.floor(Math.random() * 10000),
    };

    const modMode = Boolean(options?.modMode);
    const forcedRole =
      modMode && options?.hostForcedRole && options.hostForcedRole in ROLES
        ? options.hostForcedRole
        : null;

    const room: InternalRoom = {
      roomCode,
      phase: "lobby",
      dayNumber: 0,
      phaseEndsAt: null,
      settings: {
        ...DEFAULT_SETTINGS,
        modMode,
        hostForcedRole: forcedRole,
        modPeekAllRoles: modMode ? Boolean(options?.modPeekAllRoles) : false,
      },
      players: [host],
      centerCards: [],
      monstersHungoverNight: null,
      botMemories: new Map(),
      nightActions: new Map(),
      monsterKillVotes: {},
      dayVotes: {},
      readyToSkipIds: new Set(),
      currentEvent: "calm",
      lastNightReport: null,
      pendingTanodId: null,
      afterTanodPhase: null,
      publicMessages: [],
      monsterMessages: [],
      privateNotes: new Map(),
      winner: null,
      phaseTimer: null,
      botTimers: [],
      lastActivity: Date.now(),
    };

    this.rooms.set(roomCode, room);
    this.socketToPlayer.set(socketId, { roomCode, playerId });

    this.addSystemMessage(
      room,
      `Welcome to Barangay Takipsilim! Share room code ${roomCode} or add AI bots to fill the table.`
    );

    if (options?.autoBotCount && options.autoBotCount > 0) {
      const count = Math.min(11, Math.max(1, options.autoBotCount));
      for (let i = 0; i < count; i++) {
        this.addBotInternal(room);
      }
    }

    if (options?.autoStart && room.players.length >= 5) {
      this.startGameInternal(room);
    } else {
      this.broadcast(room);
    }

    return { roomCode };
  }

  public joinRoom(
    rawCode: string,
    playerName: string,
    playerId: string,
    socketId: string
  ): { ok: true; roomCode: string } | { ok: false; error: string } {
    const roomCode = rawCode.trim().toUpperCase();
    const room = this.rooms.get(roomCode);
    if (!room) {
      return { ok: false, error: `Room "${roomCode}" not found. Check the code and try again!` };
    }

    const existing = room.players.find((p) => p.id === playerId);
    if (existing) {
      existing.socketId = socketId;
      existing.connected = true;
      if (playerName.trim()) {
        existing.name = playerName.trim().slice(0, 20);
      }
      this.socketToPlayer.set(socketId, { roomCode, playerId });
      this.broadcast(room);
      return { ok: true, roomCode };
    }

    if (room.phase !== "lobby") {
      return {
        ok: false,
        error: "That match has already started! Wait for the next round or ask the host to restart.",
      };
    }

    if (room.players.length >= room.settings.maxPlayers) {
      // If there's a bot, replace one bot so a real friend can join!
      const botIndex = room.players.findIndex((p) => p.isBot);
      if (botIndex >= 0) {
        room.players.splice(botIndex, 1);
      } else {
        return { ok: false, error: "This barrio is already full (12 players max)." };
      }
    }

    const cleanName = playerName.trim().slice(0, 20) || `Villager ${room.players.length + 1}`;
    const duplicateName = room.players.some(
      (p) => p.name.toLowerCase() === cleanName.toLowerCase()
    );
    const finalName = duplicateName ? `${cleanName} ${room.players.length + 1}` : cleanName;

    room.players.push({
      id: playerId,
      socketId,
      name: finalName,
      isBot: false,
      isHost: false,
      connected: true,
      alive: true,
      role: null,
      readyForNext: false,
      avatarSeed: Math.floor(Math.random() * 10000),
    });

    this.socketToPlayer.set(socketId, { roomCode, playerId });
    this.addSystemMessage(room, `${finalName} walked into the barrio!`);
    this.broadcast(room);
    return { ok: true, roomCode };
  }

  public handleDisconnect(socketId: string): void {
    const ref = this.socketToPlayer.get(socketId);
    if (!ref) return;
    this.socketToPlayer.delete(socketId);
    const room = this.rooms.get(ref.roomCode);
    if (!room) return;
    const player = room.players.find((p) => p.id === ref.playerId);
    if (!player) return;
    // Only mark disconnected if this socket is still their active socket
    if (player.socketId === socketId) {
      player.connected = false;
      player.socketId = null;
      this.broadcast(room);
    }
  }

  public leaveRoom(roomCode: string, playerId: string): void {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return;
    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;
    const [removed] = room.players.splice(idx, 1);
    if (removed.socketId) {
      this.socketToPlayer.delete(removed.socketId);
    }

    const remainingHumans = room.players.filter((p) => !p.isBot);
    if (remainingHumans.length === 0) {
      this.clearAllTimers(room);
      this.rooms.delete(room.roomCode);
      return;
    }

    if (removed.isHost) {
      remainingHumans[0].isHost = true;
    }
    delete room.settings.modPlayerRoles[removed.id];

    this.addSystemMessage(room, `${removed.name} left the barrio.`);
    this.broadcast(room);
  }

  private addBotInternal(room: InternalRoom): boolean {
    if (room.players.length >= room.settings.maxPlayers) return false;
    const usedNames = new Set(room.players.map((p) => p.name.toLowerCase()));
    const available = BOT_NAMES.filter((n) => !usedNames.has(n.toLowerCase()));
    const botName =
      available.length > 0
        ? pickRandom(available)
        : `Bot ${room.players.length + 1}`;
    const botId = `bot_${uid()}`;
    room.players.push({
      id: botId,
      socketId: null,
      name: botName,
      isBot: true,
      isHost: false,
      connected: true,
      alive: true,
      role: null,
      readyForNext: true,
      avatarSeed: Math.floor(Math.random() * 10000),
    });
    return true;
  }

  public addBot(roomCode: string, requesterId: string): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { ok: false, error: "Room not found." };
    const req = room.players.find((p) => p.id === requesterId);
    if (!req?.isHost || room.phase !== "lobby") {
      return { ok: false, error: "Only the host can add AI bots in the lobby." };
    }
    if (!this.addBotInternal(room)) {
      return { ok: false, error: "Room is already at max players (12)." };
    }
    this.broadcast(room);
    return { ok: true };
  }

  public removeBot(
    roomCode: string,
    requesterId: string,
    botId?: string
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { ok: false, error: "Room not found." };
    const req = room.players.find((p) => p.id === requesterId);
    if (!req?.isHost || room.phase !== "lobby") {
      return { ok: false, error: "Only the host can remove bots in the lobby." };
    }
    const idx = botId
      ? room.players.findIndex((p) => p.isBot && p.id === botId)
      : [...room.players].reverse().findIndex((p) => p.isBot);

    if (idx < 0) return { ok: false, error: "No AI bot to remove." };
    const realIdx = botId ? idx : room.players.length - 1 - idx;
    const [removedBot] = room.players.splice(realIdx, 1);
    if (removedBot) {
      delete room.settings.modPlayerRoles[removedBot.id];
    }
    this.broadcast(room);
    return { ok: true };
  }

  public fillBotsToTarget(
    roomCode: string,
    requesterId: string,
    targetCount: number
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { ok: false, error: "Room not found." };
    const req = room.players.find((p) => p.id === requesterId);
    if (!req?.isHost || room.phase !== "lobby") {
      return { ok: false, error: "Only the host can modify bots in the lobby." };
    }
    const clamped = Math.max(5, Math.min(12, targetCount));
    while (room.players.length < clamped) {
      if (!this.addBotInternal(room)) break;
    }
    this.broadcast(room);
    return { ok: true };
  }

  public updateSettings(
    roomCode: string,
    requesterId: string,
    partial: Partial<RoomSettings>
  ): void {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return;
    const req = room.players.find((p) => p.id === requesterId);
    if (!req?.isHost || room.phase !== "lobby") return;

    let nextCustomDeck = room.settings.customDeck;
    if ("customDeck" in partial) {
      if (partial.customDeck === null) {
        nextCustomDeck = null;
      } else if (Array.isArray(partial.customDeck)) {
        nextCustomDeck = partial.customDeck
          .filter((r): r is RoleId => r in ROLES)
          .slice(0, 12);
      }
    }

    let nextForcedRole = room.settings.hostForcedRole;
    if ("hostForcedRole" in partial) {
      if (partial.hostForcedRole === null) {
        nextForcedRole = null;
      } else if (partial.hostForcedRole && partial.hostForcedRole in ROLES) {
        nextForcedRole = partial.hostForcedRole;
      }
    }

    const nextModMode = partial.modMode ?? room.settings.modMode;

    let nextModPlayerRoles: Record<string, RoleId> = nextModMode
      ? { ...room.settings.modPlayerRoles }
      : {};
    if (nextModMode && "modPlayerRoles" in partial && partial.modPlayerRoles) {
      const validPlayerIds = new Set(room.players.map((p) => p.id));
      nextModPlayerRoles = {};
      for (const [pid, r] of Object.entries(partial.modPlayerRoles)) {
        if (validPlayerIds.has(pid) && r in ROLES) {
          nextModPlayerRoles[pid] = r;
        }
      }
    }

    room.settings = {
      ...room.settings,
      ...partial,
      modMode: nextModMode,
      hostForcedRole: nextModMode ? nextForcedRole : null,
      modPeekAllRoles: nextModMode
        ? (partial.modPeekAllRoles ?? room.settings.modPeekAllRoles)
        : false,
      modPlayerRoles: nextModPlayerRoles,
      customDeck: nextCustomDeck,
      nightDurationSec: Math.max(
        15,
        Math.min(90, partial.nightDurationSec ?? room.settings.nightDurationSec)
      ),
      discussionDurationSec: Math.max(
        25,
        Math.min(180, partial.discussionDurationSec ?? room.settings.discussionDurationSec)
      ),
      voteDurationSec: Math.max(
        15,
        Math.min(90, partial.voteDurationSec ?? room.settings.voteDurationSec)
      ),
    };
    this.broadcast(room);
  }

  public startGame(
    roomCode: string,
    requesterId: string
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { ok: false, error: "Room not found." };
    const req = room.players.find((p) => p.id === requesterId);
    if (!req?.isHost) return { ok: false, error: "Only the host can start the game." };
    if (room.players.length < 5) {
      return {
        ok: false,
        error: "Need at least 5 players to start! Add AI bots or invite friends.",
      };
    }

    if (room.settings.customDeck !== null) {
      const deck = room.settings.customDeck;
      if (deck.length !== room.players.length) {
        return {
          ok: false,
          error: `Custom Role Deck has ${deck.length} card${deck.length === 1 ? "" : "s"}, but there are ${room.players.length} players. Match the card count or switch back to Auto Balanced!`,
        };
      }
      const monsterCount = deck.filter((r) => isMonsterRole(r)).length;
      const nonMonsterCount = deck.length - monsterCount;
      if (monsterCount < 1) {
        return {
          ok: false,
          error:
            "Custom Role Deck needs at least 1 Monster (Manananggal, Tiktik, or Sigbin)!",
        };
      }
      if (monsterCount >= nonMonsterCount) {
        return {
          ok: false,
          error: "Too many Monsters! Monsters must be fewer than the Barrio + Neutral players.",
        };
      }
    }

    this.startGameInternal(room);
    return { ok: true };
  }

  public returnToLobby(roomCode: string, requesterId: string): void {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return;
    const req = room.players.find((p) => p.id === requesterId);
    if (!req?.isHost) return;
    this.clearAllTimers(room);
    room.phase = "lobby";
    room.dayNumber = 0;
    room.phaseEndsAt = null;
    room.winner = null;
    room.centerCards = [];
    room.lastNightReport = null;
    room.pendingTanodId = null;
    room.afterTanodPhase = null;
    room.nightActions.clear();
    room.monsterKillVotes = {};
    room.dayVotes = {};
    room.readyToSkipIds.clear();
    room.privateNotes.clear();
    room.monsterMessages = [];
    for (const p of room.players) {
      p.alive = true;
      p.role = null;
      p.readyForNext = p.isBot;
      p.lastProtectedId = null;
      p.lunasUsed = false;
      p.kulamUsed = false;
      p.maritesLeftUsed = false;
      p.maritesRightUsed = false;
      p.maritesPeekedCenterIndices = [];
      p.babaylanAttemptsLeft = 2;
      p.babaylanPurifiedSomeone = false;
      p.afterlifeForm = null;
      p.angelShieldUsed = false;
      p.angelWardUsed = false;
      p.ladyHauntUsed = false;
      p.ladyFogUsed = false;
      p.eliminatedOnDay = undefined;
      p.eliminatedBy = undefined;
    }
    this.addSystemMessage(room, "Returned to the barrio lobby. Ready for another round!");
    this.broadcast(room);
  }

  private startGameInternal(room: InternalRoom): void {
    this.clearAllTimers(room);

    const baseDeck =
      room.settings.customDeck &&
      room.settings.customDeck.length === room.players.length
        ? [...room.settings.customDeck]
        : buildRoleDeck(room.players.length);

    // Add 3 extra folklore cards to create the N + 3 pool (3 cards will sit face-down in the Center!)
    const extraCenterRoles = pickExtraCenterRoles(baseDeck);
    const fullPool: RoleId[] = [...baseDeck, ...extraCenterRoles];

    // Mod / Test Mode: apply secret per-player assignments (and/or hostForcedRole)!
    const assignedRoles = new Map<string, RoleId>();
    if (room.settings.modMode) {
      for (const [pid, r] of Object.entries(room.settings.modPlayerRoles)) {
        if (room.players.some((p) => p.id === pid) && r in ROLES) {
          assignedRoles.set(pid, r);
        }
      }
      if (room.settings.hostForcedRole) {
        const host = room.players.find((p) => p.isHost);
        if (host && !assignedRoles.has(host.id)) {
          assignedRoles.set(host.id, room.settings.hostForcedRole);
        }
      }
    }

    // Reserve assigned roles from the full N + 3 pool
    const remainingPool = [...fullPool];
    for (const forced of assignedRoles.values()) {
      const exactIdx = remainingPool.indexOf(forced);
      if (exactIdx >= 0) {
        remainingPool.splice(exactIdx, 1);
      } else {
        const wantMonster = isMonsterRole(forced);
        const factionIdx = remainingPool.findIndex(
          (r) => isMonsterRole(r) === wantMonster
        );
        if (factionIdx >= 0) {
          remainingPool.splice(factionIdx, 1);
        } else if (remainingPool.length > 0) {
          remainingPool.pop();
        }
      }
    }

    const unassignedCount = room.players.length - assignedRoles.size;
    // Shuffle until dealt player cards have >= 1 monster AND monsters < nonMonsters
    let shuffledPool = shuffle(remainingPool);
    for (let attempt = 0; attempt < 40; attempt++) {
      const candidatePlayerRoles: RoleId[] = [
        ...assignedRoles.values(),
        ...shuffledPool.slice(0, unassignedCount),
      ];
      const mCount = candidatePlayerRoles.filter((r) => isMonsterRole(r)).length;
      const nonMCount = candidatePlayerRoles.length - mCount;
      if (mCount >= 1 && mCount < nonMCount) {
        break;
      }
      shuffledPool = shuffle(remainingPool);
    }

    const dealtToUnassigned = shuffledPool.slice(0, unassignedCount);
    const centerThree = shuffledPool.slice(unassignedCount, unassignedCount + 3);
    while (centerThree.length < 3) {
      centerThree.push("lasinggero");
    }
    room.centerCards = centerThree;
    room.monstersHungoverNight = null;

    room.dayNumber = 0;
    room.winner = null;
    room.lastNightReport = null;
    room.pendingTanodId = null;
    room.afterTanodPhase = null;
    room.nightActions.clear();
    room.monsterKillVotes = {};
    room.dayVotes = {};
    room.readyToSkipIds.clear();
    room.publicMessages = [];
    room.monsterMessages = [];
    room.privateNotes.clear();
    room.botMemories.clear();

    let remCursor = 0;
    room.players.forEach((p) => {
      p.role = assignedRoles.get(p.id) ?? dealtToUnassigned[remCursor++] ?? "lasinggero";
      p.alive = true;
      p.readyForNext = p.isBot;
      p.lastProtectedId = null;
      p.lunasUsed = false;
      p.kulamUsed = false;
      p.maritesLeftUsed = false;
      p.maritesRightUsed = false;
      p.maritesPeekedCenterIndices = [];
      p.babaylanAttemptsLeft = 2;
      p.babaylanPurifiedSomeone = false;
      p.afterlifeForm = null;
      p.angelShieldUsed = false;
      p.angelWardUsed = false;
      p.ladyHauntUsed = false;
      p.ladyFogUsed = false;
      p.eliminatedOnDay = undefined;
      p.eliminatedBy = undefined;
      if (p.isBot) {
        room.botMemories.set(p.id, createBotMemory());
      }
    });

    room.phase = "role_reveal";
    const revealMs = 10_000;
    room.phaseEndsAt = room.settings.noTimerHostControl
      ? null
      : Date.now() + revealMs;

    this.addSystemMessage(
      room,
      "Twilight falls over Barangay Takipsilim. Inspect your secret creature card!"
    );

    this.broadcast(room);
    if (!room.settings.noTimerHostControl) {
      room.phaseTimer = setTimeout(() => this.startNight(room), revealMs);
    }
  }

  public hostAdvancePhase(
    roomCode: string,
    requesterId: string
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { ok: false, error: "Room not found." };
    const req = room.players.find((p) => p.id === requesterId);
    if (!req?.isHost) {
      return { ok: false, error: "Only the Host can manually advance phases." };
    }

    switch (room.phase) {
      case "role_reveal":
        this.clearAllTimers(room);
        this.startNight(room);
        return { ok: true };
      case "night":
        this.resolveNight(room);
        return { ok: true };
      case "dawn":
        this.proceedAfterDawn(room);
        return { ok: true };
      case "tanod_revenge":
        this.resolveTanodRevengeInternal(room, null);
        return { ok: true };
      case "day_discussion":
        this.clearAllTimers(room);
        this.startDayVote(room);
        return { ok: true };
      case "day_vote":
        this.resolveDayVote(room);
        return { ok: true };
      default:
        return { ok: false, error: "Cannot advance from this phase." };
    }
  }

  public markReady(roomCode: string, playerId: string): void {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    if (room.phase === "role_reveal") {
      player.readyForNext = true;
      const allHumansReady = room.players
        .filter((p) => !p.isBot && p.connected)
        .every((p) => p.readyForNext);
      if (allHumansReady && !room.settings.noTimerHostControl) {
        this.clearPhaseTimer(room);
        this.startNight(room);
        return;
      }
      this.broadcast(room);
      return;
    }

    if (room.phase === "dawn") {
      player.readyForNext = true;
      const allHumansReady = room.players
        .filter((p) => !p.isBot && p.connected)
        .every((p) => p.readyForNext);
      if (allHumansReady && !room.settings.noTimerHostControl) {
        this.clearPhaseTimer(room);
        this.proceedAfterDawn(room);
        return;
      }
      this.broadcast(room);
      return;
    }

    if (room.phase === "day_discussion" && player.alive) {
      if (room.readyToSkipIds.has(player.id)) {
        room.readyToSkipIds.delete(player.id);
      } else {
        room.readyToSkipIds.add(player.id);
      }
      const aliveHumans = room.players.filter((p) => !p.isBot && p.alive && p.connected);
      if (
        !room.settings.noTimerHostControl &&
        aliveHumans.length > 0 &&
        aliveHumans.every((p) => room.readyToSkipIds.has(p.id))
      ) {
        this.clearAllTimers(room);
        this.startDayVote(room);
        return;
      }
      this.broadcast(room);
    }
  }

  private startNight(room: InternalRoom): void {
    this.clearAllTimers(room);
    room.dayNumber += 1;
    room.phase = "night";
    room.nightActions.clear();
    room.monsterKillVotes = {};
    room.dayVotes = {};
    room.readyToSkipIds.clear();

    // Pick night event (always calm on Night 1)
    if (room.dayNumber === 1 || !room.settings.enableBarrioEvents) {
      room.currentEvent = "calm";
    } else {
      const roll = Math.random();
      if (roll < 0.14) room.currentEvent = "brownout";
      else if (roll < 0.28) room.currentEvent = "blood_moon";
      else if (roll < 0.4) room.currentEvent = "full_moon";
      else room.currentEvent = "calm";
    }

    const durationMs = room.settings.nightDurationSec * 1000;
    room.phaseEndsAt = room.settings.noTimerHostControl
      ? null
      : Date.now() + durationMs;

    const eventBanner =
      room.currentEvent !== "calm"
        ? ` — ${EVENT_INFO[room.currentEvent].name}! ${EVENT_INFO[room.currentEvent].desc}`
        : "";
    this.addSystemMessage(
      room,
      `Night ${room.dayNumber} begins. Lock your nipa huts!${eventBanner}`
    );

    // Schedule AI bot night actions (living bots + afterlife spirit bots!)
    const canRepeatProtect = room.currentEvent === "full_moon";
    const isHangoverNight = room.monstersHungoverNight === room.dayNumber;
    const aliveBots = room.players.filter((p) => p.isBot && p.alive);
    aliveBots.forEach((bot, idx) => {
      const delay = 1400 + idx * 450 + Math.floor(Math.random() * 800);
      this.scheduleBotTimer(
        room,
        () => {
          if (room.phase !== "night") return;
          const mem = room.botMemories.get(bot.id) ?? createBotMemory();
          const action = pickBotNightAction(
            bot,
            room.players,
            mem,
            room.dayNumber,
            canRepeatProtect,
            isHangoverNight
          );
          room.nightActions.set(bot.id, action);

          if (action.actionType === "kill" && action.targetId && !isHangoverNight) {
            room.monsterKillVotes[bot.id] = action.targetId;
          }

          this.broadcast(room);
          this.checkNightEarlyResolve(room);
        },
        delay
      );
    });

    if (room.settings.enableAfterlife) {
      const spiritBots = room.players.filter(
        (p) => p.isBot && !p.alive && p.afterlifeForm
      );
      spiritBots.forEach((bot, idx) => {
        const delay = 1800 + idx * 400 + Math.floor(Math.random() * 600);
        this.scheduleBotTimer(
          room,
          () => {
            if (room.phase !== "night") return;
            const mem = room.botMemories.get(bot.id) ?? createBotMemory();
            const action = pickBotAfterlifeAction(bot, room.players, mem);
            room.nightActions.set(bot.id, action);
            this.broadcast(room);
            this.checkNightEarlyResolve(room);
          },
          delay
        );
      });
    }

    this.broadcast(room);
    if (!room.settings.noTimerHostControl) {
      room.phaseTimer = setTimeout(() => this.resolveNight(room), durationMs);
    }
  }

  public chooseAfterlife(
    roomCode: string,
    playerId: string,
    form: AfterlifeForm
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { ok: false, error: "Room not found." };
    if (!room.settings.enableAfterlife) {
      return { ok: false, error: "Afterlife powers are disabled in this room." };
    }
    if (room.phase === "lobby" || room.phase === "game_over") {
      return { ok: false, error: "Cannot choose an afterlife form right now." };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player || player.alive) {
      return { ok: false, error: "Only eliminated players can enter the Afterlife." };
    }
    if (player.afterlifeForm) {
      return { ok: false, error: "You already chose your Afterlife form!" };
    }

    player.afterlifeForm = form;
    this.addPrivateNote(room, player.id, {
      night: Math.max(1, room.dayNumber),
      title:
        form === "guardian_angel"
          ? "Ascended as Guardian Angel"
          : "Awakened as White Lady",
      message:
        form === "guardian_angel"
          ? "Each night you can aid the living Barrio with Divine Shield (1 use), Ward of Light (1 use), and Angel's Whisper!"
          : "Each night you can aid the Enkanto with Balete Haunt (1 use), Phantom Fog (1 use), and Eerie Chill!",
      tone: form === "guardian_angel" ? "success" : "warning",
    });

    this.addSystemMessage(
      room,
      "A departed soul refused to rest and chose a supernatural path in the afterlife..."
    );
    this.broadcast(room);
    return { ok: true };
  }

  private assignBotAfterlifeIfEnabled(room: InternalRoom, player: Player): void {
    if (!room.settings.enableAfterlife || !player.isBot || player.alive || player.afterlifeForm) {
      return;
    }
    player.afterlifeForm = pickBotAfterlifeForm(player);
  }

  public submitNightAction(
    roomCode: string,
    playerId: string,
    payload: NightActionPayload
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room || room.phase !== "night") {
      return { ok: false, error: "Not currently Night phase." };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player || !player.role) {
      return { ok: false, error: "Player not found." };
    }

    // Dead player acting as Guardian Angel or White Lady
    if (!player.alive) {
      if (!room.settings.enableAfterlife || !player.afterlifeForm) {
        return {
          ok: false,
          error: "Choose Guardian Angel or White Lady first to use afterlife powers!",
        };
      }
      if (player.afterlifeForm === "guardian_angel") {
        if (payload.actionType === "angel_shield" && player.angelShieldUsed) {
          return { ok: false, error: "You already used your Divine Shield!" };
        }
        if (payload.actionType === "angel_ward" && player.angelWardUsed) {
          return { ok: false, error: "You already used your Ward of Light!" };
        }
        if (
          !["angel_shield", "angel_ward", "angel_omen", "skip"].includes(
            payload.actionType
          )
        ) {
          return { ok: false, error: "Invalid Guardian Angel action." };
        }
      } else {
        if (payload.actionType === "lady_haunt" && player.ladyHauntUsed) {
          return { ok: false, error: "You already used your Balete Haunt!" };
        }
        if (payload.actionType === "lady_fog" && player.ladyFogUsed) {
          return { ok: false, error: "You already used your Phantom Fog!" };
        }
        if (
          !["lady_haunt", "lady_fog", "lady_chill", "skip"].includes(
            payload.actionType
          )
        ) {
          return { ok: false, error: "Invalid White Lady action." };
        }
      }

      room.nightActions.set(player.id, payload);
      this.broadcast(room);
      this.checkNightEarlyResolve(room);
      return { ok: true };
    }

    // Lambanog Hangover blocks all Kampon ng Dilim kill attempts on the following night!
    if (
      room.monstersHungoverNight === room.dayNumber &&
      isMonsterRole(player.role) &&
      payload.actionType === "kill"
    ) {
      return {
        ok: false,
        error:
          "Lambanog Hangover! Kampon ng Dilim drank the Lasinggero's blood and cannot kill anyone tonight!",
      };
    }

    // Blood Moon weakens Albularyo garlic shield!
    if (
      player.role === "albularyo" &&
      payload.actionType === "protect" &&
      room.currentEvent === "blood_moon"
    ) {
      return {
        ok: false,
        error:
          "Pulang Buwan (Blood Moon)! Your garlic shield is weakened and cannot protect anyone tonight!",
      };
    }

    // Validate Albularyo repeat protect rule (unless Full Moon)
    if (
      player.role === "albularyo" &&
      payload.actionType === "protect" &&
      room.currentEvent !== "full_moon" &&
      payload.targetId &&
      payload.targetId === player.lastProtectedId
    ) {
      return {
        ok: false,
        error: "You cannot protect the same villager two nights in a row!",
      };
    }

    if (player.role === "mangkukulam") {
      if (payload.actionType === "convert" && player.kulamUsed) {
        return { ok: false, error: "You already used your Enkanto Kulam curse!" };
      }
    }

    if (player.role === "marites") {
      if (payload.actionType === "peek_center") {
        const indices = payload.centerIndices;
        if (
          !indices ||
          indices.length !== 2 ||
          indices[0] === indices[1] ||
          indices.some((i) => i < 0 || i > 2)
        ) {
          return {
            ok: false,
            error: "Pick exactly 2 different Center Cards (from the 3 in the center)!",
          };
        }
      } else if (payload.actionType === "peek_player") {
        if (!payload.targetId || payload.targetId === player.id) {
          return { ok: false, error: "Pick another living player to peek at!" };
        }
      }
    }

    if (player.role === "babaylan") {
      if (
        payload.actionType === "purify" &&
        ((player.babaylanAttemptsLeft ?? 0) <= 0 || player.babaylanPurifiedSomeone)
      ) {
        return { ok: false, error: "No Sacred Purification attempts left!" };
      }
    }

    room.nightActions.set(player.id, payload);
    if (
      (player.role === "manananggal" ||
        player.role === "tiktik" ||
        player.role === "sigbin") &&
      payload.actionType === "kill" &&
      payload.targetId
    ) {
      room.monsterKillVotes[player.id] = payload.targetId;
    } else {
      delete room.monsterKillVotes[player.id];
    }

    this.broadcast(room);
    this.checkNightEarlyResolve(room);
    return { ok: true };
  }

  private checkNightEarlyResolve(room: InternalRoom): void {
    if (room.phase !== "night") return;
    if (room.settings.noTimerHostControl) return;
    const activeActors = room.players.filter(
      (p) =>
        p.alive ||
        (room.settings.enableAfterlife && !p.alive && Boolean(p.afterlifeForm))
    );
    const allHumansSubmitted = activeActors
      .filter((p) => !p.isBot && p.connected)
      .every((p) => room.nightActions.has(p.id));
    const allBotsSubmitted = activeActors
      .filter((p) => p.isBot)
      .every((p) => room.nightActions.has(p.id));

    if (allHumansSubmitted && allBotsSubmitted) {
      this.clearAllTimers(room);
      // Small dramatic beat (800ms) so the player sees confirmation before Dawn
      room.phaseTimer = setTimeout(() => this.resolveNight(room), 800);
    }
  }

  private resolveNight(room: InternalRoom): void {
    if (room.phase !== "night") return;
    this.clearAllTimers(room);

    // Track visits for Marites: targetId -> Set of visitor playerIds
    const visits = new Map<string, Set<string>>();
    const recordVisit = (visitorId: string, targetId: string | null) => {
      if (!targetId || visitorId === targetId) return;
      const set = visits.get(targetId) ?? new Set<string>();
      set.add(visitorId);
      visits.set(targetId, set);
    };

    // Reset bot last-night save flags
    for (const mem of room.botMemories.values()) {
      mem.albularyoSavedLastNight = null;
    }

    // 0. Afterlife Spirits (Guardian Angel & White Lady)
    const wardedFromSabotage = new Set<string>();
    const protectedByAngel = new Map<string, Player>(); // targetId -> Guardian Angel
    const blockedPlayerIds = new Set<string>();
    const foggedPlayerIds = new Set<string>();

    if (room.settings.enableAfterlife) {
      // Guardian Angels act first (Ward of Light, Divine Shield, Angel's Whisper)
      const angels = room.players.filter(
        (p) => !p.alive && p.afterlifeForm === "guardian_angel"
      );
      for (const angel of angels) {
        const act = room.nightActions.get(angel.id);
        if (!act?.targetId) continue;
        const target = room.players.find((p) => p.id === act.targetId && p.alive);
        if (!target) continue;

        if (act.actionType === "angel_shield" && !angel.angelShieldUsed) {
          angel.angelShieldUsed = true;
          protectedByAngel.set(target.id, angel);
          this.addPrivateNote(room, angel.id, {
            night: room.dayNumber,
            title: "Divine Shield Cast",
            message: `You wrapped ${target.name} in golden wings for tonight.`,
            tone: "success",
          });
        } else if (act.actionType === "angel_ward" && !angel.angelWardUsed) {
          angel.angelWardUsed = true;
          wardedFromSabotage.add(target.id);
          this.addPrivateNote(room, angel.id, {
            night: room.dayNumber,
            title: "Ward of Light Cast",
            message: `You blessed ${target.name} against Sigbin sabotage and White Lady haunts tonight.`,
            tone: "success",
          });
        } else if (act.actionType === "angel_omen") {
          this.addPrivateNote(room, target.id, {
            night: room.dayNumber,
            title: "Angel's Whisper",
            message:
              "A warm golden breeze drifted past your window. A Guardian Angel is watching over the Barrio—stay sharp!",
            tone: "info",
          });
          this.addPrivateNote(room, angel.id, {
            night: room.dayNumber,
            title: "Whisper Sent",
            message: `You sent a comforting Guardian Angel omen to ${target.name}.`,
            tone: "info",
          });
        }
      }

      // White Ladies act next (Balete Haunt, Phantom Fog, Eerie Chill)
      const ladies = room.players.filter(
        (p) => !p.alive && p.afterlifeForm === "white_lady"
      );
      for (const lady of ladies) {
        const act = room.nightActions.get(lady.id);
        if (!act?.targetId) continue;
        const target = room.players.find((p) => p.id === act.targetId && p.alive);
        if (!target) continue;

        if (act.actionType === "lady_haunt" && !lady.ladyHauntUsed) {
          lady.ladyHauntUsed = true;
          if (wardedFromSabotage.has(target.id)) {
            this.addPrivateNote(room, target.id, {
              night: room.dayNumber,
              title: "Haunt Repelled!",
              message:
                "A White Lady tried to haunt your hut, but a Guardian Angel's Ward of Light chased her back to the balete tree!",
              tone: "success",
            });
            this.addPrivateNote(room, lady.id, {
              night: room.dayNumber,
              title: "Blocked by Light",
              message: `Your Balete Haunt on ${target.name} was repelled by a Guardian Angel's Ward of Light!`,
              tone: "warning",
            });
          } else {
            blockedPlayerIds.add(target.id);
            this.addPrivateNote(room, target.id, {
              night: room.dayNumber,
              title: "Haunted by a White Lady!",
              message:
                "A floating White Lady tapped on your capiz window at 3 AM! You hid under the blanket and your night power failed!",
              tone: "warning",
            });
            this.addPrivateNote(room, lady.id, {
              night: room.dayNumber,
              title: "Balete Haunt Succeeded",
              message: `You terrified ${target.name} and jammed their night power!`,
              tone: "danger",
            });
          }
        } else if (act.actionType === "lady_fog" && !lady.ladyFogUsed) {
          lady.ladyFogUsed = true;
          foggedPlayerIds.add(target.id);
          this.addPrivateNote(room, lady.id, {
            night: room.dayNumber,
            title: "Phantom Fog Deployed",
            message: `You wrapped ${target.name} in thick Balete mist—hiding them from Babaylan's Tawas and Marites's binoculars!`,
            tone: "warning",
          });
        } else if (act.actionType === "lady_chill") {
          this.addPrivateNote(room, target.id, {
            night: room.dayNumber,
            title: "Eerie Chill from Balete Drive",
            message:
              "You swore you saw a pale figure floating past your porch... Wait, why is your electric fan spinning backward?!",
            tone: "warning",
          });
          this.addPrivateNote(room, lady.id, {
            night: room.dayNumber,
            title: "Eerie Chill Sent",
            message: `You gave ${target.name} goosebumps in the middle of the night.`,
            tone: "info",
          });
        }
      }
    }

    // 1. Sigbin roleblock
    const sigbin = room.players.find((p) => p.alive && p.role === "sigbin");
    if (sigbin && !blockedPlayerIds.has(sigbin.id)) {
      const sigAction = room.nightActions.get(sigbin.id);
      if (sigAction?.actionType === "block" && sigAction.targetId) {
        recordVisit(sigbin.id, sigAction.targetId);
        if (wardedFromSabotage.has(sigAction.targetId)) {
          this.addPrivateNote(room, sigAction.targetId, {
            night: room.dayNumber,
            title: "Sigbin Repelled!",
            message:
              "A Sigbin tried to scramble your gear, but a Guardian Angel's Ward of Light sent it tumbling away!",
            tone: "success",
          });
        } else {
          blockedPlayerIds.add(sigAction.targetId);
          this.addPrivateNote(room, sigAction.targetId, {
            night: room.dayNumber,
            title: "Sabotaged by a Sigbin!",
            message:
              "A bizarre backward-walking creature scrambled your ritual last night. Your night power failed!",
            tone: "warning",
          });
        }
      }
    }

    const protectedByGarlic = new Set<string>();
    let albularyoActor: Player | null = null;
    let albularyoTargetId: string | null = null;

    // 2. Albularyo protection (disabled during Blood Moon!)
    const albularyo = room.players.find((p) => p.alive && p.role === "albularyo");
    if (
      albularyo &&
      !blockedPlayerIds.has(albularyo.id) &&
      room.currentEvent !== "blood_moon"
    ) {
      const act = room.nightActions.get(albularyo.id);
      if (act?.actionType === "protect" && act.targetId) {
        protectedByGarlic.add(act.targetId);
        albularyo.lastProtectedId = act.targetId;
        albularyoActor = albularyo;
        albularyoTargetId = act.targetId;
        recordVisit(albularyo.id, act.targetId);
      } else {
        albularyo.lastProtectedId = null;
      }
    }

    // 3. Monster Kill tally (disabled if Monsters are suffering a Lasinggero Lambanog Hangover!)
    const isHangoverNight = room.monstersHungoverNight === room.dayNumber;
    const aliveMonsters = room.players.filter((p) => p.alive && isMonsterRole(p.role));
    const killTally = new Map<string, number>();
    if (!isHangoverNight) {
      for (const m of aliveMonsters) {
        if (blockedPlayerIds.has(m.id)) continue;
        const votedTarget = room.monsterKillVotes[m.id];
        if (votedTarget) {
          const targetPlayer = room.players.find((p) => p.id === votedTarget && p.alive);
          if (targetPlayer && !isMonsterRole(targetPlayer.role)) {
            killTally.set(votedTarget, (killTally.get(votedTarget) ?? 0) + 1);
          }
        }
      }
    }

    let monsterVictimId: string | null = null;
    if (killTally.size > 0) {
      let maxVotes = 0;
      let topTargets: string[] = [];
      for (const [tid, count] of killTally.entries()) {
        if (count > maxVotes) {
          maxVotes = count;
          topTargets = [tid];
        } else if (count === maxVotes) {
          topTargets.push(tid);
        }
      }
      monsterVictimId = pickRandom(topTargets);
    }

    const primaryKiller =
      aliveMonsters.find((m) => m.role === "manananggal") ??
      aliveMonsters.find((m) => m.role === "tiktik") ??
      aliveMonsters[0];
    if (primaryKiller && monsterVictimId) {
      recordVisit(primaryKiller.id, monsterVictimId);
    }

    // Resolve monster attack deaths & saves first
    const deaths: NightReport["deaths"] = [];
    let savedCount = 0;

    if (monsterVictimId) {
      const victim = room.players.find((p) => p.id === monsterVictimId && p.alive);
      if (victim) {
        const angelSaver = protectedByAngel.get(victim.id);
        const isSaved = protectedByGarlic.has(victim.id) || Boolean(angelSaver);
        if (isSaved) {
          savedCount += 1;
          if (albularyoActor && albularyoTargetId === victim.id) {
            this.addPrivateNote(room, albularyoActor.id, {
              night: room.dayNumber,
              title: "Garlic Shield Worked!",
              message: `Your Ilocos garlic and sacred lana oil repelled a monster attack on ${victim.name} last night!`,
              tone: "success",
            });
            if (albularyoActor.isBot) {
              const mem = room.botMemories.get(albularyoActor.id);
              if (mem) {
                mem.albularyoSavedLastNight = victim.id;
                mem.knownBarrio.add(victim.id);
              }
            }
          }
          if (angelSaver) {
            this.addPrivateNote(room, angelSaver.id, {
              night: room.dayNumber,
              title: "Miracle Save!",
              message: `Your Divine Shield deflected a Kampon ng Dilim attack on ${victim.name} last night!`,
              tone: "success",
            });
            this.addPrivateNote(room, victim.id, {
              night: room.dayNumber,
              title: "Saved by a Guardian Angel!",
              message:
                "Golden wings flashed outside your nipa hut! A Guardian Angel shielded you from a monster attack last night!",
              tone: "success",
            });
          }
        } else {
          victim.alive = false;
          victim.eliminatedOnDay = room.dayNumber;
          victim.eliminatedBy = "Kampon ng Dilim";
          this.assignBotAfterlifeIfEnabled(room, victim);
          deaths.push({
            playerId: victim.id,
            playerName: victim.name,
            role: room.settings.revealRoleOnDeath ? victim.role : null,
            cause: "Attacked by Kampon ng Dilim",
          });

          // Lasinggero passive: killing them gives Kampon ng Dilim a Lambanog Hangover on the next Night!
          if (victim.role === "lasinggero") {
            const hangoverNight = room.dayNumber + 1;
            room.monstersHungoverNight = hangoverNight;
            this.addPrivateNote(room, victim.id, {
              night: room.dayNumber,
              title: "Lambanog Revenge Triggered!",
              message: `Cheers from beyond! Your 100-proof lambanog blood just gave Kampon ng Dilim a massive hangover—the monsters CANNOT kill anyone on Night ${hangoverNight}!`,
              tone: "success",
            });
            for (const m of room.players) {
              if (m.alive && isMonsterRole(m.role)) {
                this.addPrivateNote(room, m.id, {
                  night: room.dayNumber,
                  title: "LAMBANOG HANGOVER WARNING!",
                  message: `Uh oh... your victim was a Lasinggero! Their 100-proof lambanog blood left Kampon ng Dilim violently dizzy—you CANNOT kill anyone on Night ${hangoverNight}!`,
                  tone: "warning",
                });
              }
            }
          }
        }
      }
    }

    // 4. Mangkukulam: Turn a living villager into an Enkanto (Tiktik)!
    const witch = room.players.find((p) => p.alive && p.role === "mangkukulam");
    if (witch && !blockedPlayerIds.has(witch.id)) {
      const act = room.nightActions.get(witch.id);
      if (act?.actionType === "convert" && act.targetId && !witch.kulamUsed) {
        const target = room.players.find((p) => p.id === act.targetId && p.alive);
        if (target) {
          recordVisit(witch.id, target.id);
          if (isMonsterRole(target.role)) {
            witch.kulamUsed = true;
            this.addPrivateNote(room, witch.id, {
              night: room.dayNumber,
              title: "Kulam Wasted — Already an Enkanto!",
              message: `${target.name} already carries Kampon ng Dilim blood! Your curse had no effect and your one-time Kulam has been spent.`,
              tone: "warning",
            });
          } else {
            target.role = "tiktik";
            witch.kulamUsed = true;
            if (target.isBot) {
              room.botMemories.set(target.id, createBotMemory());
            }
            const newMonsterTotal = room.players.filter(
              (p) => p.alive && isMonsterRole(p.role)
            ).length;
            this.addPrivateNote(room, witch.id, {
              night: room.dayNumber,
              title: `Kulam Complete: ${target.name} Turned!`,
              message: `Dark magic surged! ${target.name} has been transformed into an Enkanto (Tiktik) and now hunts with Kampon ng Dilim!`,
              tone: "danger",
            });
            this.addPrivateNote(room, target.id, {
              night: room.dayNumber,
              title: "CURSED INTO AN ENKANTO!",
              message: `The Mangkukulam's forbidden Kulam transformed you into a TIKTIK! You are now part of Kampon ng Dilim (${newMonsterTotal} Enkanto alive—identities remain hidden!).`,
              tone: "danger",
            });
            // Notify all OTHER living Monsters anonymously (no names!)
            for (const m of room.players) {
              if (m.alive && isMonsterRole(m.role) && m.id !== target.id) {
                this.addPrivateNote(room, m.id, {
                  night: room.dayNumber,
                  title: "Dark Sense: A New Enkanto Awakened!",
                  message: `You sense dark magic pulsing through the barrio—someone was just converted into an Enkanto! (${newMonsterTotal} Enkanto now hide in the barrio, identities unknown.)`,
                  tone: "danger",
                });
              }
            }
          }
        }
      }
    }

    // 5. Babaylan: Purify an Enkanto back into a human Lasinggero villager!
    const babaylan = room.players.find((p) => p.alive && p.role === "babaylan");
    if (babaylan && !blockedPlayerIds.has(babaylan.id)) {
      const act = room.nightActions.get(babaylan.id);
      if (
        act?.actionType === "purify" &&
        act.targetId &&
        (babaylan.babaylanAttemptsLeft ?? 0) > 0 &&
        !babaylan.babaylanPurifiedSomeone
      ) {
        const target = room.players.find((p) => p.id === act.targetId && p.alive);
        if (target) {
          recordVisit(babaylan.id, target.id);
          if (foggedPlayerIds.has(target.id)) {
            this.addPrivateNote(room, babaylan.id, {
              night: room.dayNumber,
              title: `Purification Blocked by Fog: ${target.name}`,
              message: `Thick Balete mist from a White Lady disrupted your purification ritual on ${target.name}! Your attempt was not spent.`,
              tone: "warning",
            });
          } else if (isMonsterRole(target.role)) {
            const oldRoleName = target.role ? ROLES[target.role].name : "Enkanto";
            target.role = "lasinggero";
            babaylan.babaylanAttemptsLeft = 0;
            babaylan.babaylanPurifiedSomeone = true;
            if (target.isBot) {
              room.botMemories.set(target.id, createBotMemory());
            }
            const remainingMonsterTotal = room.players.filter(
              (p) => p.alive && isMonsterRole(p.role)
            ).length;
            this.addPrivateNote(room, babaylan.id, {
              night: room.dayNumber,
              title: `ENKANTO PURIFIED: ${target.name}!`,
              message: `Sacred smoke engulfed ${target.name}! You cleansed a ${oldRoleName} back into a human Lasinggero villager!`,
              tone: "success",
            });
            this.addPrivateNote(room, target.id, {
              night: room.dayNumber,
              title: "PURIFIED BY THE BABAYLAN!",
              message:
                "Sacred Tawas smoke washed away your Enkanto curse! You are now a human LASINGGERO (Barrio Villager)—help the Barrio win!",
              tone: "success",
            });
            // Notify all remaining living Monsters anonymously (no names!)
            for (const m of room.players) {
              if (m.alive && isMonsterRole(m.role)) {
                this.addPrivateNote(room, m.id, {
                  night: room.dayNumber,
                  title: "Dark Sense: An Enkanto Was Purified!",
                  message: `A cold tremor hits the pack—one of your fellow Enkanto was converted back into a human Lasinggero by the Babaylan! (${remainingMonsterTotal} Enkanto remain alive.)`,
                  tone: "warning",
                });
              }
            }
            if (babaylan.isBot) {
              const mem = room.botMemories.get(babaylan.id);
              if (mem) {
                mem.babaylanPurifiedTarget = target.id;
                mem.knownBarrio.add(target.id);
                adjustSuspicion(mem, target.id, -80);
              }
            }
          } else {
            babaylan.babaylanAttemptsLeft = Math.max(
              0,
              (babaylan.babaylanAttemptsLeft ?? 1) - 1
            );
            this.addPrivateNote(room, babaylan.id, {
              night: room.dayNumber,
              title: `Already Human: ${target.name}`,
              message: `The sacred smoke stayed pure white—${target.name} is not an Enkanto! (${babaylan.babaylanAttemptsLeft} purification attempt${babaylan.babaylanAttemptsLeft === 1 ? "" : "s"} remaining.)`,
              tone: "info",
            });
            if (babaylan.isBot) {
              const mem = room.botMemories.get(babaylan.id);
              if (mem) {
                mem.knownBarrio.add(target.id);
                adjustSuspicion(mem, target.id, -45);
              }
            }
          }
        }
      }
    }

    // 6. Marites (Seer): Peek 1 living player's card OR peek 2 of the 3 Center Cards!
    const marites = room.players.find((p) => p.alive && p.role === "marites");
    if (marites && !blockedPlayerIds.has(marites.id)) {
      const act = room.nightActions.get(marites.id);
      if (act?.actionType === "peek_center" && act.centerIndices) {
        const [i1, i2] = act.centerIndices;
        const r1 = room.centerCards[i1];
        const r2 = room.centerCards[i2];
        if (r1 && r2) {
          const prev = new Set(marites.maritesPeekedCenterIndices ?? []);
          prev.add(i1);
          prev.add(i2);
          marites.maritesPeekedCenterIndices = [...prev];

          const d1 = ROLES[r1];
          const d2 = ROLES[r2];
          this.addPrivateNote(room, marites.id, {
            night: room.dayNumber,
            title: `Center Cards #${i1 + 1} & #${i2 + 1} Peeked!`,
            message: `You flipped two cards in the center of the barrio: Center #${i1 + 1} is ${d1.name.toUpperCase()} (${d1.factionLabel}), and Center #${i2 + 1} is ${d2.name.toUpperCase()} (${d2.factionLabel})!`,
            tone: "info",
          });

          if (marites.isBot) {
            const mem = room.botMemories.get(marites.id);
            if (mem) {
              mem.maritesCenterPeeks.push({
                night: room.dayNumber,
                roles: [r1, r2],
              });
            }
          }
        }
      } else if (act?.actionType === "peek_player" && act.targetId) {
        const target = room.players.find((p) => p.id === act.targetId);
        if (target && target.role) {
          recordVisit(marites.id, target.id);
          if (foggedPlayerIds.has(target.id)) {
            this.addPrivateNote(room, marites.id, {
              night: room.dayNumber,
              title: `Seer Peek Blocked by Fog: ${target.name}`,
              message: `Supernatural Balete fog from a White Lady covered ${target.name}'s window! You couldn't read their card.`,
              tone: "warning",
            });
          } else if (room.currentEvent === "brownout") {
            const isEvil =
              isMonsterRole(target.role) || target.role === "mangkukulam";
            this.addPrivateNote(room, marites.id, {
              night: room.dayNumber,
              title: `Seer Peek (Brownout): ${target.name}`,
              message: isEvil
                ? `Too dark to read the exact card during the Brownout, but ${target.name} definitely has a MONSTER / DARK aura!`
                : `Too dark to read the exact card during the Brownout, but ${target.name} seems to be on the BARRIO side!`,
              tone: isEvil ? "danger" : "success",
            });
          } else {
            const roleDef = ROLES[target.role];
            const isEvil =
              isMonsterRole(target.role) || target.role === "mangkukulam";
            this.addPrivateNote(room, marites.id, {
              night: room.dayNumber,
              title: `Seer Peek: ${target.name}`,
              message: `BINGO! You peeked through your binoculars and saw ${target.name}'s exact card: ${roleDef.name.toUpperCase()} (${roleDef.factionLabel})!`,
              tone: isEvil ? "danger" : "success",
            });

            if (marites.isBot) {
              const mem = room.botMemories.get(marites.id);
              if (mem) {
                mem.maritesPeeks.push({
                  night: room.dayNumber,
                  targetId: target.id,
                  targetName: target.name,
                  role: target.role,
                });
                if (isEvil) {
                  mem.knownMonsters.add(target.id);
                  adjustSuspicion(mem, target.id, 85);
                } else {
                  mem.knownBarrio.add(target.id);
                  adjustSuspicion(mem, target.id, -55);
                }
              }
            }
          }
        }
      }
    }

    // Check if Barangay Tanod died tonight
    const fallenTanod = deaths
      .map((d) => room.players.find((p) => p.id === d.playerId))
      .find((p) => p?.role === "tanod");
    if (fallenTanod) {
      room.pendingTanodId = fallenTanod.id;
      room.afterTanodPhase = "day_discussion";
    }

    let headline = getPeacefulDawnHeadline();
    let subtext =
      savedCount > 0
        ? "A protective ward deflected an attack in the dark!"
        : isHangoverNight && room.settings.revealRoleOnDeath
          ? "Not a single monster attack landed—Kampon ng Dilim were sleeping off a brutal lambanog hangover!"
          : "The roosters crow across a calm Barangay Takipsilim.";

    if (deaths.length === 1) {
      const d = deaths[0];
      headline = getMonsterDeathHeadline(d.playerName);
      subtext = d.role
        ? d.role === "lasinggero"
          ? `${d.playerName} was the Lasinggero! Their 100-proof lambanog blood just gave Kampon ng Dilim a brutal hangover—NO monster kills on Night ${room.dayNumber + 1}!`
          : `${d.playerName} was revealed to be the ${ROLES[d.role].name}.`
        : "Their secret identity faded with the morning mist.";
    } else if (deaths.length > 1) {
      headline = `Chaos at Dawn! ${deaths
        .map((d) => d.playerName)
        .join(" and ")} did not survive the night!`;
      subtext = "Darkness struck hard across Barangay Takipsilim.";
    }

    room.lastNightReport = {
      nightNumber: room.dayNumber,
      event: room.currentEvent,
      headline,
      subtext,
      deaths,
      savedCount,
    };

    this.addSystemMessage(room, `DAWN (Day ${room.dayNumber}): ${headline}`);

    // Enter Dawn recap screen
    room.phase = "dawn";
    for (const p of room.players) {
      p.readyForNext = p.isBot;
    }
    const dawnMs = 8_000;
    room.phaseEndsAt = room.settings.noTimerHostControl
      ? null
      : Date.now() + dawnMs;
    this.broadcast(room);

    if (!room.settings.noTimerHostControl) {
      room.phaseTimer = setTimeout(() => this.proceedAfterDawn(room), dawnMs);
    }
  }

  private proceedAfterDawn(room: InternalRoom): void {
    if (room.phase !== "dawn") return;
    this.clearPhaseTimer(room);

    if (room.pendingTanodId) {
      this.startTanodRevenge(room);
      return;
    }

    if (this.checkAndApplyWinner(room)) return;
    this.startDayDiscussion(room);
  }

  private startTanodRevenge(room: InternalRoom): void {
    this.clearAllTimers(room);
    const tanod = room.players.find((p) => p.id === room.pendingTanodId);
    if (!tanod) {
      if (!this.checkAndApplyWinner(room)) {
        if (room.afterTanodPhase === "night") this.startNight(room);
        else this.startDayDiscussion(room);
      }
      return;
    }

    room.phase = "tanod_revenge";
    const durationMs = 15_000;
    room.phaseEndsAt = room.settings.noTimerHostControl
      ? null
      : Date.now() + durationMs;

    this.addSystemMessage(
      room,
      `LAST STAND! ${tanod.name} was the Barangay Tanod! They raise their buntot pagi stingray whip to drag 1 suspect down with them!`
    );
    this.broadcast(room);

    if (tanod.isBot) {
      this.scheduleBotTimer(
        room,
        () => {
          if (room.phase !== "tanod_revenge") return;
          const mem = room.botMemories.get(tanod.id) ?? createBotMemory();
          const targetId = pickBotTanodRevenge(tanod, room.players, mem);
          this.resolveTanodRevengeInternal(room, targetId);
        },
        3000
      );
    } else if (!room.settings.noTimerHostControl) {
      room.phaseTimer = setTimeout(() => {
        this.resolveTanodRevengeInternal(room, null);
      }, durationMs);
    }
  }

  public submitTanodRevenge(
    roomCode: string,
    playerId: string,
    targetId: string | null
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room || room.phase !== "tanod_revenge") {
      return { ok: false, error: "No active Tanod Last Stand." };
    }
    if (room.pendingTanodId !== playerId) {
      return { ok: false, error: "Only the fallen Barangay Tanod can swing the whip!" };
    }
    this.resolveTanodRevengeInternal(room, targetId);
    return { ok: true };
  }

  private resolveTanodRevengeInternal(
    room: InternalRoom,
    targetId: string | null
  ): void {
    this.clearAllTimers(room);
    const tanod = room.players.find((p) => p.id === room.pendingTanodId);
    const nextPhase = room.afterTanodPhase ?? "day_discussion";
    room.pendingTanodId = null;
    room.afterTanodPhase = null;

    if (targetId) {
      const target = room.players.find((p) => p.id === targetId && p.alive);
      if (target) {
        target.alive = false;
        target.eliminatedOnDay = room.dayNumber;
        target.eliminatedBy = `${tanod?.name ?? "Barangay Tanod"}'s Buntot Pagi`;
        this.assignBotAfterlifeIfEnabled(room, target);
        const roleSuffix =
          room.settings.revealRoleOnDeath && target.role
            ? ` They were the ${ROLES[target.role].name}!`
            : "";
        this.addSystemMessage(
          room,
          `CRACK! ${tanod?.name ?? "The Tanod"}'s buntot pagi caught ${target.name} on the way out!${roleSuffix}`
        );
      }
    } else {
      this.addSystemMessage(
        room,
        `${tanod?.name ?? "The Tanod"} dropped their whistle before swinging—nobody else fell.`
      );
    }

    if (this.checkAndApplyWinner(room)) return;

    if (nextPhase === "night") {
      this.startNight(room);
    } else {
      this.startDayDiscussion(room);
    }
  }

  private startDayDiscussion(room: InternalRoom): void {
    this.clearAllTimers(room);
    room.phase = "day_discussion";
    room.readyToSkipIds.clear();
    const durationMs = room.settings.discussionDurationSec * 1000;
    room.phaseEndsAt = room.settings.noTimerHostControl
      ? null
      : Date.now() + durationMs;

    this.addSystemMessage(
      room,
      room.settings.noTimerHostControl
        ? `Barrio Town Hall (Day ${room.dayNumber}): Discuss freely! The Host will open Barrio Trial voting when everyone is ready.`
        : `Barrio Town Hall (Day ${room.dayNumber}): Share your clues, interrogate suspects, and click "Ready to Vote" when prepared!`
    );

    // Reset per-day bot speech counters
    for (const mem of room.botMemories.values()) {
      mem.spokenThisDay = 0;
    }

    // Schedule smart bot discussion messages (only if in-game chat is enabled!)
    if (room.settings.enableChat) {
      const aliveBots = shuffle(room.players.filter((p) => p.isBot && p.alive));
      const recentDeaths = room.lastNightReport?.deaths ?? [];

      // Prioritize Babaylan / Marites bots who have hot intel to speak earlier
      aliveBots.sort((a, b) => {
        const aHot = a.role === "babaylan" || a.role === "marites" ? -1 : 0;
        const bHot = b.role === "babaylan" || b.role === "marites" ? -1 : 0;
        return aHot - bHot;
      });

      const speakers = aliveBots.slice(0, Math.min(aliveBots.length, 6));
      speakers.forEach((bot, idx) => {
        const delay = 2200 + idx * 4200 + Math.floor(Math.random() * 1800);
        if (!room.settings.noTimerHostControl && delay >= durationMs - 2000) return;

        this.scheduleBotTimer(
          room,
          () => {
            if (room.phase !== "day_discussion" || !bot.alive) return;
            const mem = room.botMemories.get(bot.id) ?? createBotMemory();
            const line = generateBotDayLine(
              bot,
              room.players,
              mem,
              room.dayNumber,
              recentDeaths
            );
            if (!line) return;
            mem.spokenThisDay += 1;

            room.publicMessages.push({
              id: uid(),
              senderId: bot.id,
              senderName: bot.name,
              senderIsBot: true,
              channel: "public",
              text: line.text,
              timestamp: Date.now(),
            });

            // Other bots hear accusations and adjust suspicion!
            if (line.accusedId) {
              for (const other of room.players) {
                if (!other.isBot || !other.alive || other.id === bot.id) continue;
                const oMem = room.botMemories.get(other.id);
                if (!oMem) continue;
                const weight =
                  bot.role === "babaylan" || bot.role === "marites" ? 28 : 12;
                adjustSuspicion(oMem, line.accusedId, weight);
              }
            }
            if (line.clearedId) {
              for (const other of room.players) {
                if (!other.isBot || !other.alive || other.id === bot.id) continue;
                const oMem = room.botMemories.get(other.id);
                if (!oMem) continue;
                adjustSuspicion(oMem, line.clearedId, -18);
              }
            }

            this.broadcast(room);
          },
          delay
        );
      });
    }

    this.broadcast(room);
    if (!room.settings.noTimerHostControl) {
      room.phaseTimer = setTimeout(() => this.startDayVote(room), durationMs);
    }
  }

  public sendChat(
    roomCode: string,
    playerId: string,
    text: string,
    channel: "public" | "monsters"
  ): void {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room || !room.settings.enableChat) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    const cleaned = text.trim().slice(0, 260);
    if (!cleaned) return;

    if (channel === "monsters") {
      // Blind pack: monsters have no private team chat so identities stay hidden!
      return;
    }

    // Public chat allowed in lobby, day_discussion, day_vote, game_over (alive only during game)
    if (
      room.phase !== "lobby" &&
      room.phase !== "game_over" &&
      !player.alive
    ) {
      return;
    }
    if (room.phase === "night" || room.phase === "role_reveal") {
      return;
    }

    room.publicMessages.push({
      id: uid(),
      senderId: player.id,
      senderName: player.name,
      senderIsBot: false,
      channel: "public",
      text: cleaned,
      timestamp: Date.now(),
    });
    if (room.publicMessages.length > 150) room.publicMessages.shift();
    this.broadcast(room);

    // If during Day Discussion and a human mentions a bot by name, let that bot react!
    if (room.phase === "day_discussion") {
      const lower = cleaned.toLowerCase();
      const mentionedBot = room.players.find(
        (p) =>
          p.isBot &&
          p.alive &&
          lower.includes(p.name.toLowerCase().split(" ").pop() ?? p.name.toLowerCase())
      );

      const soundsAccusatory =
        /sus|monster|aswang|manananggal|tiktik|sigbin|vote|kill|liar|guilty|caught|saw|evil/.test(
          lower
        );

      if (mentionedBot) {
        const mem = room.botMemories.get(mentionedBot.id);
        if (mem && mem.spokenThisDay < 3) {
          mem.spokenThisDay += 1;
          if (soundsAccusatory) {
            adjustSuspicion(mem, player.id, 18);
            // Nearby barrio bots also take note
            for (const other of room.players) {
              if (other.isBot && other.alive && other.id !== mentionedBot.id) {
                const oMem = room.botMemories.get(other.id);
                if (oMem) adjustSuspicion(oMem, mentionedBot.id, 14);
              }
            }
          }

          this.scheduleBotTimer(
            room,
            () => {
              if (room.phase !== "day_discussion" || !mentionedBot.alive) return;
              room.publicMessages.push({
                id: uid(),
                senderId: mentionedBot.id,
                senderName: mentionedBot.name,
                senderIsBot: true,
                channel: "public",
                text: generateBotReplyToMention(mentionedBot, player.name, cleaned),
                timestamp: Date.now(),
              });
              this.broadcast(room);
            },
            1400 + Math.floor(Math.random() * 1400)
          );
        }
      }
    }
  }

  private startDayVote(room: InternalRoom): void {
    this.clearAllTimers(room);
    room.phase = "day_vote";
    room.dayVotes = {};
    room.readyToSkipIds.clear();
    const durationMs = room.settings.voteDurationSec * 1000;
    room.phaseEndsAt = room.settings.noTimerHostControl
      ? null
      : Date.now() + durationMs;

    this.addSystemMessage(
      room,
      `BARRIO TRIAL (Day ${room.dayNumber}): Cast your vote to banish 1 suspect—or Skip Banishment!`
    );

    const aliveBots = room.players.filter((p) => p.isBot && p.alive);
    aliveBots.forEach((bot, idx) => {
      const delay = 1400 + idx * 500 + Math.floor(Math.random() * 900);
      this.scheduleBotTimer(
        room,
        () => {
          if (room.phase !== "day_vote" || !bot.alive) return;
          const mem = room.botMemories.get(bot.id) ?? createBotMemory();
          room.dayVotes[bot.id] = pickBotDayVote(
            bot,
            room.players,
            mem,
            room.dayNumber
          );
          this.broadcast(room);
          this.checkVoteEarlyResolve(room);
        },
        delay
      );
    });

    this.broadcast(room);
    if (!room.settings.noTimerHostControl) {
      room.phaseTimer = setTimeout(() => this.resolveDayVote(room), durationMs);
    }
  }

  public submitDayVote(
    roomCode: string,
    playerId: string,
    targetId: string
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room || room.phase !== "day_vote") {
      return { ok: false, error: "Voting is not currently open." };
    }
    const player = room.players.find((p) => p.id === playerId && p.alive);
    if (!player) return { ok: false, error: "Only living players can vote." };

    if (targetId !== "SKIP") {
      const target = room.players.find((p) => p.id === targetId && p.alive);
      if (!target) return { ok: false, error: "Invalid vote target." };
    }

    room.dayVotes[player.id] = targetId;
    this.broadcast(room);
    this.checkVoteEarlyResolve(room);
    return { ok: true };
  }

  private checkVoteEarlyResolve(room: InternalRoom): void {
    if (room.phase !== "day_vote") return;
    if (room.settings.noTimerHostControl) return;
    const alive = room.players.filter((p) => p.alive);
    const allHumansVoted = alive
      .filter((p) => !p.isBot && p.connected)
      .every((p) => Boolean(room.dayVotes[p.id]));
    const allBotsVoted = alive
      .filter((p) => p.isBot)
      .every((p) => Boolean(room.dayVotes[p.id]));

    if (allHumansVoted && allBotsVoted) {
      this.clearAllTimers(room);
      room.phaseTimer = setTimeout(() => this.resolveDayVote(room), 1100);
    }
  }

  private resolveDayVote(room: InternalRoom): void {
    if (room.phase !== "day_vote") return;
    this.clearAllTimers(room);

    const tally = new Map<string, number>();
    for (const targetId of Object.values(room.dayVotes)) {
      tally.set(targetId, (tally.get(targetId) ?? 0) + 1);
    }

    let topVotes = 0;
    let leaders: string[] = [];
    for (const [tid, count] of tally.entries()) {
      if (count > topVotes) {
        topVotes = count;
        leaders = [tid];
      } else if (count === topVotes) {
        leaders.push(tid);
      }
    }

    // Tie or Skip wins or nobody voted
    if (leaders.length !== 1 || leaders[0] === "SKIP") {
      this.addSystemMessage(room, getTieVoteLine());
      this.broadcast(room);
      room.phaseTimer = setTimeout(() => this.startNight(room), 3000);
      return;
    }

    const banished = room.players.find((p) => p.id === leaders[0] && p.alive);
    if (!banished) {
      this.startNight(room);
      return;
    }

    banished.alive = false;
    banished.eliminatedOnDay = room.dayNumber;
    banished.eliminatedBy = "Banished by Barrio Vote";
    this.assignBotAfterlifeIfEnabled(room, banished);

    const roleReveal =
      room.settings.revealRoleOnDeath && banished.role
        ? ` They were the ${ROLES[banished.role].name}!`
        : "";
    this.addSystemMessage(room, `${getBanishLine(banished.name)}${roleReveal}`);

    // Instant Tikbalang Trickster victory!
    if (banished.role === "tikbalang") {
      room.winner = {
        faction: "tikbalang",
        title: `${banished.name} (Tikbalang) Fooled Everyone!`,
        subtitle:
          "HAHA! You banished the horse-headed trickster! Turn your shirts inside out—the Tikbalang steals the solo victory!",
        winnerIds: [banished.id],
      };
      room.phase = "game_over";
      room.phaseEndsAt = null;
      this.addSystemMessage(room, room.winner.subtitle);
      this.broadcast(room);
      return;
    }

    // Barangay Tanod Last Stand!
    if (banished.role === "tanod") {
      room.pendingTanodId = banished.id;
      room.afterTanodPhase = "night";
      this.broadcast(room);
      room.phaseTimer = setTimeout(() => this.startTanodRevenge(room), 2000);
      return;
    }

    if (this.checkAndApplyWinner(room)) return;

    this.broadcast(room);
    room.phaseTimer = setTimeout(() => this.startNight(room), 3000);
  }

  private checkAndApplyWinner(room: InternalRoom): boolean {
    const alive = room.players.filter((p) => p.alive);
    const aliveMonsters = alive.filter((p) => isMonsterRole(p.role));
    const aliveNonMonsters = alive.filter((p) => !isMonsterRole(p.role));

    if (aliveMonsters.length === 0) {
      const winnerIds = room.players
        .filter(
          (p) =>
            !isMonsterRole(p.role) &&
            p.role !== "tikbalang" &&
            p.role !== "mangkukulam"
        )
        .map((p) => p.id);
      room.winner = {
        faction: "barrio",
        title: "Taumbayan (The Barrio) Wins!",
        subtitle:
          "The sun rises safely over Barangay Takipsilim! Break out the hot pandesal—every Enkanto has been banished or purified!",
        winnerIds,
      };
      room.phase = "game_over";
      room.phaseEndsAt = null;
      this.clearAllTimers(room);
      this.addSystemMessage(room, room.winner.subtitle);
      this.broadcast(room);
      return true;
    }

    if (aliveMonsters.length >= aliveNonMonsters.length) {
      const winnerIds = room.players
        .filter((p) => isMonsterRole(p.role) || p.role === "mangkukulam")
        .map((p) => p.id);
      room.winner = {
        faction: "monsters",
        title: "Kampon ng Dilim Wins!",
        subtitle:
          "Darkness swallows Barangay Takipsilim! The Manananggal and friends now run the sari-sari store after midnight.",
        winnerIds,
      };
      room.phase = "game_over";
      room.phaseEndsAt = null;
      this.clearAllTimers(room);
      this.addSystemMessage(room, room.winner.subtitle);
      this.broadcast(room);
      return true;
    }

    return false;
  }
}
