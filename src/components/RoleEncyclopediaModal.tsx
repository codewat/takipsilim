"use client";

import { useState } from "react";
import { ROLE_ORDER, ROLES } from "@/lib/game/roles";
import type { Faction, RoleId } from "@/lib/game/types";
import { RoleCard } from "./RoleCard";
import { BookOpen, Moon, Sun, Users, X } from "lucide-react";

interface RoleEncyclopediaModalProps {
  open: boolean;
  onClose: () => void;
}

export function RoleEncyclopediaModal({
  open,
  onClose,
}: RoleEncyclopediaModalProps) {
  const [filter, setFilter] = useState<"all" | Faction>("all");
  const [selectedRole, setSelectedRole] = useState<RoleId | null>(null);

  if (!open) return null;

  const filteredRoles = ROLE_ORDER.filter(
    (id) => filter === "all" || ROLES[id].faction === filter
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6">
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-lantern-400/30 bg-twilight-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-lantern-400" />
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-lantern-300 sm:text-xl">
                Takipsilim Field Guide & Rules
              </h2>
              <p className="text-xs text-slate-400">
                How to survive the night in Barangay Takipsilim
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
                Everyone gets a secret Philippine folklore card. At night, Monsters
                pick a victim while the Babaylan, Albularyo, Marites, and Mangkukulam
                secretly use their abilities.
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
                At sunrise, the barrio learns who survived (or whose torso was left
                behind the sari-sari store). Share clues, interrogate suspects, and
                expose bluffs in chat!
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
                Vote to banish 1 suspect! <strong>Barrio</strong> wins by banishing
                all monsters. <strong>Kampon ng Dilim</strong> wins when monsters
                equal villagers. <strong>Tikbalang</strong> wins instantly if voted
                out!
              </p>
            </div>
          </div>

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
        </div>
      </div>
    </div>
  );
}
