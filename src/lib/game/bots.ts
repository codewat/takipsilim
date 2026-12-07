import { isMonsterRole } from "./roles";
import { pickRandom } from "./narration";
import type { AfterlifeForm, NightActionPayload, Player, RoleId } from "./types";

export const BOT_NAMES = [
  "Mang Kanor",
  "Aling Bebang",
  "Kuya Jun",
  "Ate Tess",
  "Totoy",
  "Inday",
  "Cardo",
  "Lorna",
  "Bong",
  "Nene",
  "Dodong",
  "Marisol",
  "Berto",
  "Chona",
  "Ping",
  "Glenda",
];

export interface BotMemory {
  suspicion: Record<string, number>; // playerId -> suspicion score (-100 to +100)
  knownMonsters: Set<string>;
  knownBarrio: Set<string>;
  maritesPeeks: Array<{
    night: number;
    targetId: string;
    targetName: string;
    role: RoleId;
  }>;
  maritesCenterPeeks: Array<{
    night: number;
    roles: RoleId[];
  }>;
  babaylanPurifiedTarget: string | null;
  albularyoSavedLastNight: string | null;
  spokenThisDay: number;
}

export function createBotMemory(): BotMemory {
  return {
    suspicion: {},
    knownMonsters: new Set<string>(),
    knownBarrio: new Set<string>(),
    maritesPeeks: [],
    maritesCenterPeeks: [],
    babaylanPurifiedTarget: null,
    albularyoSavedLastNight: null,
    spokenThisDay: 0,
  };
}

export function adjustSuspicion(
  mem: BotMemory,
  targetId: string,
  delta: number
): void {
  const cur = mem.suspicion[targetId] ?? 0;
  mem.suspicion[targetId] = Math.max(-100, Math.min(100, cur + delta));
}

export function pickBotNightAction(
  bot: Player,
  players: Player[],
  mem: BotMemory,
  dayNumber: number,
  canRepeatProtect: boolean,
  monstersHungover = false
): NightActionPayload {
  const aliveOthers = players.filter((p) => p.alive && p.id !== bot.id);

  if (!bot.role || aliveOthers.length === 0) {
    return { actionType: "skip", targetId: null };
  }

  switch (bot.role) {
    case "manananggal":
    case "tiktik": {
      if (monstersHungover) {
        return { actionType: "skip", targetId: null };
      }
      // Blind pack: monsters don't know who fellow monsters are!
      const target = pickRandom(aliveOthers);
      return { actionType: "kill", targetId: target.id };
    }

    case "sigbin": {
      const target = pickRandom(aliveOthers);
      if (monstersHungover) {
        // Hungover Sigbin cannot Hunt (kill), only Sabotage (block)!
        return { actionType: "block", targetId: target.id };
      }
      const aliveMonstersCount = players.filter(
        (p) => p.alive && isMonsterRole(p.role)
      ).length;
      // If Sigbin is the last Enkanto left, always Hunt (kill); otherwise mix Sabotage & Hunt
      if (aliveMonstersCount <= 1 || Math.random() < 0.3) {
        return { actionType: "kill", targetId: target.id };
      }
      return { actionType: "block", targetId: target.id };
    }

    case "babaylan": {
      const attempts = bot.babaylanAttemptsLeft ?? 0;
      if (attempts <= 0 || bot.babaylanPurifiedSomeone) {
        return { actionType: "skip", targetId: null };
      }
      // On Night 1 with no clues, 50% chance to save ritual for Night 2
      if (dayNumber === 1 && Math.random() < 0.45) {
        return { actionType: "skip", targetId: null };
      }
      const unverified = aliveOthers.filter((p) => !mem.knownBarrio.has(p.id));
      const pool = unverified.length > 0 ? unverified : aliveOthers;
      const sorted = [...pool].sort(
        (a, b) => (mem.suspicion[b.id] ?? 0) - (mem.suspicion[a.id] ?? 0)
      );
      const pick = Math.random() < 0.75 ? sorted[0] : pickRandom(pool);
      return { actionType: "purify", targetId: pick.id };
    }

    case "albularyo": {
      const candidates = players.filter(
        (p) =>
          p.alive &&
          (canRepeatProtect || p.id !== bot.lastProtectedId)
      );
      if (candidates.length === 0) {
        return { actionType: "skip", targetId: null };
      }
      // Prefer known barrio allies or self on early nights
      const knownAllies = candidates.filter((p) => mem.knownBarrio.has(p.id));
      if (knownAllies.length > 0 && Math.random() < 0.7) {
        return { actionType: "protect", targetId: pickRandom(knownAllies).id };
      }
      return { actionType: "protect", targetId: pickRandom(candidates).id };
    }

    case "marites": {
      const alreadyPeekedCenter = (bot.maritesPeekedCenterIndices?.length ?? 0) >= 2;
      // On Night 1 (or if hasn't checked center yet), 35% chance to peek 2 of 3 Center Cards!
      if (!alreadyPeekedCenter && dayNumber === 1 && Math.random() < 0.35) {
        const pairs: Array<[number, number]> = [
          [0, 1],
          [0, 2],
          [1, 2],
        ];
        return {
          actionType: "peek_center",
          targetId: null,
          centerIndices: pickRandom(pairs),
        };
      }
      const unverified = aliveOthers.filter(
        (p) => !mem.knownBarrio.has(p.id) && !mem.knownMonsters.has(p.id)
      );
      const pool = unverified.length > 0 ? unverified : aliveOthers;
      const target = pickRandom(pool);
      return { actionType: "peek_player", targetId: target.id };
    }

    case "mangkukulam": {
      if (!bot.kulamUsed && aliveOthers.length > 0) {
        // Convert someone on Night 1 or Night 2
        if (dayNumber >= 2 || Math.random() < 0.65) {
          const target = pickRandom(aliveOthers);
          return { actionType: "convert", targetId: target.id };
        }
      }
      return { actionType: "skip", targetId: null };
    }

    default:
      return { actionType: "skip", targetId: null };
  }
}

