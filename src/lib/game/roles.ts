import type { RoleDefinition, RoleId } from "./types";

export const ROLES: Record<RoleId, RoleDefinition> = {
  manananggal: {
    id: "manananggal",
    name: "Manananggal",
    title: "The Split-Torso Predator",
    faction: "monsters",
    factionLabel: "Kampon ng Dilim",
    image: "/cards/manananggal.jpg",
    shortDesc:
      "Lead nocturnal hunter. Leaves their lower half behind the sari-sari store to swoop down on a villager each night.",
    nightActionDesc:
      "Choose a target to hunt tonight. Coordinate with your fellow monsters in Monster Whisper.",
    winCondition:
      "Outnumber or equal the remaining non-monster villagers before they banish all Kampon ng Dilim.",
    comedyFlavor:
      "Reminder: Always hide your lower torso behind the banana trees, NOT under the barangay streetlight.",
    hasNightAction: true,
    nightActionLabel: "Choose Victim",
  },
  tiktik: {
    id: "tiktik",
    name: "Tiktik",
    title: "The Rooftop Deceiver",
    faction: "monsters",
    factionLabel: "Kampon ng Dilim",
    image: "/cards/tiktik.jpg",
    shortDesc:
      "Cunning monster spy. Hunts alongside the Manananggal, but masks their dark aura to fool the Babaylan.",
    nightActionDesc:
      "Vote on tonight's victim with the monsters. If the Babaylan inspects you, your aura reads Innocent!",
    winCondition:
      "Outnumber or equal the remaining non-monster villagers alongside your fellow monsters.",
    comedyFlavor:
      "When the tiktik sound is loud, it's far away. When it's soft... check who's quietly agreeing with you in chat.",
    hasNightAction: true,
    nightActionLabel: "Vote Victim",
  },
  sigbin: {
    id: "sigbin",
    name: "Sigbin",
    title: "The Backward Saboteur",
    faction: "monsters",
    factionLabel: "Kampon ng Dilim",
    image: "/cards/sigbin.jpg",
    shortDesc:
      "Chaotic kangaroo-goat cryptid that walks backward and scrambles one villager's night power.",
    nightActionDesc:
      "Pick a player to roleblock tonight—stopping them from healing, inspecting, or spying! (Also chats with monsters.)",
    winCondition:
      "Outnumber or equal the remaining non-monster villagers alongside Kampon ng Dilim.",
    comedyFlavor:
      "Half kangaroo, half goat, 100% menace. Eats charcoal and ruins the Albularyo's garlic ritual.",
    hasNightAction: true,
    nightActionLabel: "Sabotage Power",
  },
  babaylan: {
    id: "babaylan",
    name: "Babaylan",
    title: "The Tawas Seer",
    faction: "barrio",
    factionLabel: "Taumbayan (Barrio)",
    image: "/cards/babaylan.jpg",
    shortDesc:
      "Mystical barrio spirit medium who melts candle wax at midnight to reveal who carries a monstrous aura.",
    nightActionDesc:
      "Perform the Tawas ritual on 1 player to learn whether they are Kampon ng Dilim or Barrio (beware the sneaky Tiktik!).",
    winCondition:
      "Eliminate all Kampon ng Dilim monsters hiding in the barrio.",
    comedyFlavor:
      "The molten wax never lies—unless the Tiktik bought bootleg holy water again.",
    hasNightAction: true,
    nightActionLabel: "Perform Tawas",
  },
  albularyo: {
    id: "albularyo",
    name: "Albularyo",
    title: "The Garlic Guardian",
    faction: "barrio",
    factionLabel: "Taumbayan (Barrio)",
    image: "/cards/albularyo.jpg",
    shortDesc:
      "Armed with industrial-strength Ilocos garlic and sacred coconut oil (lana), you shield one villager from monster attacks each night.",
    nightActionDesc:
      "Protect 1 player from being attacked tonight. You cannot guard the exact same person two nights in a row.",
    winCondition:
      "Eliminate all Kampon ng Dilim monsters hiding in the barrio.",
    comedyFlavor:
      "Your breath smells like three kilos of adobo, which is technically a tactical advantage.",
    hasNightAction: true,
    nightActionLabel: "Shield with Garlic",
  },
  marites: {
    id: "marites",
    name: "Marites",
    title: "The Midnight Lookout",
    faction: "barrio",
    factionLabel: "Taumbayan (Barrio)",
    image: "/cards/marites.jpg",
    shortDesc:
      "Armed with vintage binoculars behind a capiz window, you catch everyone sneaking onto a neighbor's porch at 2 AM.",
    nightActionDesc:
      "Stake out 1 player's house tonight and receive a list of everyone who visited them (friend or foe!).",
    winCondition:
      "Eliminate all Kampon ng Dilim monsters hiding in the barrio.",
    comedyFlavor:
      "Faster than fiber Wi-Fi, sharper than CCTV. Nothing happens in this barangay without Marites knowing.",
    hasNightAction: true,
    nightActionLabel: "Spy on House",
  },
  tanod: {
    id: "tanod",
    name: "Barangay Tanod",
    title: "The Buntot Pagi Avenger",
    faction: "barrio",
    factionLabel: "Taumbayan (Barrio)",
    image: "/cards/tanod.jpg",
    shortDesc:
      "Fearless night watchman armed with a braided stingray-tail whip. You never go down without a fight.",
    nightActionDesc:
      "No night action—rest up! If you are eliminated (night or day), you instantly whip 1 suspect down with you.",
    winCondition:
      "Eliminate all Kampon ng Dilim monsters hiding in the barrio.",
    comedyFlavor:
      "Carries a whistle louder than a jeepney horn and zero fear of the supernatural.",
    hasNightAction: false,
  },
  taumbayan: {
    id: "taumbayan",
    name: "Taumbayan",
    title: "The Alert Villager",
    faction: "barrio",
    factionLabel: "Taumbayan (Barrio)",
    image: "/cards/taumbayan.jpg",
    shortDesc:
      "Everyday barrio citizen with a kerosene lamp, a trusty walis-tambo broomstick, and razor-sharp instincts.",
    nightActionDesc:
      "Lock your nipa hut door at night. During the Day, interrogate suspects, spot contradictions, and vote out the monsters!",
    winCondition:
      "Eliminate all Kampon ng Dilim monsters hiding in the barrio.",
    comedyFlavor:
      "No magic powers, just pure Filipino survival instinct and a very sturdy broom.",
    hasNightAction: false,
  },
  tikbalang: {
    id: "tikbalang",
    name: "Tikbalang",
    title: "The Balete Trickster",
    faction: "neutral",
    factionLabel: "Mga Ligaw (Neutral)",
    image: "/cards/tikbalang.jpg",
    shortDesc:
      "Mischievous horse-headed spirit who lives for pure chaos and leading the entire village in circles.",
    nightActionDesc:
      "No night action—just act deliciously suspicious during Day Discussion so the barrio banishes YOU!",
    winCondition:
      "Get voted out during a Day Trial! If the barrio banishes you, you win immediately on the spot.",
    comedyFlavor:
      "If anyone gets lost in the discussion, tell them to turn their shirt inside out.",
    hasNightAction: false,
  },
  mangkukulam: {
    id: "mangkukulam",
    name: "Mangkukulam",
    title: "The Wildcard Witch",
    faction: "neutral",
    factionLabel: "Mga Ligaw (Neutral)",
    image: "/cards/mangkukulam.jpg",
    shortDesc:
      "Enigmatic barrio witch holding one Lunas (healing elixir) and one Kulam (deadly curse) for the entire match.",
    nightActionDesc:
      "Once per game each: brew Lunas to shield 1 player from death, OR cast Kulam to secretly curse 1 player. (Wins with the Barrio if alive or if monsters fall!)",
    winCondition:
      "Survive to see the Barrio triumph—or play kingmaker with your two one-time potions!",
    comedyFlavor:
      "Neighbors are always extra polite to you, just in case their stomach starts hurting tomorrow.",
    hasNightAction: true,
    nightActionLabel: "Brew Potion",
  },
};

