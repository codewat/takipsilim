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
      "Choose 1 player to hunt tonight alongside your fellow Kampon ng Dilim. You know your fellow monsters, but you do NOT know who the Mangkukulam is!",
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
      "Coordinate with your fellow Kampon ng Dilim to vote on tonight's victim! You do NOT know who the Mangkukulam is—watch out for the Babaylan's purification ritual.",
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
    title: "The Backward Stalker",
    faction: "monsters",
    factionLabel: "Kampon ng Dilim",
    image: "/cards/sigbin.jpg",
    shortDesc:
      "Eerie backward-walking nocturnal cryptid that prowls the barrio alongside Kampon ng Dilim.",
    nightActionDesc:
      "Vote on tonight's victim alongside your fellow Kampon ng Dilim. You know your fellow monsters, but you do NOT know who the Mangkukulam is!",
    winCondition:
      "Outnumber or equal the remaining non-monster villagers alongside Kampon ng Dilim.",
    comedyFlavor:
      "Half kangaroo, half goat, 100% midnight menace prowling behind the barangay hall.",
    hasNightAction: true,
    nightActionLabel: "Vote Victim",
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
      "Target 1 living player to purify (up to 2 attempts, 1 cleanse max). If they are a Kampon ng Dilim monster, they are purified back into a human Lasinggero villager!",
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
      "Armed with vintage binoculars behind a capiz window, you can secretly inspect 1 living player's exact creature card every night!",
    nightActionDesc:
      "Pick 1 living player each night to secretly peek at their exact creature card.",
    winCondition:
      "Eliminate all Kampon ng Dilim monsters hiding in the barrio.",
    comedyFlavor:
      "Faster than fiber Wi-Fi, sharper than CCTV. No secret in the barrio stays hidden from Marites.",
    hasNightAction: true,
    nightActionLabel: "Peek Player's Card",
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
    title: "The Balete Stalker",
    faction: "monsters",
    factionLabel: "Kampon ng Dilim",
    image: "/cards/tikbalang.jpg",
    shortDesc:
      "Towering horse-headed creature of the balete tree that hunts the barrio every night with Kampon ng Dilim.",
    nightActionDesc:
      "Vote on tonight's victim alongside your fellow Kampon ng Dilim. You know your fellow monsters, but you do NOT know who the Mangkukulam is!",
    winCondition:
      "Outnumber or equal the remaining non-monster villagers alongside Kampon ng Dilim.",
    comedyFlavor:
      "If anyone gets lost on the way home at midnight, tell them to turn their shirt inside out—not that it'll save them.",
    hasNightAction: true,
    nightActionLabel: "Vote Victim",
  },
  mangkukulam: {
    id: "mangkukulam",
    name: "Mangkukulam",
    title: "The Enkanto Corrupter",
    faction: "neutral",
    factionLabel: "Mga Ligaw (Dark Ally)",
    image: "/cards/mangkukulam.jpg",
    shortDesc:
      "Secretive dark barrio witch who casts forbidden Kulam curses to convert living villagers into Kampon ng Dilim! Monsters do NOT know who you are.",
    nightActionDesc:
      "Convert a living villager into a Kampon ng Dilim monster (1 night in Classic, up to 2 nights in Kulam Outbreak!). Careful: targeting an existing monster wastes your curse, and monsters don't know who you are!",
    winCondition:
      "Help Kampon ng Dilim take over the barrio—you win alongside the monsters!",
    comedyFlavor:
      "Neighbors are always extra polite to you, just in case they wake up with bat wings tomorrow.",
    hasNightAction: true,
    nightActionLabel: "Convert to Kampon ng Dilim",
  },
};

export const ROLE_ORDER: RoleId[] = [
  "manananggal",
  "tiktik",
  "sigbin",
  "tikbalang",
  "babaylan",
  "albularyo",
  "marites",
  "tanod",
  "lasinggero",
  "mangkukulam",
];

export const MONSTER_ROLES: RoleId[] = [
  "manananggal",
  "tiktik",
  "sigbin",
  "tikbalang",
];

export function buildRoleDeck(
  playerCount: number,
  gameMode: "classic" | "kulam_outbreak" = "classic"
): RoleId[] {
  const count = Math.max(5, Math.min(12, playerCount));

  if (gameMode === "kulam_outbreak") {
    const outbreakBase: RoleId[] = [
      "mangkukulam",
      "babaylan",
      "albularyo",
      "marites",
      "lasinggero",
    ];
    if (count >= 6) outbreakBase.push("tanod");
    while (outbreakBase.length < count) {
      outbreakBase.push("lasinggero");
    }
    return outbreakBase.slice(0, count);
  }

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
        "lasinggero",
      ];
    case 8:
      return [
        "manananggal",
        "tiktik",
        "babaylan",
        "albularyo",
        "marites",
        "tanod",
        "lasinggero",
        "mangkukulam",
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
        "lasinggero",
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
        "lasinggero",
        "lasinggero",
        "mangkukulam",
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
        "lasinggero",
        "lasinggero",
        "lasinggero",
        "mangkukulam",
      ];
    default:
      return [
        "manananggal",
        "tiktik",
        "sigbin",
        "tikbalang",
        "babaylan",
        "albularyo",
        "marites",
        "tanod",
        "lasinggero",
        "lasinggero",
        "lasinggero",
        "mangkukulam",
      ];
  }
}

export function isMonsterRole(role: RoleId | null): boolean {
  return (
    role === "manananggal" ||
    role === "tiktik" ||
    role === "sigbin" ||
    role === "tikbalang"
  );
}

export const AFTERLIFE_FORMS = {
  guardian_angel: {
    id: "guardian_angel" as const,
    name: "Guardian Angel",
    title: "Anghel de la Guarda",
    allyLabel: "Aids Taumbayan (Barrio)",
    image: "/cards/guardian_angel.jpg",
    shortDesc:
      "Watch over the living Barrio from above with a one-time Divine Shield.",
    skills: [
      {
        id: "angel_shield" as const,
        name: "Divine Shield",
        uses: "1 use per match",
        desc: "Protect 1 living player from a Kampon ng Dilim attack tonight.",
      },
    ],
  },
  white_lady: {
    id: "white_lady" as const,
    name: "White Lady",
    title: "Balete Drive Phantom",
    allyLabel: "Aids Kampon ng Dilim (Monsters)",
    image: "/cards/white_lady.jpg",
    shortDesc:
      "Return in the Balete mist to haunt 1 living player and block their night power.",
    skills: [
      {
        id: "lady_haunt" as const,
        name: "Balete Haunt",
        uses: "1 use per match",
        desc: "Terrify 1 living player to block their night power tonight.",
      },
    ],
  },
};

