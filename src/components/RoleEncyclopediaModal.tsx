"use client";

import { useState } from "react";
import { AFTERLIFE_FORMS, ROLE_ORDER, ROLES } from "@/lib/game/roles";
import type { Faction, RoleId } from "@/lib/game/types";
import { RoleCard } from "./RoleCard";
import { BookOpen, Ghost, Moon, Sparkles, Sun, Users, X } from "lucide-react";

interface RoleEncyclopediaModalProps {
  open: boolean;
  onClose: () => void;
  instructionsOnly?: boolean;
}

export function RoleEncyclopediaModal({
  open,
  onClose,
  instructionsOnly = false,
}: RoleEncyclopediaModalProps) {
  const [filter, setFilter] = useState<"all" | Faction>("all");
  const [selectedRole, setSelectedRole] = useState<RoleId | null>(null);

  if (!open) return null;

  const filteredRoles = ROLE_ORDER.filter(
    (id) => filter === "all" || ROLES[id].faction === filter
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className={`relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl border border-lantern-400/30 bg-twilight-900 shadow-2xl ${
          instructionsOnly ? "max-w-3xl" : "max-w-5xl"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-lantern-400" />
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-lantern-300 sm:text-xl">
                {instructionsOnly
                  ? "How to Play Takipsilim"
                  : "Takipsilim Field Guide & Rules"}
              </h2>
              <p className="text-xs text-slate-400">
                {instructionsOnly
                  ? "Quick guide to surviving the night in Barangay Takipsilim"
                  : "Rules, creatures, and afterlife spirits"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Close guide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Quick 3-step How to Play */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-twilight-950/70 p-4">
              <div className="flex items-center gap-2 text-lantern-400">
                <Moon className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  1. Night Falls
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Everyone gets 1 secret folklore card, while <strong>3 extra cards</strong>{" "}
                sit face-down in the Center. At night, Monsters blindly hunt in the dark
                (they only know how many Enkanto are alive!) while defenders and neutrals
                use their abilities.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-twilight-950/70 p-4">
              <div className="flex items-center gap-2 text-mystic-400">
                <Sun className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  2. Dawn & Town Hall
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                At sunrise, the barrio learns who survived the night. Share clues,
                interrogate suspects, and expose bluffs—in chat or face-to-face using{" "}
                <strong>No Chat Mode</strong>!
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-twilight-950/70 p-4">
              <div className="flex items-center gap-2 text-rose-400">
                <Users className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  3. Trial & Victory
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Vote to banish 1 suspect! <strong>Barrio</strong> wins by banishing or
                purifying all monsters. <strong>Kampon ng Dilim</strong> wins when
                monsters equal villagers. <strong>Tikbalang</strong> wins instantly if
                voted out!
              </p>
            </div>
          </div>

          {instructionsOnly && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-lantern-400/20 bg-twilight-950/70 p-4">
                <div className="flex items-center gap-2 text-lantern-300">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    3 Center Cards &amp; Barrio Events
                  </span>
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                  <li>
                    &bull; <strong>3 Center Cards:</strong> 3 unused roles stay face-down
                    until Game Over—only <strong>Marites</strong> can peek at 2 of them
                    at night!
                  </li>
                  <li>
                    &bull; <strong>Pulang Buwan (Blood Moon):</strong> Disables the
                    Albularyo&apos;s garlic shield for one night.
                  </li>
                  <li>
                    &bull; <strong>Barrio Brownout &amp; Full Moon:</strong> Random
                    midnight twists that blur clues or boost protection.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-cyan-400/20 bg-twilight-950/70 p-4">
                <div className="flex items-center gap-2 text-cyan-300">
                  <Ghost className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Afterlife &amp; Party Options
                  </span>
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                  <li>
                    &bull; <strong>Afterlife Spirits:</strong> Eliminated players can
                    return once as a <strong>Guardian Angel</strong> (1-use shield) or{" "}
                    <strong>White Lady</strong> (1-use block).
                  </li>
                  <li>
                    &bull; <strong>Party Modes:</strong> Hosts can turn on{" "}
                    <strong>No Chat Mode</strong> and <strong>No Timer (Host Control)</strong>{" "}
                    for live group play!
                  </li>
                  <li>
                    &bull; <strong>Tip:</strong> Tap any character card on the homepage
                    to inspect its exact ability.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {!instructionsOnly && (
          <>
          {/* Faction Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-white">
              Creature & Barrio Roster (Tap any card for details)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "All (10)" },
                  { id: "monsters", label: "Kampon ng Dilim" },
                  { id: "barrio", label: "Taumbayan" },
                  { id: "neutral", label: "Mga Ligaw" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    filter === tab.id
                      ? "bg-lantern-400 text-twilight-950"
                      : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Selected detail or grid */}
          {selectedRole ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setSelectedRole(null)}
                className="text-xs font-semibold text-lantern-400 hover:text-lantern-300"
              >
                &larr; Back to all creatures
              </button>
              <RoleCard roleId={selectedRole} />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {filteredRoles.map((roleId) => (
                <button
                  key={roleId}
                  type="button"
                  onClick={() => setSelectedRole(roleId)}
                  className="text-left focus:outline-none"
                >
                  <RoleCard roleId={roleId} compact />
                </button>
              ))}
            </div>
          )}

          {/* Afterlife Spirits Section */}
          <div className="border-t border-white/10 pt-5">
            <h3 className="font-display text-base font-bold text-lantern-300">
              Afterlife Spirits (Choose When Eliminated!)
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Eliminated players don&apos;t sit idle—choose whether to help the
              living Barrio or side with the Enkanto at night!
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(["guardian_angel", "white_lady"] as const).map((formId) => {
                const info = AFTERLIFE_FORMS[formId];
                const isAngel = formId === "guardian_angel";
                return (
                  <div
                    key={formId}
                    className={`flex gap-3 rounded-xl border p-3.5 ${
                      isAngel
                        ? "border-amber-400/35 bg-amber-500/10"
                        : "border-cyan-400/35 bg-cyan-950/35"
                    }`}
                  >
                    <img
                      src={info.image}
                      alt={info.name}
                      className="h-28 w-20 shrink-0 rounded-lg border border-lantern-400/40 object-cover"
                    />
                    <div className="min-w-0 space-y-1.5 text-xs">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          isAngel
                            ? "bg-amber-400/20 text-amber-200"
                            : "bg-cyan-400/20 text-cyan-200"
                        }`}
                      >
                        {info.allyLabel}
                      </span>
                      <h4 className="font-display text-base font-bold text-white">
                        {info.name}
                      </h4>
                      <ul className="space-y-1 text-[11px] text-slate-300">
                        {info.skills.map((s) => (
                          <li key={s.id}>
                            <strong className="text-lantern-300">{s.name}</strong> (
                            {s.uses}): {s.desc}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          </>
          )}
        </div>
      </div>
    </div>
  );
}
