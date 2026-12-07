import type { NightEventType } from "./types";

export const EVENT_INFO: Record<
  NightEventType,
  { name: string; badge: string; desc: string }
> = {
  calm: {
    name: "Twilight Vigil",
    badge: "Normal Night",
    desc: "Crickets chirp across Barangay Takipsilim. All abilities work normally.",
  },
  brownout: {
    name: "Barrio Brownout",
    badge: "Special Event",
    desc: "Someone forgot to pay the electric bill! When Marites peeks at a player, she can only sense Monster vs Barrio—not their exact card.",
  },
  blood_moon: {
    name: "Pulang Buwan (Blood Moon)",
    badge: "Special Event",
    desc: "An eerie crimson moon rises! The Albularyo's garlic shield is weakened and CANNOT protect anyone tonight!",
  },
  full_moon: {
    name: "Liwanag ng Buwan (Full Moon)",
    badge: "Special Event",
    desc: "Bright silver moonlight bathes the nipa huts. The Albularyo can even protect the same villager twice in a row tonight!",
  },
};

const MONSTER_KILL_HEADLINES = [
  (name: string) =>
    `${name} didn't make it to morning pandesal. Witnesses spotted a suspicious lower torso jogging behind the sari-sari store.`,
  (name: string) =>
    `${name} was taken in the dead of night! All that remained was a startled rooster and a faint scent of midnight sulfur.`,
  (name: string) =>
    `The barrio wakes up in shock—${name} vanished from their bahay kubo while a very suspicious bird kept shouting "tik-tik!" on the roof.`,
  (name: string) =>
    `${name} is gone! Neighbors heard flapping wings at 2 AM, followed by someone yelling "Wait, I dropped my tsinelas!"`,
  (name: string) =>
    `Tragedy in Barangay Takipsilim: ${name} was ambushed before dawn. Their trusty walis-tambo broomstick stood no chance.`,
];

const KULAM_KILL_HEADLINES = [
  (name: string) =>
    `${name} collapsed after a mysterious midnight curse! A suspiciously tiny straw doll was found next to their morning coffee.`,
  (name: string) =>
    `Dark magic struck! ${name} fell victim to the Mangkukulam's Kulam potion—even their lucky anting-anting melted.`,
];

const PEACEFUL_DAWN_HEADLINES = [
  "Miracle at Dawn! Everyone woke up intact—either the Albularyo's garlic worked overtime, or the monsters got stuck in barrio traffic.",
  "Nobody died last night! The smell of Ilocos garlic was so powerful it made two banana trees cry.",
  "A peaceful sunrise! Every villager made it to the pandesal line alive and suspiciously caffeinated.",
  "Zero casualties overnight! Someone's prayers—or a well-timed coconut oil shield—ruined the monsters' midnight snack.",
];

const BANISH_LINES = [
  (name: string) =>
    `The barrio has spoken! ${name} was escorted straight past the balete tree with a one-way ticket out of town.`,
  (name: string) =>
    `By majority vote (and loud pointing), ${name} has been banished from Barangay Takipsilim!`,
  (name: string) =>
    `${name} tried to blame their neighbor, failed miserably, and was promptly chased out with brooms and flashlights.`,
];

const TIE_VOTE_LINES = [
  "The vote ended in a chaotic tie! Everyone started arguing about who borrowed whose electric fan, so nobody was banished today.",
  "Too many suspects, not enough consensus! The barrio couldn't agree, and everyone went home glaring at each other.",
  "Deadlock at the town hall! With no majority, everyone keeps their seat—for now.",
];

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function getMonsterDeathHeadline(playerName: string): string {
  return pickRandom(MONSTER_KILL_HEADLINES)(playerName);
}

export function getKulamDeathHeadline(playerName: string): string {
  return pickRandom(KULAM_KILL_HEADLINES)(playerName);
}

export function getPeacefulDawnHeadline(): string {
  return pickRandom(PEACEFUL_DAWN_HEADLINES);
}

export function getBanishLine(playerName: string): string {
  return pickRandom(BANISH_LINES)(playerName);
}

export function getTieVoteLine(): string {
  return pickRandom(TIE_VOTE_LINES);
}
