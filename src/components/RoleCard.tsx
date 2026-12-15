"use client";

import { AFTERLIFE_FORMS, ROLES } from "@/lib/game/roles";
import type { AfterlifeForm, RoleId } from "@/lib/game/types";
import { Flame, Ghost, Shield, Sparkles } from "lucide-react";

interface RoleCardProps {
  roleId: RoleId;
  compact?: boolean;
  subtitleOverride?: string;
}

export function factionBadgeStyle(faction: "monsters" | "barrio" | "neutral") {
  if (faction === "monsters") {
    return {
      pill: "bg-blood-600/25 text-rose-200 border-blood-500/50",
      border: "border-blood-500/40",
      glow: "from-blood-600/25 via-transparent to-transparent",
      icon: Flame,
    };
  }
  if (faction === "neutral") {
    return {
      pill: "bg-purple-500/25 text-purple-200 border-purple-400/50",
      border: "border-purple-400/40",
      glow: "from-purple-500/25 via-transparent to-transparent",
      icon: Sparkles,
    };
  }
  return {
    pill: "bg-mystic-500/20 text-emerald-200 border-mystic-400/50",
    border: "border-mystic-400/35",
    glow: "from-mystic-500/20 via-transparent to-transparent",
    icon: Shield,
  };
}

export function RoleCard({ roleId, compact = false, subtitleOverride }: RoleCardProps) {
  const role = ROLES[roleId];
  const style = factionBadgeStyle(role.faction);
  const FactionIcon = style.icon;

  if (compact) {
    return (
      <div
        className={`group relative overflow-hidden rounded-xl border ${style.border} bg-twilight-900/90 tarot-frame transition-transform duration-200 hover:-translate-y-1`}
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-twilight-950">
          <img
            src={role.image}
            alt={role.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-twilight-950 via-twilight-950/35 to-transparent" />
          <div className="absolute left-2.5 top-2.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md ${style.pill}`}
            >
              <FactionIcon className="h-3 w-3" />
              {role.faction === "monsters"
                ? "Monster"
                : role.faction === "neutral"
                  ? "Neutral"
                  : "Barrio"}
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 p-3">
            <h4 className="font-display text-base font-bold tracking-wide text-lantern-300">
              {role.name}
            </h4>
            <p className="text-[11px] text-slate-300 line-clamp-1">
              {subtitleOverride ?? role.title}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border ${style.border} bg-twilight-900/95 tarot-frame`}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${style.glow}`} />

      <div className="relative aspect-[3/4] w-full overflow-hidden bg-twilight-950">
        <img
          src={role.image}
          alt={role.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-twilight-900 via-twilight-950/30 to-transparent" />
        <div className="absolute left-3 top-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-md ${style.pill}`}
          >
            <FactionIcon className="h-3.5 w-3.5" />
            {role.factionLabel}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-4">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-lantern-400/90">
            {role.title}
          </p>
          <h3 className="font-display text-2xl font-bold tracking-wide text-white drop-shadow">
            {role.name}
          </h3>
        </div>
      </div>

      <div className="relative space-y-3 p-4 text-sm">
        <p className="leading-relaxed text-slate-200">{role.shortDesc}</p>

        <div className="rounded-xl border border-white/10 bg-twilight-950/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-lantern-400">
            Night Ability
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {role.nightActionDesc}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-twilight-950/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mystic-400">
            How to Win
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {role.winCondition}
          </p>
        </div>

        <p className="border-t border-white/10 pt-2.5 text-xs italic text-lantern-300/80">
          &ldquo;{role.comedyFlavor}&rdquo;
        </p>
      </div>
    </div>
  );
}

interface AfterlifeCardProps {
  formId: AfterlifeForm;
  compact?: boolean;
}

export function AfterlifeCard({ formId, compact = false }: AfterlifeCardProps) {
  const info = AFTERLIFE_FORMS[formId];
  const isAngel = formId === "guardian_angel";
  const pill = isAngel
    ? "bg-amber-400/20 text-amber-200 border-amber-400/50"
    : "bg-cyan-400/20 text-cyan-200 border-cyan-400/50";
  const border = isAngel ? "border-amber-400/45" : "border-cyan-400/45";
  const glow = isAngel
    ? "from-amber-400/20 via-transparent to-transparent"
    : "from-cyan-400/20 via-transparent to-transparent";

  if (compact) {
    return (
      <div
        className={`group relative overflow-hidden rounded-xl border ${border} bg-twilight-900/90 tarot-frame transition-transform duration-200 hover:-translate-y-1`}
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-twilight-950">
          <img
            src={info.image}
            alt={info.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-twilight-950 via-twilight-950/35 to-transparent" />
          <div className="absolute left-2.5 top-2.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md ${pill}`}
            >
              <Ghost className="h-3 w-3" />
              Afterlife
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 p-3">
            <h4 className="font-display text-base font-bold tracking-wide text-lantern-300">
              {info.name}
            </h4>
            <p className="text-[11px] text-slate-300 line-clamp-1">
              {info.title}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border ${border} bg-twilight-900/95 tarot-frame`}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${glow}`} />

      <div className="relative aspect-[3/4] w-full overflow-hidden bg-twilight-950">
        <img
          src={info.image}
          alt={info.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-twilight-900 via-twilight-950/30 to-transparent" />
        <div className="absolute left-3 top-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-md ${pill}`}
          >
            <Ghost className="h-3.5 w-3.5" />
            Afterlife Spirit
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-4">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-lantern-400/90">
            {info.title}
          </p>
          <h3 className="font-display text-2xl font-bold tracking-wide text-white drop-shadow">
            {info.name}
          </h3>
        </div>
      </div>

      <div className="relative space-y-3 p-4 text-sm">
        <p className="leading-relaxed text-slate-200">{info.shortDesc}</p>

        {info.skills.map((skill) => (
          <div
            key={skill.id}
            className="rounded-xl border border-white/10 bg-twilight-950/70 p-3"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-lantern-400">
              {skill.name} ({skill.uses})
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {skill.desc}
            </p>
          </div>
        ))}

        <div className="rounded-xl border border-white/10 bg-twilight-950/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mystic-400">
            Allegiance
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {info.allyLabel} — unlocked when you are eliminated during a match!
          </p>
        </div>
      </div>
    </div>
  );
}