export function pickBotDayVote(
  bot: Player,
  players: Player[],
  mem: BotMemory,
  dayNumber: number
): string {
  const aliveOthers = players.filter((p) => p.alive && p.id !== bot.id);
  if (aliveOthers.length === 0) return "SKIP";

  // Blind Monsters & Mangkukulam vote to blend in (preferring whoever is drawing heat)
  if (isMonsterRole(bot.role) || bot.role === "mangkukulam") {
    const sorted = [...aliveOthers].sort(
      (a, b) => (mem.suspicion[b.id] ?? 0) - (mem.suspicion[a.id] ?? 0)
    );
    return Math.random() < 0.7 ? sorted[0].id : pickRandom(aliveOthers).id;
  }

  // Tikbalang votes chaotically to look suspicious
  if (bot.role === "tikbalang") {
    return pickRandom(aliveOthers).id;
  }

  // Known monster takes top priority!
  const knownAliveMonsters = aliveOthers.filter((p) =>
    mem.knownMonsters.has(p.id)
  );
  if (knownAliveMonsters.length > 0) {
    return knownAliveMonsters[0].id;
  }

  // Sort others by suspicion
  const ranked = [...aliveOthers].sort(
    (a, b) => (mem.suspicion[b.id] ?? 0) - (mem.suspicion[a.id] ?? 0)
  );
  const top = ranked[0];
  const topScore = mem.suspicion[top.id] ?? 0;

  if (topScore >= 18) {
    return top.id;
  }

  // On Day 1 with low info, sometimes skip
  if (dayNumber === 1 && Math.random() < 0.3) {
    return "SKIP";
  }

  return Math.random() < 0.75 ? top.id : pickRandom(aliveOthers).id;
}

