export type RoleId =
  | "manananggal"
  | "tiktik"
  | "sigbin"
  | "babaylan"
  | "albularyo"
  | "marites"
  | "tanod"
  | "taumbayan"
  | "tikbalang"
  | "mangkukulam";

export type Faction = "monsters" | "barrio" | "neutral";

export type GamePhase =
  | "lobby"
  | "role_reveal"
  | "night"
  | "dawn"
  | "tanod_revenge"
  | "day_discussion"
  | "day_vote"
  | "game_over";

export type NightEventType = "calm" | "brownout" | "blood_moon" | "full_moon";

export interface RoleDefinition {
  id: RoleId;
  name: string;
  title: string;
  faction: Faction;
  factionLabel: string;
  image: string;
  shortDesc: string;
  nightActionDesc: string;
  winCondition: string;
  comedyFlavor: string;
  hasNightAction: boolean;
  nightActionLabel?: string;
}

export interface RoomSettings {
  maxPlayers: number;
  nightDurationSec: number;
  discussionDurationSec: number;
  voteDurationSec: number;
  enableBarrioEvents: boolean;
  revealRoleOnDeath: boolean;
  customDeck: RoleId[] | null;
}

export interface Player {
  id: string;
  socketId: string | null;
  name: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  role: RoleId | null;
  readyForNext: boolean;
  avatarSeed: number;
  // Private per-game state
  lastProtectedId?: string | null;
  lunasUsed?: boolean;
  kulamUsed?: boolean;
  eliminatedOnDay?: number;
  eliminatedBy?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderIsBot: boolean;
  channel: "public" | "monsters" | "system";
  text: string;
  timestamp: number;
}

export interface NightReport {
  nightNumber: number;
  event: NightEventType;
  headline: string;
  subtext: string;
  deaths: Array<{
    playerId: string;
    playerName: string;
    role: RoleId | null;
    cause: string;
  }>;
  savedCount: number;
}

export interface PrivateNote {
  id: string;
  night: number;
  title: string;
  message: string;
  tone: "info" | "warning" | "danger" | "success";
}

export interface NightActionPayload {
  actionType: "kill" | "block" | "inspect" | "protect" | "watch" | "lunas" | "kulam" | "skip";
  targetId: string | null;
}

export interface WinnerInfo {
  faction: Faction | "tikbalang";
  title: string;
  subtitle: string;
  winnerIds: string[];
}

// Sanitized view sent to a specific player over Socket.IO
export interface ClientPlayerView {
  id: string;
  name: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  readyForNext: boolean;
  avatarSeed: number;
  // Only populated if self, dead (with revealRoleOnDeath), fellow monster, or game_over
  revealedRole: RoleId | null;
  eliminatedOnDay?: number;
  eliminatedBy?: string;
}

export interface ClientGameState {
  roomCode: string;
  phase: GamePhase;
  dayNumber: number;
  phaseEndsAt: number | null;
  settings: RoomSettings;
  selfId: string;
  selfRole: RoleId | null;
  selfAlive: boolean;
  selfLunasUsed: boolean;
  selfKulamUsed: boolean;
  selfLastProtectedId: string | null;
  selfNightSubmitted: boolean;
  selfNightTargetId: string | null;
  selfNightActionType: NightActionPayload["actionType"] | null;
  selfVoteTargetId: string | null;
  selfReadyToSkip: boolean;
  readyToSkipCount: number;
  aliveHumanCount: number;
  players: ClientPlayerView[];
  monsterTeammates: string[];
  monsterKillVotes: Record<string, string>; // monsterId -> targetId
  dayVotes: Record<string, string>; // voterId -> targetId | "SKIP"
  currentEvent: NightEventType;
  lastNightReport: NightReport | null;
  pendingTanodId: string | null;
  publicMessages: ChatMessage[];
  monsterMessages: ChatMessage[];
  privateNotes: PrivateNote[];
  winner: WinnerInfo | null;
}
