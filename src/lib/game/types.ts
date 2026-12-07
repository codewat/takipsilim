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
  lunasUsed?: boolean;
  kulamUsed?: boolean;
  maritesLeftUsed?: boolean;
  maritesRightUsed?: boolean;
  maritesPeekedCenterIndices?: number[];
  babaylanAttemptsLeft?: number;
  babaylanPurifiedSomeone?: boolean;
  eliminatedOnDay?: number;
  eliminatedBy?: string;
  // Afterlife state (once eliminated)
  afterlifeForm?: AfterlifeForm | null;
  angelShieldUsed?: boolean;
  angelWardUsed?: boolean;
  ladyHauntUsed?: boolean;
  ladyFogUsed?: boolean;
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
  actionType:
    | "kill"
    | "block"
    | "protect"
    | "peek_player"
    | "peek_center"
    | "purify"
    | "convert"
    | "angel_shield"
    | "angel_ward"
    | "angel_omen"
    | "lady_haunt"
    | "lady_fog"
    | "lady_chill"
    | "skip";
  targetId: string | null;
  centerIndices?: [number, number];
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
  selfAngelWardUsed: boolean;
  selfLadyHauntUsed: boolean;
  selfLadyFogUsed: boolean;
  selfLunasUsed: boolean;
  selfKulamUsed: boolean;
  selfMaritesLeftUsed: boolean;
  selfMaritesRightUsed: boolean;
  selfLeftNeighborId: string | null;
  selfRightNeighborId: string | null;
  selfBabaylanAttemptsLeft: number;
  selfBabaylanPurifiedSomeone: boolean;
  selfLastProtectedId: string | null;
  selfNightSubmitted: boolean;
  selfNightTargetId: string | null;
  selfNightCenterIndices: [number, number] | null;
  selfNightActionType: NightActionPayload["actionType"] | null;
  revealedCenterCards: Array<RoleId | null>; // Always 3 slots during match (null = face-down)
  selfVoteTargetId: string | null;
  selfReadyToSkip: boolean;
  readyToSkipCount: number;
  aliveHumanCount: number;
  nightSubmittedCount: number;
  nightExpectedCount: number;
  voteSubmittedCount: number;
  voteExpectedCount: number;
  players: ClientPlayerView[];
  aliveMonsterCount: number | null; // Visible ONLY to living Monsters (blind pack — count only, no names!)
  monstersHungover: boolean; // True on the night after Monsters killed a Lasinggero (blocks monster kills!)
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