export const ROLE_ORDER: RoleId[] = [
  "manananggal",
  "tiktik",
  "sigbin",
  "babaylan",
  "albularyo",
  "marites",
  "tanod",
  "taumbayan",
  "tikbalang",
  "mangkukulam",
];

export function buildRoleDeck(playerCount: number): RoleId[] {
  const count = Math.max(5, Math.min(12, playerCount));
  switch (count) {
    case 5:
      return ["manananggal", "babaylan", "albularyo", "marites", "taumbayan"];
    case 6:
      return ["manananggal", "tiktik", "babaylan", "albularyo", "marites", "tanod"];
    case 7:
      return [
        "manananggal",
        "tiktik",
        "babaylan",
        "albularyo",
        "marites",
        "tanod",
        "tikbalang",
      ];
    case 8:
      return [
        "manananggal",
        "tiktik",
        "babaylan",
        "albularyo",
        "marites",
        "tanod",
        "tikbalang",
        "taumbayan",
      ];
    case 9:
      return [
        "manananggal",
        "tiktik",
        "sigbin",
        "babaylan",
        "albularyo",
        "marites",
        "tanod",
        "tikbalang",
        "mangkukulam",
      ];
    case 10:
      return [
        "manananggal",
        "tiktik",
        "sigbin",
        "babaylan",
        "albularyo",
        "marites",
        "tanod",
        "tikbalang",
        "mangkukulam",
        "taumbayan",
      ];
    case 11:
      return [
        "manananggal",
        "tiktik",
        "sigbin",
        "babaylan",
        "albularyo",
        "marites",
        "tanod",
        "tikbalang",
        "mangkukulam",
        "taumbayan",
        "taumbayan",
      ];
    default:
      return [
        "manananggal",
        "tiktik",
        "sigbin",
        "manananggal",
        "babaylan",
        "albularyo",
        "marites",
        "tanod",
        "tikbalang",
        "mangkukulam",
        "taumbayan",
        "taumbayan",
      ];
  }
}

