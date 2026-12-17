import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Analytics } from '@vercel/analytics/react'
import languages from './utils/languageData.json'
import { loadFonts } from './utils/fonts'
import { buildAtlas } from './utils/textAtlas'
import { buildFlower } from './utils/petalCoordinates'
import Experience from './components/Experience'

export default function App() {
  const [data, setData] = useState(null)
  const [started, setStarted] = useState(false)
  const [playId, setPlayId] = useState(0)
  const [done, setDone] = useState(false)
  const [muted, setMuted] = useState(false)
  const hudRefs = useRef({})
  const audioRef = useRef(null)

  useEffect(() => {
    let active = true
    loadFonts().then((stacks) => {
      if (!active) return
      const atlas = buildAtlas(languages, stacks)
      const isMobile = Math.min(window.innerWidth, window.innerHeight) < 768
      const flower = buildFlower(atlas.entries, { density: isMobile ? 0.55 : 1, isMobile })
      setData({ atlas, flower, isMobile })
    })

    const onKey = (e) => {
      if (e.key === 'r' || e.key === 'R') {
        setDone(false)
        setPlayId((n) => n + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      active = false
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const handleStart = () => {
    setStarted(true)
    if (audioRef.current) {
      audioRef.current.volume = 0.75
      audioRef.current.play().catch(() => {})
    }
  }

  const handleReplay = () => {
    setDone(false)
    setPlayId((n) => n + 1)
  }

  const toggleMute = () => {
    if (!audioRef.current) return
    audioRef.current.muted = !muted
    setMuted(!muted)
  }

  return (
    <>
      <Analytics />
      <audio ref={audioRef} src="/music.mp3" loop preload="auto" />

      <Canvas
        dpr={data?.isMobile ? [1, 1.5] : [1, 2]}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
        camera={{ fov: 38, near: 0.05, far: 250, position: [3, 2, 4] }}
      >
        {data && started && (
          <Experience
            key={playId}
            atlas={data.atlas}
            flower={data.flower}
            playId={playId}
            isMobile={data.isMobile}
            hudRefs={hudRefs}
            onFinish={() => setDone(true)}
          />
        )}
      </Canvas>

      <div className={`intro-screen ${started ? 'hide' : ''}`}>
        <div className="intro-card">
          <span className="intro-sub">ESPECIALLY FOR YOU, SABRINA</span>
          <h1 className="intro-title">See Your Flower</h1>
          <p className="intro-desc">
            Made of words i wish i could say to you in person.
          </p>
          <button
            type="button"
            className="intro-btn"
            disabled={!data}
            onClick={handleStart}
          >
            {data ? 'Mulai' : 'Menyiapkan bunga...'}
          </button>
        </div>
      </div>

      {data && started && (
        <div className="hud">
          <div className="hud-top">
            <div className="hud-stat">
              <span className="hud-label">Kalimat</span>
              <span className="hud-value">
                <span ref={(el) => (hudRefs.current.sentCount = el)}>0</span>
                <span ref={(el) => (hudRefs.current.sentTotal = el)} className="hud-total">
                  {' '}/ {data.flower.count.toLocaleString()}
                </span>
              </span>
            </div>

            <div className="hud-stat">
              <span className="hud-label">Bahasa</span>
              <span className="hud-value">
                <span ref={(el) => (hudRefs.current.langCount = el)}>{data.flower.languages}</span>
                <span ref={(el) => (hudRefs.current.langTotal = el)} className="hud-total">
                  {' '}/ {data.flower.languages}
                </span>
              </span>
            </div>
          </div>

          <div className="hud-bottom-wrap">
            <div ref={(el) => (hudRefs.current.quote = el)} className="hud-quote">
              Would you like to see me again naa?
            </div>

            <div className="hud-bar">
              <div className="hud-stages">
                <span ref={(el) => (hudRefs.current.stBud = el)} className="hud-stage active">• bud</span>
                <span ref={(el) => (hudRefs.current.stStem = el)} className="hud-stage">• stem</span>
                <span ref={(el) => (hudRefs.current.stBloom = el)} className="hud-stage">• bloom</span>
                <span ref={(el) => (hudRefs.current.stQuote = el)} className="hud-stage">• quote</span>
              </div>

              <div className="hud-right">
                {done && (
                  <button type="button" className="hud-replay" onClick={handleReplay}>
                    ↻ Replay
                  </button>
                )}
                <button type="button" className="hud-replay" onClick={toggleMute}>
                  {muted ? '🔇' : '🔊'}
                </button>
                <span ref={(el) => (hudRefs.current.timer = el)}>00:00</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}