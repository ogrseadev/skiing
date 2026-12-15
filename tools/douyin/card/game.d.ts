export interface Trial { tap(): void; hide(): void; show(): void; dispose(): void }
export function createGame(host: {canvas: unknown; width: number; height: number; dpr: number; hint?: string}): Trial
