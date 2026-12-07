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
      "Choose a target to hunt tonight. You do NOT know who the other Enkanto are—use your Dark Sense count to avoid hunting your own pack!",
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
    title: "The Rooftop Stalker",
    faction: "monsters",
    factionLabel: "Kampon ng Dilim",
    image: "/cards/tiktik.jpg",
    shortDesc:
      "Cunning nocturnal Enkanto that hunts alongside the Manananggal—and the monstrous form villagers turn into when cursed by the Mangkukulam!",
    nightActionDesc:
      "Vote on tonight's victim in the dark. You only know how many Enkanto are alive—not who they are! Watch out for the Babaylan's purification ritual.",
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
      "Each night, choose between Sabotage (block 1 player's night power) OR Hunt (join the midnight kill vote—crucial if you're the last Enkanto left!).",
    winCondition:
      "Outnumber or equal the remaining non-monster villagers alongside Kampon ng Dilim.",
    comedyFlavor:
      "Half kangaroo, half goat, 100% menace. Eats charcoal and ruins the Albularyo's garlic ritual.",
    hasNightAction: true,
    nightActionLabel: "Sabotage or Hunt",
  },
  babaylan: {
    id: "babaylan",
    name: "Babaylan",
    title: "The Enkanto Purifier",
    faction: "barrio",
    factionLabel: "Taumbayan (Barrio)",
    image: "/cards/babaylan.jpg",
    shortDesc:
      "Mystical barrio spirit medium whose sacred Tawas purification can cleanse an Enkanto back into an ordinary human villager!",
    nightActionDesc:
      "Target 1 living player to purify (up to 2 attempts, 1 cleanse max). If they are an Enkanto (Manananggal, Tiktik, or Sigbin), they are purified into a human Lasinggero villager!",
    winCondition:
      "Eliminate or purify all Kampon ng Dilim monsters hiding in the barrio.",
    comedyFlavor:
      "One splash of sacred smoke and boom—suddenly the Manananggal is paying barangay dues again.",
    hasNightAction: true,
    nightActionLabel: "Purify Enkanto",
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
    title: "The Barrio Seer",
    faction: "barrio",
    factionLabel: "Taumbayan (Barrio)",
    image: "/cards/marites.jpg",
    shortDesc:
      "Armed with vintage binoculars behind a capiz window, you can secretly inspect 1 player's exact card—OR peek at 2 of the 3 mystery Center Cards!",
    nightActionDesc:
      "Each night, choose EITHER to peek at 1 living player's exact creature card, OR reveal 2 of the 3 face-down Center Cards to see which roles aren't in play!",
    winCondition:
      "Eliminate all Kampon ng Dilim monsters hiding in the barrio.",
    comedyFlavor:
      "Faster than fiber Wi-Fi, sharper than CCTV. Even face-down cards in the center can't hide from Marites.",
    hasNightAction: true,
    nightActionLabel: "Peek Player or 2 Center Cards",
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
  lasinggero: {
    id: "lasinggero",
    name: "Lasinggero",
    title: "The Barrio Drunk",
    faction: "barrio",
    factionLabel: "Taumbayan (Barrio)",
    image: "/cards/lasinggero.jpg",
    shortDesc:
      "Fearless barrio drinker whose blood is 90% pure lambanog. If the monsters kill you at night, they get so hungover they CANNOT kill anyone on the next Night!",
    nightActionDesc:
      "No night action—stagger home safely! Passive power: if Kampon ng Dilim kills you at night, your lambanog-soaked blood gives the whole pack a brutal hangover, blocking all monster kills on the following Night.",
    winCondition:
      "Eliminate all Kampon ng Dilim monsters hiding in the barrio.",
    comedyFlavor:
      "Tuba and lambanog aren't a vice—they're a biological weapon against the supernatural.",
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
    title: "The Enkanto Corrupter",
    faction: "neutral",
    factionLabel: "Mga Ligaw (Dark Ally)",
    image: "/cards/mangkukulam.jpg",
    shortDesc:
      "Enigmatic dark barrio witch who can cast a forbidden Kulam curse to transform a living villager into an Enkanto!",
    nightActionDesc:
      "Once per game, cast Kulam on 1 living player to turn them into an Enkanto (Tiktik) who joins Kampon ng Dilim! Careful: if you target someone who is already Kampon ng Dilim, it has no effect and your curse is wasted.",
    winCondition:
      "Help Kampon ng Dilim take over the barrio—you win alongside the Enkanto!",
    comedyFlavor:
      "Neighbors are always extra polite to you, just in case they wake up with bat wings tomorrow.",
    hasNightAction: true,
    nightActionLabel: "Turn into Enkanto",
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
  "lasinggero",
  "tikbalang",
  "mangkukulam",
];

export function buildRoleDeck(playerCount: number): RoleId[] {
  const count = Math.max(5, Math.min(12, playerCount));
  switch (count) {
    case 5:
      return ["manananggal", "babaylan", "albularyo", "marites", "lasinggero"];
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
        "lasinggero",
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
        "lasinggero",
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
        "lasinggero",
        "lasinggero",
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
        "lasinggero",
        "lasinggero",
      ];
  }
}

export function isMonsterRole(role: RoleId | null): boolean {
  return role === "manananggal" || role === "tiktik" || role === "sigbin";
}

/**
 * Picks 3 extra folklore cards to add to the pool so 3 cards can sit face-down
 * in the Center of the barrio while players get balanced roles.
 */
export function pickExtraCenterRoles(baseDeck: RoleId[]): RoleId[] {
  const existing = new Set<RoleId>(baseDeck);
  const priorityExtras: RoleId[] = [
    "tikbalang",
    "mangkukulam",
    "tanod",
    "sigbin",
    "tiktik",
    "babaylan",
    "albularyo",
    "marites",
    "lasinggero",
  ];
  const extras: RoleId[] = [];
  for (const r of priorityExtras) {
    if (extras.length >= 3) break;
    if (!existing.has(r)) {
      extras.push(r);
    }
  }
  while (extras.length < 3) {
    extras.push("lasinggero");
  }
  return extras;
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

