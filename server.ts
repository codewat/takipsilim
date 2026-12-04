import { createServer } from "node:http";
import os from "node:os";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { GameManager } from "./src/lib/game/engine";
import type {
  AfterlifeForm,
  NightActionPayload,
  RoleId,
  RoomSettings,
} from "./src/lib/game/types";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = parseInt(process.env.PORT ?? "3030", 10);

function getLocalLanIp(): string | null {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === "IPv4" && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    if (req.url?.startsWith("/socket.io")) return;
    handle(req, res);
  });

  const io = new SocketIOServer(httpServer, {
    path: "/socket.io",
    cors: { origin: "*", methods: ["GET", "POST"] },
    transports: ["polling", "websocket"],
    pingTimeout: 30000,
    pingInterval: 15000,
  });

  const game = new GameManager((roomCode) => {
    const sockets = game.getRoomPlayerSockets(roomCode);
    for (const { playerId, socketId } of sockets) {
      const state = game.getClientState(roomCode, playerId);
      if (state) {
        io.to(socketId).emit("room:state", state);
      }
    }
  });

  io.on("connection", (socket) => {
    socket.on(
      "room:create",
      (
        data: {
          playerName: string;
          playerId: string;
          autoBotCount?: number;
          autoStart?: boolean;
          modMode?: boolean;
          hostForcedRole?: RoleId | null;
          modPeekAllRoles?: boolean;
        },
        ack?: (res: { ok: boolean; roomCode?: string; error?: string }) => void
      ) => {
        try {
          const { roomCode } = game.createRoom(
            data.playerName,
            data.playerId,
            socket.id,
            {
              autoBotCount: data.autoBotCount,
              autoStart: data.autoStart,
              modMode: data.modMode,
              hostForcedRole: data.hostForcedRole,
              modPeekAllRoles: data.modPeekAllRoles,
            }
          );
          ack?.({ ok: true, roomCode });
        } catch (err) {
          ack?.({
            ok: false,
            error: err instanceof Error ? err.message : "Failed to create room.",
          });
        }
      }
    );

    socket.on(
      "room:join",
      (
        data: { roomCode: string; playerName: string; playerId: string },
        ack?: (res: { ok: boolean; roomCode?: string; error?: string }) => void
      ) => {
        const result = game.joinRoom(
          data.roomCode,
          data.playerName,
          data.playerId,
          socket.id
        );
        ack?.(result);
      }
    );

    socket.on(
      "room:leave",
      (data: { roomCode: string; playerId: string }) => {
        game.leaveRoom(data.roomCode, data.playerId);
      }
    );

    socket.on(
      "room:addBot",
      (
        data: { roomCode: string; playerId: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        ack?.(game.addBot(data.roomCode, data.playerId));
      }
    );

    socket.on(
      "room:removeBot",
      (
        data: { roomCode: string; playerId: string; botId?: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        ack?.(game.removeBot(data.roomCode, data.playerId, data.botId));
      }
    );

    socket.on(
      "room:fillBots",
      (
        data: { roomCode: string; playerId: string; targetCount: number },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        ack?.(game.fillBotsToTarget(data.roomCode, data.playerId, data.targetCount));
      }
    );

    socket.on(
      "room:settings",
      (data: { roomCode: string; playerId: string; settings: Partial<RoomSettings> }) => {
        game.updateSettings(data.roomCode, data.playerId, data.settings);
      }
    );

    socket.on(
      "game:start",
      (
        data: { roomCode: string; playerId: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        ack?.(game.startGame(data.roomCode, data.playerId));
      }
    );

    socket.on(
      "game:returnLobby",
      (data: { roomCode: string; playerId: string }) => {
        game.returnToLobby(data.roomCode, data.playerId);
      }
    );

    socket.on(
      "game:ready",
      (data: { roomCode: string; playerId: string }) => {
        game.markReady(data.roomCode, data.playerId);
      }
    );

    socket.on(
      "game:nightAction",
      (
        data: { roomCode: string; playerId: string; action: NightActionPayload },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        ack?.(game.submitNightAction(data.roomCode, data.playerId, data.action));
      }
    );

    socket.on(
      "game:vote",
      (
        data: { roomCode: string; playerId: string; targetId: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        ack?.(game.submitDayVote(data.roomCode, data.playerId, data.targetId));
      }
    );

    socket.on(
      "game:tanodRevenge",
      (
        data: { roomCode: string; playerId: string; targetId: string | null },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        ack?.(game.submitTanodRevenge(data.roomCode, data.playerId, data.targetId));
      }
    );

    socket.on(
      "game:chooseAfterlife",
      (
        data: { roomCode: string; playerId: string; form: AfterlifeForm },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        ack?.(game.chooseAfterlife(data.roomCode, data.playerId, data.form));
      }
    );

    socket.on(
      "game:hostAdvance",
      (
        data: { roomCode: string; playerId: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        ack?.(game.hostAdvancePhase(data.roomCode, data.playerId));
      }
    );

    socket.on(
      "chat:send",
      (data: {
        roomCode: string;
        playerId: string;
        text: string;
        channel: "public" | "monsters";
      }) => {
        game.sendChat(data.roomCode, data.playerId, data.text, data.channel);
      }
    );

    socket.on("disconnect", () => {
      game.handleDisconnect(socket.id);
    });
  });

  httpServer.listen(port, hostname, () => {
    const lanIp = getLocalLanIp();
    console.log(`\n🌙 TAKIPSILIM server ready!`);
    console.log(`   Local:   http://localhost:${port}`);
    if (lanIp) {
      console.log(`   Wi-Fi:   http://${lanIp}:${port}`);
    }
    console.log("");
  });
});
