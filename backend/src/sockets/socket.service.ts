import type { Server } from "socket.io";

let io: Server | undefined;

export function setSocketServer(server: Server): void {
  io = server;
}

export function emitToRoom(room: string, event: string, payload: unknown): void {
  io?.to(room).emit(event, payload);
}
