import { useCallback, useRef, useState } from 'react'
import { Canvas, View, Text } from '@tarojs/components'
import Taro, { useReady, useDidShow, useDidHide, useResize, useUnload } from '@tarojs/taro'
import { createScopedThreejs, type MiniappCanvas, type MiniappRuntimeApi } from '@open-dy/threejs'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { Network } from '@/network'
import { createGame, type Game } from '@/game'
import assets from '@/game/assets.json'

type Rect = {node: MiniappCanvas; width: number; height: number; left: number; top: number}
type Finger = {identifier: number; clientX?: number; clientY?: number; x?: number; y?: number}
const recordKey = 'peaks-festival-v1'

async function localMedia(url: string) {
  const file = await Network.downloadFile({ url, timeout: 6500 })
  if (Number(file.statusCode) !== 200 || !file.tempFilePath) throw new Error('素材下载失败 ' + file.statusCode)
  return file.tempFilePath
}

export default function Index() {
  const [status, setStatus] = useState<'loading'|'error'|'ready'>('loading')
  const visible = useRef(true)
  const ready = useRef(false)
  const busy = useRef(false)
  const revision = useRef(0)
  const rect = useRef<Rect>()
  const race = useRef<Game>()
  const release = useRef<() => void>()
  const start = useCallback(() => {
    if (!visible.current || !ready.current || busy.current) return
    busy.current = true
    const id = race.current ? revision.current : ++revision.current
    const alive = () => id === revision.current && visible.current && ready.current
    const failed = (error: unknown) => {
      if (!alive()) return
      console.warn('雪场绘制失败', error)
      busy.current = false
      revision.current++
      release.current?.()
      setStatus('error')
    }
    const init = async (box: Rect, hud: Rect) => {
      if (!alive()) return
      if (!box?.node || !box.width || !box.height || !hud?.node) throw new Error('未取得雪场画布')
      rect.current = hud
      const { width, height, left, top } = box
      const info = Taro.getSystemInfoSync()
      const bottom = info.safeArea ? Math.max(0, info.screenHeight - info.safeArea.bottom) : 16
      if (race.current) {
        race.current.resize(width, height, bottom)
        busy.current = false
        return
      }
      const THREE = createScopedThreejs(box.node, {
        api: Taro as unknown as MiniappRuntimeApi,
        displaySize: { width, height, left, top },
      })
      let renderer: InstanceType<typeof THREE.WebGLRenderer> | undefined
      let game: Game | undefined
      let disposed = false
      const cleanup = () => {
        if (disposed) return
        disposed = true
        game?.dispose()
        renderer?.dispose()
        THREE.dispose()
        if (release.current === cleanup) {
          release.current = undefined
          race.current = undefined
        }
      }
      release.current = cleanup
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
        game = await createGame({
          THREE, renderer, canvas: box.node, hud: hud.node,
          width, height, bottom, dpr: info.pixelRatio || 2,
          panorama: (assets as { panorama?: string }).panorama,
          localImage: localMedia,
          createSurface: () => Taro.createOffscreenCanvas({ type: '2d', width: 1, height: 1 }),
          read: () => Taro.getStorageSync(recordKey),
          save: data => Taro.setStorageSync(recordKey, data),
          clips: assets, localAudio: localMedia,
          createClip: () => Taro.createInnerAudioContext(),
          alive, failed,
        })
        if (!alive()) { game.dispose(); cleanup(); return }
        race.current = game
        busy.current = false
        setStatus('ready')
      } catch (error) { cleanup(); throw error }
    }
    try {
      const query = Taro.createSelectorQuery()
      query.select('#slope').fields({ node: true, size: true, rect: true })
      query.select('#instruments').fields({ node: true, size: true, rect: true })
      query.exec(rows => { void init(rows[0], rows[1]).catch(failed) })
    } catch (error) { failed(error) }
  }, [])
  useReady(() => { ready.current = true; start() })
  useDidShow(() => {
    visible.current = true
    if (race.current) race.current.show()
    else start()
  })
  useDidHide(() => {
    visible.current = false
    if (race.current) race.current.hide()
    else { revision.current++; release.current?.() }
    busy.current = false
  })
  useResize(() => { if (race.current) start() })
  useUnload(() => {
    ready.current = false
    revision.current++
    release.current?.()
  })
  const send = (kind: Parameters<Game['touch']>[0], fingers: ArrayLike<Finger>) => {
    const box = rect.current
    if (!box) return
    race.current?.touch(kind, Array.from(fingers || [], t => ({
      id: t.identifier,
      x: t.clientX == null ? t.x || 0 : t.clientX - box.left,
      y: t.clientY == null ? t.y || 0 : t.clientY - box.top,
    })))
  }
  return (
    <View className="flex h-screen flex-col overflow-hidden bg-[#0a335b]">
      <CustomNavSpace />
      <View className="relative min-h-0 flex-1">
        <Canvas type="webgl" id="slope" className="absolute inset-0 h-full w-full" />
        <Canvas type="2d" id="instruments" className="absolute inset-0 h-full w-full"
          onTouchStart={event => send('down', event.changedTouches)}
          onTouchMove={event => send('move', event.changedTouches)}
          onTouchEnd={event => send('up', event.changedTouches)}
          onTouchCancel={event => send('cancel', event.changedTouches)} />
        {status !== 'ready' && (
          <View className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a335b] text-white"
            onClick={() => { if (status === 'error') { setStatus('loading'); start() } }}>
            <Text className="text-3xl font-bold">三峰滑雪</Text>
            <Text className="mt-4 text-base">{status === 'error' ? '雪场加载失败，点击重试' : '雪场准备中，请将手机顶部转向左侧'}</Text>
          </View>
        )}
      </View>
    </View>
  )
}
