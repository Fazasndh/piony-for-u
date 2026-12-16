import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import TypographyFlower from './TypographyFlower'
import ReflectiveFloor from './ReflectiveFloor'
import ParticleSystem from './ParticleSystem'
import CameraController from './CameraController'
import { createGrowthTimeline, DURATION } from '../animations/growthTimeline'
import { STEM } from '../utils/petalCoordinates'

function Lighting() {
  return (
    <>
      <ambientLight intensity={1} color="#ffe6ee" />
      <pointLight position={[3, 8, 5]} intensity={40} distance={30} color="#ffb3c8" />
      <spotLight position={[-6, 10, -4]} angle={0.5} penumbra={1} intensity={60} color="#ffe2b8" />
    </>
  )
}

export default function Experience({ atlas, flower, playId, isMobile, hudRefs, onFinish }) {
  const [free, setFree] = useState(false)
  const tlRef = useRef(null)
  const lastHudTick = useRef(-1)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uGrow: { value: 0 },
      uAssemble: { value: 0 },
      uBudScale: { value: 0.16 },
      uBloom: { value: 0 },
      uLeaf: { value: 0 },
      uLeafOpen: { value: 0 },
      uSway: { value: 0 },
      uDust: { value: 0 },
      uB0: { value: STEM.P0 },
      uB1: { value: STEM.P1 },
      uB2: { value: STEM.P2 },
      uB3: { value: STEM.P3 },
      uHeadBase: { value: flower.headBase },
    }),
    [flower]
  )

  const cam = useMemo(() => ({}), [])

  useLayoutEffect(() => {
    setFree(false)
    const tl = createGrowthTimeline(uniforms, cam, {
      onComplete: () => {
        setFree(true)
        onFinish?.()
      },
    })
    tlRef.current = tl

    const q = new URLSearchParams(window.location.search)
    const seek = Number(q.get('seek'))
    if (seek && playId === 0) {
      tl.seek(seek)
      if (q.has('pause')) tl.pause()
    }
    return () => tl.kill()
  }, [uniforms, cam, playId])

  useFrame((_, dt) => {
    uniforms.uTime.value += Math.min(dt, 0.05)

    // Sync HUD text directly via DOM refs (zero React re-renders during animation)
    const t = tlRef.current ? tlRef.current.time() : DURATION
    const now = performance.now()
    if (now - lastHudTick.current < 65 && t < DURATION) return
    lastHudTick.current = now

    const h = hudRefs?.current
    if (!h) return

    const progress = Math.min(1, Math.pow(t / 13.5, 0.62))
    const shown = Math.round(flower.count * progress)
    if (h.sentCount) h.sentCount.textContent = shown.toLocaleString()
    if (h.sentTotal) h.sentTotal.style.display = shown >= flower.count ? 'none' : 'inline'
    if (h.langTotal) h.langTotal.style.display = shown >= flower.count ? 'none' : 'inline'

    if (h.timer) {
      const sec = Math.min(DURATION, Math.floor(t))
      h.timer.textContent = `00:${String(sec).padStart(2, '0')}`
    }

    if (h.stBud) h.stBud.classList.toggle('active', t >= 0)
    if (h.stStem) h.stStem.classList.toggle('active', t >= 4.5)
    if (h.stBloom) h.stBloom.classList.toggle('active', t >= 10)
    if (h.stQuote) h.stQuote.classList.toggle('active', t >= 25.5)
    if (h.quote) h.quote.classList.toggle('visible', t >= 25.5)
  })

  return (
    <>
      <color attach="background" args={['#070306']} />
      <fogExp2 attach="fog" args={['#070306', 0.03]} />
      <Lighting />

      <TypographyFlower atlas={atlas} flower={flower} uniforms={uniforms} />
      <ParticleSystem uniforms={uniforms} count={isMobile ? 320 : 700} />
      <ReflectiveFloor isMobile={isMobile} />
      <CameraController cam={cam} uniforms={uniforms} free={free} />

      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.86} luminanceSmoothing={0.2} intensity={0.35} radius={0.6} />
        <Vignette eskil={false} offset={0.3} darkness={0.6} />
      </EffectComposer>
    </>
  )
}
