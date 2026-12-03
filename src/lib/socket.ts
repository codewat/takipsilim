"use client";

import { io, type Socket } from "socket.io-client";

let socketInstance: Socket | null = null;
let memoryPlayerId: string | null = null;
let memoryPlayerName = "";

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io({
      path: "/socket.io",
      // Polling first, then upgrade to WebSocket — far more reliable on mobile Chrome & Render proxies!
      transports: ["polling", "websocket"],
      upgrade: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      autoConnect: true,
    });
  } else if (socketInstance.disconnected) {
    socketInstance.connect();
  }
  return socketInstance;
}

const PLAYER_ID_KEY = "takipsilim_player_id";
const PLAYER_NAME_KEY = "takipsilim_player_name";

export function getOrCreatePlayerId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    let id = window.localStorage.getItem(PLAYER_ID_KEY);
    if (!id) {
      id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
      window.localStorage.setItem(PLAYER_ID_KEY, id);
    }
    memoryPlayerId = id;
    return id;
  } catch {
    if (!memoryPlayerId) {
      memoryPlayerId = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    }
    return memoryPlayerId;
  }
}

export function getSavedPlayerName(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(PLAYER_NAME_KEY) ?? memoryPlayerName;
  } catch {
    return memoryPlayerName;
  }
}

export function savePlayerName(name: string): void {
  const cleaned = name.trim().slice(0, 20);
  memoryPlayerName = cleaned;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLAYER_NAME_KEY, cleaned);
  } catch {
    // Ignore storage errors in restricted mobile webviews/incognito
  }
}