export function isMonsterRole(role: RoleId | null): boolean {
  return role === "manananggal" || role === "tiktik" || role === "sigbin";
}

export const AFTERLIFE_FORMS = {
  guardian_angel: {
    id: "guardian_angel" as const,
    name: "Guardian Angel",
    title: "Anghel de la Guarda",
    allyLabel: "Aids Taumbayan (Villagers)",
    image: "/cards/guardian_angel.jpg",
    shortDesc:
      "Return from above to watch over the living barrio! Shield villagers from monsters, cleanse dark sabotage, and send guiding omens.",
    skills: [
      {
        id: "angel_shield" as const,
        name: "Divine Shield",
        uses: "1 use",
        desc: "Protect 1 living player from a monster attack tonight.",
      },
      {
        id: "angel_ward" as const,
        name: "Ward of Light",
        uses: "1 use",
        desc: "Block Sigbin or White Lady sabotage targeting 1 living player tonight.",
      },
      {
        id: "angel_omen" as const,
        name: "Angel's Whisper",
        uses: "Unlimited",
        desc: "Send a warm protective omen to 1 living player's Clues Notebook.",
      },
    ],
  },
  white_lady: {
    id: "white_lady" as const,
    name: "White Lady",
    title: "Balete Drive Phantom",
    allyLabel: "Aids Kampon ng Dilim (Enkanto)",
    image: "/cards/white_lady.jpg",
    shortDesc:
      "Embrace vengeance in the mist! Haunt living villagers to jam their powers, shroud monsters in Balete fog, and chill the barrio's sleep.",
    skills: [
      {
        id: "lady_haunt" as const,
        name: "Balete Haunt",
        uses: "1 use",
        desc: "Terrify 1 living player to block their night power tonight.",
      },
      {
        id: "lady_fog" as const,
        name: "Phantom Fog",
        uses: "1 use",
        desc: "Wrap 1 player in Balete mist—fogging Babaylan's Tawas & hiding visitors from Marites.",
      },
      {
        id: "lady_chill" as const,
        name: "Eerie Chill",
        uses: "Unlimited",
        desc: "Float past 1 living player's window to spook their Clues Notebook.",
      },
    ],
  },
};

