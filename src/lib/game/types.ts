export type RoleId =
  | "manananggal"
  | "tiktik"
  | "sigbin"
  | "babaylan"
  | "albularyo"
  | "marites"
  | "tanod"
  | "lasinggero"
  | "tikbalang"
  | "mangkukulam";

export type Faction = "monsters" | "barrio" | "neutral";

export type GameMode = "classic" | "kulam_outbreak";

export type AfterlifeForm = "guardian_angel" | "white_lady";

export type GamePhase =
  | "lobby"
  | "role_reveal"
  | "night"
  | "dawn"
  | "tanod_revenge"
  | "day_discussion"
  | "day_vote"
  | "game_over";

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
  gameMode: GameMode;
  maxPlayers: number;
  nightDurationSec: number;
  discussionDurationSec: number;
  voteDurationSec: number;
  revealRoleOnDeath: boolean;
  enableAfterlife: boolean;
  enableChat: boolean;
  noTimerHostControl: boolean;
  customDeck: RoleId[] | null;
  // Mod / Sandbox testing options (Host only — redacted from non-host clients!)
  modMode: boolean;
  hostForcedRole: RoleId | null;
  modPeekAllRoles: boolean;
  modPlayerRoles: Record<string, RoleId>;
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
  kulamUsesLeft?: number;
  babaylanAttemptsLeft?: number;
  babaylanPurifiedSomeone?: boolean;
  eliminatedOnDay?: number;
  eliminatedBy?: string;
  // Afterlife state (once eliminated — 1 signature skill each!)
  afterlifeForm?: AfterlifeForm | null;
  angelShieldUsed?: boolean;
  ladyHauntUsed?: boolean;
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
  actionType:
    | "kill"
    | "protect"
    | "peek_player"
    | "purify"
    | "convert"
    | "angel_shield"
    | "lady_haunt"
    | "skip";
  targetId: string | null;
}

export interface WinnerInfo {
  faction: Faction;
  title: string;
  subtitle: string;
  winnerIds: string[];
}

export interface MatchHistoryEntry {
  id: string;
  day: number;
  phase: "night" | "day" | "ending";
  kind:
    | "kill"
    | "save"
    | "convert"
    | "purify"
    | "haunt"
    | "hangover"
    | "banish"
    | "tie"
    | "tanod"
    | "peaceful"
    | "victory";
  text: string;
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
  // Only populated if self, dead (with revealRoleOnDeath), fellow monster, modPeek, or game_over
  revealedRole: RoleId | null;
  afterlifeForm: AfterlifeForm | null;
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
  selfAfterlifeForm: AfterlifeForm | null;
  selfAngelShieldUsed: boolean;
  selfLadyHauntUsed: boolean;
  selfKulamUsesLeft: number;
  selfBabaylanAttemptsLeft: number;
  selfBabaylanPurifiedSomeone: boolean;
  selfLastProtectedId: string | null;
  selfNightSubmitted: boolean;
  selfNightTargetId: string | null;
  selfNightActionType: NightActionPayload["actionType"] | null;
  selfVoteTargetId: string | null;
  selfReadyToSkip: boolean;
  readyToSkipCount: number;
  aliveHumanCount: number;
  nightSubmittedCount: number;
  nightExpectedCount: number;
  voteSubmittedCount: number;
  voteExpectedCount: number;
  players: ClientPlayerView[];
  monsterTeammates: string[]; // Fellow Kampon ng Dilim player IDs (visible ONLY to Monsters or Mod Peek — never includes Mangkukulam!)
  monsterKillVotes: Record<string, string>; // monsterId -> targetId (visible during Night to Monsters or Mod Peek)
  monstersHungover: boolean; // True on the night after Monsters killed a Lasinggero (blocks monster kills!)
  dayVotes: Record<string, string>; // voterId -> targetId | "SKIP"
  lastNightReport: NightReport | null;
  pendingTanodId: string | null;
  publicMessages: ChatMessage[];
  privateNotes: PrivateNote[];
  matchHistory: MatchHistoryEntry[]; // Revealed ONLY at game_over so everyone sees the full story!
  winner: WinnerInfo | null;
}
