import os from "node:os";
import { NextResponse } from "next/server";

export function GET() {
  const nets = os.networkInterfaces();
  let lanIp: string | null = null;
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === "IPv4" && !net.internal) {
        lanIp = net.address;
        break;
      }
    }
    if (lanIp) break;
  }

  return NextResponse.json({
    lanIp,
    port: process.env.PORT ?? "3030",
  });
}
