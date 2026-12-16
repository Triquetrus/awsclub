import {
  type KeyboardEvent as ReactKeyboardEvent,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  DEMO_CHAPTERS,
  DEMO_DURATION_SEC,
  getChapterIndexForTime,
} from '../lib/posterQr';
import { useRevealOnScroll } from '../lib/useRevealOnScroll';
import { StaticQrStory } from './StaticQrStory';

const LazyQrWalkthroughScene = lazy(() => import('./QrWalkthroughScene'));

function probeWebglSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function DemoSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { ref: revealRef, revealClass } = useRevealOnScroll<HTMLDivElement>();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [shouldLoad3d, setShouldLoad3d] = useState(false);
  const [is3dReady, setIs3dReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [seekVersion, setSeekVersion] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Pause fallback SVG animation when section scrolls off-screen
  const [isSectionVisible, setIsSectionVisible] = useState(true);
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsSectionVisible(entry ? entry.isIntersecting : true);
      },
      { threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Fallback animation loop for the lightweight SVG scene when WebGL is unavailable (and motion allowed)
  useEffect(() => {
    if (!webglUnavailable || prefersReducedMotion || !isPlaying || !isSectionVisible) return;

    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      if (document.hidden) {
        last = now;
        rafId = requestAnimationFrame(step);
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= DEMO_DURATION_SEC) {
          setIsPlaying(false);
          return DEMO_DURATION_SEC;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [webglUnavailable, prefersReducedMotion, isPlaying, isSectionVisible]);

  // Activate 3D engine only on explicit user interaction (Play, Replay, Seek, Chapter)
  const activateSceneEngine = useCallback(() => {
    if (shouldLoad3d || webglUnavailable || prefersReducedMotion) return;
    if (!probeWebglSupport()) {
      setWebglUnavailable(true);
      return;
    }
    setShouldLoad3d(true);
  }, [shouldLoad3d, webglUnavailable, prefersReducedMotion]);

  const activeChapterIndex = getChapterIndexForTime(currentTime);
  const activeChapter = DEMO_CHAPTERS[activeChapterIndex];

  const handlePlay = useCallback(() => {
    activateSceneEngine();
    if (currentTime >= DEMO_DURATION_SEC - 0.1) {
      setCurrentTime(0);
      setSeekVersion((v) => v + 1);
    }
    setIsPlaying(true);
  }, [activateSceneEngine, currentTime]);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      handlePause();
    } else {
      handlePlay();
    }
  }, [isPlaying, handlePause, handlePlay]);

  const handleReplay = useCallback(() => {
    activateSceneEngine();
    setCurrentTime(0);
    setSeekVersion((v) => v + 1);
    setIsPlaying(true);
  }, [activateSceneEngine]);

  const handleSeek = useCallback(
    (nextTime: number) => {
      const clamped = Math.max(0, Math.min(DEMO_DURATION_SEC, nextTime));
      activateSceneEngine();
      setIsPlaying(false);
      setCurrentTime(clamped);
      setSeekVersion((v) => v + 1);
    },
    [activateSceneEngine],
  );

  const handleSelectChapter = useCallback(
    (chapterIndex: number) => {
      const target = DEMO_CHAPTERS[chapterIndex];
      if (!target) return;
      handleSeek(target.jumpTime);
    },
    [handleSeek],
  );

  const handleFirstFrameReady = useCallback(() => {
    setIs3dReady(true);
  }, []);

  const handleWebglUnavailable = useCallback(() => {
    setWebglUnavailable(true);
    setIs3dReady(false);
  }, []);

  const handlePlayerKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      const isInteractiveButton = tag === 'BUTTON' || tag === 'A';

      if (e.key === 'k' || e.key === 'K') {
        if (!isInput) {
          e.preventDefault();
          handleTogglePlay();
        }
        return;
      }

      if (e.key === ' ' && !isInput && !isInteractiveButton) {
        e.preventDefault();
        handleTogglePlay();
        return;
      }

      if (isInput) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const step = e.shiftKey ? 0.25 : 1.0;
        handleSeek(currentTime - step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const step = e.shiftKey ? 0.25 : 1.0;
        handleSeek(currentTime + step);
      } else if (e.key === 'Home') {
        e.preventDefault();
        handleSeek(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        handleSeek(DEMO_DURATION_SEC);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReplay();
      } else if (e.key === '1') {
        e.preventDefault();
        handleSelectChapter(0);
      } else if (e.key === '2') {
        e.preventDefault();
        handleSelectChapter(1);
      } else if (e.key === '3') {
        e.preventDefault();
        handleSelectChapter(2);
      }
    },
    [currentTime, handleReplay, handleSeek, handleSelectChapter, handleTogglePlay],
  );

  const showOpeningStillOverlay = !webglUnavailable && (!shouldLoad3d || !is3dReady);

  return (
    <section
      id="demo"
      ref={sectionRef}
      className="scroll-mt-20 w-full section-glass-backdrop py-12 sm:py-16 border-b border-slate-200/90"
    >
      <div ref={revealRef} className={`mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 ${revealClass}`}>
        <div className="max-w-2xl mb-6 sm:mb-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
            <p
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              CLOUD CONCEPT DEMO
            </p>
            <span aria-hidden="true" className="text-slate-400 text-xs">
              ·
            </span>
            <span
              className="text-xs font-medium text-slate-500"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Illustration
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#161D26] mb-2">
            From QR code to web page
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            This demo follows the request from the moment you open the poster’s QR link to the moment this site appears on your phone.
          </p>
        </div>

        {prefersReducedMotion ? (
          <div>
            <p
              className="text-xs text-slate-600 mb-4"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Reduced motion enabled — showing three selected stills.
            </p>
            <StaticQrStory
              mode="reduced-motion"
              currentTime={currentTime}
            />
          </div>
        ) : (
          <div
            role="region"
            aria-label="From QR code to web page interactive demo"
            onKeyDown={handlePlayerKeyDown}
            className="surface-card-light overflow-hidden"
          >
            {/* Steady matte navy stage (#161D26), portrait-proportioned on mobile for tight unclipped framing */}
            <div
              tabIndex={0}
              aria-label="Interactive walkthrough stage. Press Space or K to play or pause, Left or Right arrow to seek, 1 to 3 for chapters, and R to replay."
              className="w-full h-[430px] sm:h-[440px] md:h-[480px] lg:h-[520px] bg-[#161D26] relative overflow-hidden"
            >
              {webglUnavailable ? (
                <StaticQrStory
                  mode="animated"
                  currentTime={currentTime}
                />
              ) : (
                <>
                  {shouldLoad3d ? (
                    <Suspense fallback={null}>
                      <LazyQrWalkthroughScene
                        currentTime={currentTime}
                        isPlaying={isPlaying}
                        seekVersion={seekVersion}
                        onTimeChange={setCurrentTime}
                        onPlaybackComplete={handlePause}
                        onWebglUnavailable={handleWebglUnavailable}
                        onFirstFrameReady={handleFirstFrameReady}
                      />
                    </Suspense>
                  ) : null}

                  {/* Keep optimized SVG still visible until Three.js renders its first frame */}
                  {showOpeningStillOverlay ? (
                    <div className="absolute inset-0 z-10 bg-[#161D26]">
                      <StaticQrStory mode="opening-still" currentTime={0} />
                    </div>
                  ) : null}
                </>
              )}
            </div>

            {/* Captions, playback controls, seek slider & chapters strictly outside the canvas */}
            <div className="border-t border-slate-200/80 bg-white/75 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div
                    className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 mb-1"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    <span className="font-semibold text-[#161D26] whitespace-nowrap">
                      {activeChapter.label} ({activeChapter.timeRange})
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-slate-500 tabular-nums whitespace-nowrap">
                      {currentTime.toFixed(1)}s / {DEMO_DURATION_SEC.toFixed(0)}s
                    </span>
                  </div>
                  <p
                    className="text-base sm:text-lg font-bold text-[#161D26]"
                    aria-live="polite"
                  >
                    {activeChapter.caption}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isPlaying ? (
                    <button
                      type="button"
                      onClick={handlePlay}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#FF9900] hover:bg-[#E68A00] text-[#161D26] text-sm font-bold whitespace-nowrap btn-interactive"
                    >
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>Play demo</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePause}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#161D26] hover:bg-[#222D3A] text-white text-sm font-semibold whitespace-nowrap btn-interactive"
                    >
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>Pause</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleReplay}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[#161D26] text-sm font-semibold whitespace-nowrap btn-interactive"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Replay</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-slate-100">
                <div className="flex-1 flex items-center gap-3 min-w-0">
                  <label htmlFor="walkthrough-seek" className="sr-only">
                    Seek demo timeline
                  </label>
                  <input
                    id="walkthrough-seek"
                    type="range"
                    min={0}
                    max={DEMO_DURATION_SEC}
                    step={0.05}
                    value={currentTime}
                    aria-valuetext={`${activeChapter.label}: ${activeChapter.caption}`}
                    onChange={(e) => handleSeek(parseFloat(e.target.value))}
                    className="w-full h-2 accent-[#FF9900] bg-slate-200 rounded-md cursor-pointer"
                  />
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5 shrink-0"
                  role="group"
                  aria-label="Demo chapters"
                >
                  {DEMO_CHAPTERS.map((chapter) => {
                    const active = activeChapterIndex === chapter.index;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        onClick={() => handleSelectChapter(chapter.index)}
                        aria-pressed={active}
                        className={`min-h-[40px] px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold border whitespace-nowrap btn-interactive ${
                          active
                            ? 'bg-[#161D26] text-white border-[#161D26]'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {chapter.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="surface-callout mt-4 px-4 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="w-1.5 h-5 rounded-full bg-[#FF9900] shrink-0"
          />
          <p className="text-sm sm:text-[15px] font-medium text-[#161D26] leading-snug">
            Explore cloud concepts like this through hands-on projects and workshops at AWS Student Builder Group at RIT.
          </p>
        </div>
      </div>
    </section>
  );
}
