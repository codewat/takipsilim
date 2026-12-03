"use client";

import { io, type Socket } from "socket.io-client";

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io({
      path: "/socket.io",
      transports: ["websocket", "polling"],
      autoConnect: true,
    });
  }
  return socketInstance;
}

const PLAYER_ID_KEY = "takipsilim_player_id";
const PLAYER_NAME_KEY = "takipsilim_player_name";

export function getOrCreatePlayerId(): string {
  if (typeof window === "undefined") return "ssr";
  let id = window.localStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    window.localStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

export function getSavedPlayerName(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(PLAYER_NAME_KEY) ?? "";
}

export function savePlayerName(name: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 20));
}