export function pickBotTanodRevenge(
  bot: Player,
  players: Player[],
  mem: BotMemory
): string | null {
  const aliveOthers = players.filter((p) => p.alive && p.id !== bot.id);
  if (aliveOthers.length === 0) return null;
  const knownAlive = aliveOthers.filter((p) => mem.knownMonsters.has(p.id));
  if (knownAlive.length > 0) return knownAlive[0].id;
  const ranked = [...aliveOthers].sort(
    (a, b) => (mem.suspicion[b.id] ?? 0) - (mem.suspicion[a.id] ?? 0)
  );
  return ranked[0].id;
}

export function generateBotDayLine(
  bot: Player,
  players: Player[],
  mem: BotMemory,
  dayNumber: number,
  recentDeaths: Array<{ playerId: string; playerName: string }>
): { text: string; accusedId?: string; clearedId?: string } | null {
  const aliveOthers = players.filter((p) => p.alive && p.id !== bot.id);
  if (aliveOthers.length === 0) return null;

  // 1. Marites (Seer) with hot player OR center card peek intel!
  if (bot.role === "marites") {
    const caughtPeek = mem.maritesPeeks.find(
      (pk) =>
        (isMonsterRole(pk.role) || pk.role === "mangkukulam") &&
        aliveOthers.some((p) => p.id === pk.targetId)
    );
    if (caughtPeek) {
      return {
        text: `HOLD MY BINOCULARS! I peeked at ${caughtPeek.targetName}'s card last night—they're a ${caughtPeek.role.toUpperCase()}! Vote ${caughtPeek.targetName} out right now!`,
        accusedId: caughtPeek.targetId,
      };
    }
    const latestCenter = mem.maritesCenterPeeks[mem.maritesCenterPeeks.length - 1];
    if (latestCenter && latestCenter.night === dayNumber) {
      return {
        text: `Barrio chismis from the Center Table! I peeked at 2 Center Cards last night and saw ${latestCenter.roles
          .map((r) => r.toUpperCase())
          .join(" and ")} sitting face-down—so don't let anyone bluff those roles!`,
      };
    }
    const latest = mem.maritesPeeks[mem.maritesPeeks.length - 1];
    if (
      latest &&
      latest.night === dayNumber &&
      aliveOthers.some((p) => p.id === latest.targetId)
    ) {
      return {
        text: `Barrio chismis update: I checked ${latest.targetName}'s card last night—they're clean! Let's press someone else!`,
        clearedId: latest.targetId,
      };
    }
  }

  // 2. Babaylan (Enkanto Purifier) sharing purification results!
  if (bot.role === "babaylan") {
    if (mem.babaylanPurifiedTarget) {
      const purified = players.find((p) => p.id === mem.babaylanPurifiedTarget);
      if (purified && purified.alive) {
        return {
          text: `MIRACLE IN THE BARRIO! I performed Sacred Purification on ${purified.name} last night and cleansed their Enkanto curse! ${purified.name} is now a human Lasinggero—don't vote them out!`,
          clearedId: purified.id,
        };
      }
    }
    const cleared = aliveOthers.find((p) => mem.knownBarrio.has(p.id));
    if (cleared && Math.random() < 0.5) {
      return {
        text: `I tried purifying ${cleared.name} last night and the sacred smoke stayed pure white—${cleared.name} is already human!`,
        clearedId: cleared.id,
      };
    }
  }

  // 3. Albularyo bragging after a save
  if (bot.role === "albularyo" && mem.albularyoSavedLastNight) {
    const saved = players.find((p) => p.id === mem.albularyoSavedLastNight);
    if (saved) {
      return {
        text: `Ha! Nobody died last night because my premium Ilocos garlic and sacred lana oil actually blocked an attack! You're welcome, barrio!`,
      };
    }
  }

  // 3b. Lasinggero playful warning to monsters
  if (bot.role === "lasinggero" && Math.random() < 0.25) {
    const drunkLines = [
      `Hey monsters, fair warning—if you bite me tonight, my 100-proof lambanog blood is gonna knock your whole pack out tomorrow!`,
      `I may smell like tuba, but I can still tell someone here is lying through their fangs!`,
    ];
    return { text: pickRandom(drunkLines) };
  }

  // 4. Tikbalang trying to get voted out hilariously!
  if (bot.role === "tikbalang") {
    const baitLines = [
      `Why is everyone staring at my totally normal human knees?! I definitely wasn't lurking near the balete tree at midnight!`,
      `Haha, if you vote me out I swear you'll regret it—wait no, I mean I'm 100% NOT a monster! Why would I know what a Manananggal eats?!`,
      `Look, I'm just saying... maybe whoever has the loudest footsteps at 3 AM is innocent. Please stop looking at my shoes.`,
      `Honestly, ${pickRandom(aliveOthers).name} is acting way too innocent. Almost as innocent as ME when I accidentally turned my shirt inside out!`,
    ];
    return { text: pickRandom(baitLines) };
  }

  // 5. Monster or Mangkukulam bluffing & framing someone (blind to fellow monsters!)
  if (isMonsterRole(bot.role) || bot.role === "mangkukulam") {
    const target = pickRandom(aliveOthers);
    const bluffs = [
      `Not gonna lie, ${target.name} has been suspiciously quiet since sunrise. Checking your basement, ${target.name}?`,
      `Wait a minute—why did ${target.name} smell like bat wings and sulfur earlier? Just asking questions!`,
      `I locked my doors and ate cold pandesal all night. Meanwhile, ${target.name} looks way too calm about this!`,
      `Everyone calm down and think logically: ${target.name} is giving major Tiktik rooftop energy right now.`,
      `If we don't vote out ${target.name} today, the Manananggal is gonna eat the whole barangay!`,
    ];
    return { text: pickRandom(bluffs), accusedId: target.id };
  }

  // 6. General Barrio suspicion or comedy banter
  const ranked = [...aliveOthers].sort(
    (a, b) => (mem.suspicion[b.id] ?? 0) - (mem.suspicion[a.id] ?? 0)
  );
  const topSuspect = ranked[0];
  if ((mem.suspicion[topSuspect.id] ?? 0) >= 15) {
    const lines = [
      `I don't buy ${topSuspect.name}'s alibi at all. My vote is leaning toward ${topSuspect.name}.`,
      `Something feels super off about ${topSuspect.name}. Where were you when the dogs started howling?`,
      `Can we please put ${topSuspect.name} on the hot seat? Too many clues pointing their way.`,
    ];
    return { text: pickRandom(lines), accusedId: topSuspect.id };
  }

  const casualLines = [
    `Okay barrio, who heard that weird flapping sound above the sari-sari store last night?`,
    `I swear I saw shadows near the banana grove. ${pickRandom(aliveOthers).name}, why were you awake so late?`,
    `Reminder to everyone: if you're the Babaylan or Marites and you saw something real, speak up before it's too late!`,
    `My rooster refused to crow this morning. That only happens when a monster is sitting right here with us.`,
    `Don't just vote blindly—watch who starts panicking the moment their name gets mentioned!`,
  ];
  return { text: pickRandom(casualLines) };
}

