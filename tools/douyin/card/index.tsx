import { useCallback, useRef, useState } from 'react'
import { Canvas, View, Text } from '@tarojs/components'
import { useLoad, useCardTaro, useReady, useDidHide, useDidShow, useUnload } from '@tarojs/taro'
import { extractOpenCardLoadData, resolveCardDataFromLoadData, type OpenCardLoadData } from '@/services/card-data'
import { createGame, type Trial } from '@/game'
import { localCardData } from '../../../card-data/local-data'
import './index.css'

export default function IndexPage() {
  const api = useRef<openCardTaro>()
  const game = useRef<Trial>()
  const ready = useRef(false)
  const visible = useRef(true)
  const querying = useRef(false)
  const revision = useRef(0)
  const hint = useRef(localCardData.views.initial.highlight)
  const [failed, setFailed] = useState(false)
  const start = useCallback(() => {
    const taro = api.current
    if (!taro || !visible.current || !ready.current || querying.current || game.current) return
    const id = ++revision.current
    querying.current = true
    setFailed(false)
    const fail = (error: unknown) => {
      if (revision.current !== id) return
      querying.current = false
      console.warn('起跳挑战初始化失败', error)
      setFailed(true)
    }
    try {
      const query = taro.createSelectorQuery()
      query.select('#jump').fields({ node: true, size: true })
      query.exec(rows => {
        if (revision.current !== id) return
        querying.current = false
        const box = rows?.[0]
        if (!box?.node || !box.width || !box.height) { fail('未取得画布尺寸'); return }
        try {
          game.current = createGame({
            canvas: box.node, width: box.width, height: box.height, hint: hint.current,
            dpr: Number(taro.getSystemInfoSync().pixelRatio) || 2,
          })
        } catch (error) { fail(error) }
      })
    } catch (error) { fail(error) }
  }, [])
  useLoad((...args: unknown[]) => {
    const data = extractOpenCardLoadData(args[0] as Record<string, unknown>, args[1] as OpenCardLoadData)
    const initial = resolveCardDataFromLoadData(data)?.views?.initial
    if (initial?.title === '能跟二哈同步起跳吗？' && initial.highlight) hint.current = initial.highlight
  })
  useCardTaro(instance => { api.current = instance; start() })
  useReady(() => { ready.current = true; start() })
  useDidHide(() => {
    visible.current = false
    revision.current++
    querying.current = false
    game.current?.hide()
  })
  useDidShow(() => {
    visible.current = true
    if (game.current) game.current.show()
    else start()
  })
  useUnload(() => {
    ready.current = false
    revision.current++
    game.current?.dispose()
    game.current = undefined
  })
  return (
    <View className="widget-root ski-card">
      <View className="widget-body ski-body" __lynx_timing_flag="__lynx_timing_actual_fmp"
        onClick={() => { if (failed) start(); else game.current?.tap() }}>
        <Canvas className="ski-canvas" id="jump" type="2d" />
        {failed && <Text className="ski-retry">雪道加载失败，点击重试</Text>}
      </View>
    </View>
  )
}
