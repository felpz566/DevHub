export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting";

export interface StudioHandshake {
  type: "studio:handshake";
  protocolVersion: 1;
  sessionId: string;
}

export interface StudioHeartbeat {
  type: "studio:heartbeat";
  sentAt: number;
}

export type StudioMessage = StudioHandshake | StudioHeartbeat;
