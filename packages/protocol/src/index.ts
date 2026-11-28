export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting";

export type StudioPath = string[];

export interface StudioHandshake {
  type: "studio:handshake";
  protocolVersion: 1;
  sessionId: string;
}

export interface StudioHeartbeat {
  type: "studio:heartbeat";
  sentAt: number;
}

export interface TreeGetCommand {
  type: "tree:get";
  requestId: string;
  cursor?: string;
  maxNodes?: number;
}

export interface ScriptReadCommand {
  type: "script:read";
  requestId: string;
  path: StudioPath;
}

export interface ScriptWriteCommand {
  type: "script:write";
  requestId: string;
  path: StudioPath;
  source: string;
  baseHash: string;
}

export interface StudioCommandResult<T = unknown> {
  type: "command:result";
  requestId: string;
  ok: boolean;
  result?: T;
  error?: string;
}

export interface TreeChunk {
  type: "tree:chunk";
  requestId: string;
  nodes: Array<{
    name: string;
    className: string;
    path: StudioPath;
    hasChildren: boolean;
  }>;
  nextCursor?: string;
  done: boolean;
}

export interface ScriptReadResult {
  type: "script:read:result";
  requestId: string;
  path: StudioPath;
  source: string;
  hash: string;
}

export interface ScriptWriteResult {
  type: "script:write:result";
  requestId: string;
  path: StudioPath;
  hash: string;
}

export type WebCommand = TreeGetCommand | ScriptReadCommand | ScriptWriteCommand;
export type StudioResult = StudioCommandResult | TreeChunk | ScriptReadResult | ScriptWriteResult;
export type StudioMessage = StudioHandshake | StudioHeartbeat | WebCommand | StudioResult;

export const MAX_PROTOCOL_MESSAGE_BYTES = 64 * 1024;
export const MAX_TREE_CHUNK_NODES = 100;


export interface StudioTreeNode {
  id: string;
  parentId: string | null;
  name: string;
  className: string;
  hasChildren: boolean;
  properties: Record<string, unknown>;
}

export interface StudioTreeChunk {
  type: "tree:chunk";
  requestId: string;
  chunkIndex: number;
  nodes: StudioTreeNode[];
  done: boolean;
}

export interface StudioInstanceAdded {
  type: "instance:added";
  node: StudioTreeNode;
}

export interface StudioInstanceRemoved {
  type: "instance:removed";
  objectId: string;
}

export interface StudioPropertyChanged {
  type: "property:changed";
  objectId: string;
  property: string;
  value: unknown;
}

export interface StudioPropertySet {
  type: "property:set";
  requestId: string;
  objectId: string;
  property: string;
  value: unknown;
}

export interface StudioInstanceCreate {
  type: "instance:create";
  requestId: string;
  parentId: string;
  className: "Part" | "Folder" | "Model" | "SpawnLocation";
  name?: string;
}

export interface StudioInstanceDelete {
  type: "instance:delete";
  requestId: string;
  objectId: string;
}