export function generateBotReplyToMention(
  bot: Player,
  speakerName: string,
  messageText: string
): string {
  const lower = messageText.toLowerCase();
  const soundsAccusatory =
    /sus|monster|aswang|manananggal|tiktik|sigbin|vote|kill|liar|guilty|caught|saw|evil/.test(
      lower
    );

  if (bot.role === "tikbalang") {
    return pickRandom([
      `Whoa ${speakerName}, why are you accusing ME?! Are you gonna vote me out?! Go ahead, see what happens! (Definitely don't though... unless?)`,
      `Relax ${speakerName}! Just because I like hanging out in balete trees doesn't mean you should all vote me out right now!`,
    ]);
  }

  if (soundsAccusatory) {
    if (isMonsterRole(bot.role)) {
      return pickRandom([
        `Excuse me, ${speakerName}?! That's classic monster deflection right there! Everyone look at ${speakerName}!`,
        `Whoa, chill ${speakerName}! I was literally asleep hugging my garlic pillow! Why are you pushing so hard on me?`,
        `Really, ${speakerName}? Zero proof and pure vibes? Sounds like something a Tiktik would say!`,
      ]);
    }
    return pickRandom([
      `Hey ${speakerName}, don't waste a barrio vote on me! I'm on Town's side—check your clues!`,
      `Hold on ${speakerName}, I'm literally just trying to survive till breakfast! Why are you pointing at me?!`,
      `If you banish me, ${speakerName}, the monsters are gonna throw a fiesta tonight. Trust me on this.`,
    ]);
  }

  return pickRandom([
    `Good point, ${speakerName}. I'm keeping my eyes peeled this round.`,
    `Wait, ${speakerName}, let's hear everyone's alibis first before we grab the torches.`,
    `Honestly ${speakerName}, half this barangay looks guilty right now.`,
  ]);
}

