export interface TouchPoint {id: number; x: number; y: number}
interface Clip {
  src: string; loop: boolean; playbackRate: number; autoplay: boolean
  volume: number; obeyMuteSwitch: boolean
  readonly paused: boolean; readonly currentTime: number
  onPlay(callback: () => void): void; onCanplay(callback: () => void): void
  play(): void | Promise<void>; pause(): void; stop(): void; destroy(): void
  onError(callback: (error: unknown) => void): void
}
export interface Game {
  touch(kind: 'down'|'move'|'up'|'cancel', points: TouchPoint[]): void
  resize(width: number, height: number, bottom: number): void
  hide(): void
  show(): void
  dispose(): void
}
export function createGame(host: {
  THREE: unknown; renderer: unknown; canvas: unknown; hud: unknown
  width: number; height: number; bottom: number; dpr: number
  panorama?: string; localImage?(url: string): Promise<string>
  createSurface(): unknown; read(): unknown; save(data: unknown): void
  clips?: Record<string,string>; createClip?(name: string): Clip; localAudio?(url: string): Promise<string>
  failed(error: unknown): void; alive(): boolean
}): Promise<Game>