export function generateMonsterWhisper(
  bot: Player,
  targetName: string,
  role: RoleId | null
): string {
  if (role === "sigbin") {
    return pickRandom([
      `Hehehe... walking backward to scramble ${targetName}'s power tonight!`,
      `I'll jam ${targetName}'s ritual tonight so they can't interfere.`,
    ]);
  }
  return pickRandom([
    `Let's swoop down on ${targetName} tonight—their hut smells delicious.`,
    `Voting ${targetName} for dinner. Don't forget to hide your lower torso!`,
    `${targetName} talks too much during Day. Let's silence them tonight.`,
  ]);
}

export function pickBotAfterlifeForm(bot: Player): AfterlifeForm {
  if (isMonsterRole(bot.role)) {
    return "white_lady";
  }
  if (bot.role === "tikbalang") {
    return Math.random() < 0.65 ? "white_lady" : "guardian_angel";
  }
  // Villagers usually become Guardian Angels, unless feeling extra vengeful after being banished!
  if (bot.eliminatedBy?.includes("Banished") && Math.random() < 0.25) {
    return "white_lady";
  }
  return "guardian_angel";
}

export function pickBotAfterlifeAction(
  bot: Player,
  players: Player[],
  mem: BotMemory
): NightActionPayload {
  const alive = players.filter((p) => p.alive);
  if (alive.length === 0 || !bot.afterlifeForm) {
    return { actionType: "skip", targetId: null };
  }

  if (bot.afterlifeForm === "guardian_angel") {
    const allies = alive.filter((p) => !isMonsterRole(p.role));
    const pool = allies.length > 0 ? allies : alive;
    const preferred = pool.filter((p) => mem.knownBarrio.has(p.id));
    const target = preferred.length > 0 ? pickRandom(preferred) : pickRandom(pool);

    if (!bot.angelShieldUsed && Math.random() < 0.55) {
      return { actionType: "angel_shield", targetId: target.id };
    }
    if (!bot.angelWardUsed && Math.random() < 0.45) {
      return { actionType: "angel_ward", targetId: target.id };
    }
    if (Math.random() < 0.65) {
      return { actionType: "angel_omen", targetId: target.id };
    }
    return { actionType: "skip", targetId: null };
  }

  // White Lady aids Kampon ng Dilim!
  const villagers = alive.filter((p) => !isMonsterRole(p.role));
  const monsters = alive.filter((p) => isMonsterRole(p.role));

  if (!bot.ladyHauntUsed && villagers.length > 0 && Math.random() < 0.55) {
    return { actionType: "lady_haunt", targetId: pickRandom(villagers).id };
  }
  if (!bot.ladyFogUsed && monsters.length > 0 && Math.random() < 0.5) {
    return { actionType: "lady_fog", targetId: pickRandom(monsters).id };
  }
  if (villagers.length > 0 && Math.random() < 0.6) {
    return { actionType: "lady_chill", targetId: pickRandom(villagers).id };
  }
  return { actionType: "skip", targetId: null };
}
