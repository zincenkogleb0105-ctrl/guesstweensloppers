import { useCallback, useEffect, useRef, useState } from 'react';
import { CHARACTERS, type TweenslopCharacter } from './data/characters';
import { PLAYLIST } from './data/tracks';
import {
  isSynthPlaying,
  playBassBoost,
  playJingleBells,
  playSfx,
  playTrackSynth,
  stopSynth,
  unlockAudio,
} from './audio/soundEngine';
import { FxCanvas, type FxCanvasHandle } from './components/FxCanvas';
import { OverdriveGame } from './components/OverdriveGame';
import { GillaGame } from './components/GillaGame';
import { AdminModal } from './components/AdminModal';

type TabId = 'home' | 'games' | 'quiz' | 'fac' | 'od' | 'gilla' | 'admin';

const CURVES = [
  { label: 'Smooth x1', mult: 1, heat: 4 },
  { label: 'Bounce x3', mult: 3, heat: 8 },
  { label: 'Overshoot x7', mult: 7, heat: 14 },
  { label: 'TwinSlop X x15', mult: 15, heat: 22 },
];

const shuffle = <T,>(arr: T[]): T[] => arr.slice().sort(() => Math.random() - 0.5);

export function App() {
  const fxRef = useRef<FxCanvasHandle | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const logoClicksRef = useRef(0);

  const [tab, setTab] = useState<TabId>('home');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [gillaUnlocked, setGillaUnlocked] = useState(false);
  const [adminLog, setAdminLog] = useState('Доступ по коду 4710 открыт!');
  const [galleryOpen, setGalleryOpen] = useState(false);

  // FX state
  const [snowCount, setSnowCount] = useState(75);
  const [snowSpeed, setSnowSpeed] = useState(1.2);

  // Audio player state
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerStatus, setPlayerStatus] = useState('Готово: 4 оригинальных трека MP3 или 8-бит синт');
  const [trackTime, setTrackTime] = useState(0);
  const [trackDuration, setTrackDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);

  // Quiz state
  const [quizList, setQuizList] = useState<TweenslopCharacter[]>(() => shuffle(CHARACTERS));
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizOptions, setQuizOptions] = useState<string[]>(() =>
    shuffle(quizList[0]?.o ?? [])
  );
  const [quizScore, setQuizScore] = useState(0);
  const [quizFirstTry, setQuizFirstTry] = useState(true);
  const [quizPhase, setQuizPhase] = useState<'question' | 'reveal' | 'final' | 'admin-win'>(
    'question'
  );
  const [quizShake, setQuizShake] = useState(false);

  // Factory state
  const [facViews, setFacViews] = useState(0);
  const [facEdits, setFacEdits] = useState(0);
  const [facTemp, setFacTemp] = useState(25);
  const [facCurveIdx, setFacCurveIdx] = useState(0);
  const [facOverheat, setFacOverheat] = useState(false);
  const [facLog, setFacLog] = useState('Жми Рендер ключа!');

  // Overdrive state
  const [odAutoBot, setOdAutoBot] = useState(false);
  const [odBonusTrigger, setOdBonusTrigger] = useState(0);

  // Gilla state
  const [gillaGod, setGillaGod] = useState(false);
  const [gillaJump, setGillaJump] = useState(-12.5);
  const [gillaListenerSpeed, setGillaListenerSpeed] = useState(1.3);
  const [gillaExplodeTrigger, setGillaExplodeTrigger] = useState(0);

  const boom = useCallback((x: number, y: number, big = false) => {
    fxRef.current?.boom(x, y, big);
  }, []);

  const boomCenter = useCallback(() => {
    fxRef.current?.boom(window.innerWidth / 2, window.innerHeight / 2, false);
  }, []);

  const switchTab = useCallback((next: TabId) => {
    playSfx('c');
    setTab(next);
  }, []);

  // Audio controls
  const stopAllAudio = useCallback(() => {
    audioRef.current?.pause();
    stopSynth();
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const startSynth = useCallback((idx: number, statusText = 'Играет встроенный 8-бит синт') => {
    unlockAudio();
    stopSynth();
    audioRef.current?.pause();
    playTrackSynth(PLAYLIST[idx]);
    setPlayerStatus(statusText);
    setIsPlaying(true);
  }, []);

  const loadAndPlayTrack = useCallback(
    (idx: number) => {
      unlockAudio();
      stopSynth();
      const aud = audioRef.current;
      const track = PLAYLIST[idx];
      if (!aud) {
        startSynth(idx);
        return;
      }
      aud.pause();
      aud.src = track.f;
      aud.volume = volume;
      aud.currentTime = 0;
      setTrackTime(0);
      setPlayerStatus('Загрузка трека...');
      aud
        .play()
        .then(() => {
          setPlayerStatus('Играет оригинал (MP3)');
          setIsPlaying(true);
        })
        .catch(() => {
          startSynth(idx, 'Ошибка аудио — включён встроенный синт');
        });
    },
    [startSynth, volume]
  );

  const selectTrack = (idx: number) => {
    setTrackIndex(idx);
    loadAndPlayTrack(idx);
  };

  const togglePlay = () => {
    const aud = audioRef.current;
    if (isSynthPlaying() || (aud && !aud.paused)) {
      stopAllAudio();
    } else {
      loadAndPlayTrack(trackIndex);
    }
  };

  const nextTrack = () => {
    const next = (trackIndex + 1) % PLAYLIST.length;
    setTrackIndex(next);
    loadAndPlayTrack(next);
  };

  const prevTrack = () => {
    const prev = (trackIndex - 1 + PLAYLIST.length) % PLAYLIST.length;
    setTrackIndex(prev);
    loadAndPlayTrack(prev);
  };

  // Quiz controls
  const initQuiz = useCallback(() => {
    const list = shuffle(CHARACTERS);
    setQuizList(list);
    setQuizIndex(0);
    setQuizOptions(shuffle(list[0].o));
    setQuizScore(0);
    setQuizFirstTry(true);
    setQuizPhase('question');
  }, []);

  const checkQuizAnswer = (value: string) => {
    const current = quizList[quizIndex];
    if (!current) return;
    if (value === current.n) {
      playSfx('w');
      boomCenter();
      if (quizFirstTry) setQuizScore((s) => s + 1);
      setQuizPhase('reveal');
    } else {
      playSfx('e');
      setQuizFirstTry(false);
      setQuizShake(false);
      window.requestAnimationFrame(() => setQuizShake(true));
    }
  };

  const nextQuiz = () => {
    playSfx('c');
    const nextIdx = quizIndex + 1;
    if (nextIdx < quizList.length) {
      setQuizIndex(nextIdx);
      setQuizOptions(shuffle(quizList[nextIdx].o));
      setQuizFirstTry(true);
      setQuizPhase('question');
    } else {
      setQuizPhase('final');
    }
  };

  // Factory controls
  const renderKey = useCallback(() => {
    if (facOverheat) {
      playSfx('e');
      setFacLog('🔥 ПЕРЕГРЕВ! Жми Кулер!');
      return;
    }
    const curve = CURVES[facCurveIdx];
    playSfx('c');
    setFacViews((prevViews) => {
      const nextViews = prevViews + 250 * curve.mult;
      setFacEdits((prevEdits) => {
        if (nextViews >= (prevEdits + 1) * 5000) {
          playSfx('w');
          boomCenter();
          return prevEdits + 1;
        }
        return prevEdits;
      });
      return nextViews;
    });
    setFacTemp((prevTemp) => {
      const nextTemp = Math.min(100, prevTemp + curve.heat);
      if (nextTemp >= 100) {
        setFacOverheat(true);
        playSfx('e');
        setFacLog('💥 ВИДЮХА СГОРЕЛА (100°C)!');
      } else {
        setFacLog(`⚡ +${250 * curve.mult} просмотров!`);
      }
      return nextTemp;
    });
  }, [boomCenter, facCurveIdx, facOverheat]);

  const coolGpu = () => {
    playSfx('w');
    setFacTemp((t) => Math.max(25, t - 30));
    setFacOverheat(false);
    setFacLog('❄️ Охлаждено!');
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFacTemp((t) => {
        if (!facOverheat && t > 25) return Math.max(25, t - 2);
        return t;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [facOverheat]);

  useEffect(() => {
    if (tab !== 'fac') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        renderKey();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, renderKey]);

  // Logo & Admin
  const handleLogoClick = () => {
    logoClicksRef.current += 1;
    boom(120, 40);
    if (logoClicksRef.current >= 5) {
      setAdminUnlocked(true);
      playSfx('w');
      setTab('admin');
      logoClicksRef.current = 0;
    } else {
      switchTab('home');
    }
  };

  const handleAdminButton = () => {
    if (adminUnlocked) {
      switchTab('admin');
    } else {
      setAdminModalOpen(true);
    }
  };

  const logAdmin = (msg: string) => {
    playSfx('w');
    setAdminLog('✅ ' + msg);
  };

  const adminCommands = [
    {
      label: '1. 👁️ Найти всех 18 персов',
      run: () => {
        setGalleryOpen(true);
        logAdmin('Открыты все 18 твинслоперов!');
      },
    },
    {
      label: '2. 🦍 Вернуть GILLA',
      run: () => {
        setGillaUnlocked(true);
        logAdmin('GILLA возвращена в меню!');
      },
    },
    {
      label: '3. ⚡ Авто-победа (18/18)',
      run: () => {
        setQuizScore(CHARACTERS.length);
        setQuizPhase('admin-win');
        setTab('quiz');
        logAdmin('Авто-победа!');
      },
    },
    {
      label: '4. 📈 +1 000 000 просмотров',
      run: () => {
        setFacViews((v) => v + 1000000);
        logAdmin('+1 000 000 просмотров!');
      },
    },
    {
      label: '5. ❄️ GPU 0°C',
      run: () => {
        setFacTemp(0);
        setFacOverheat(false);
        logAdmin('GPU заморожена до 0°C!');
      },
    },
    {
      label: '6. 🛡️ Бессмертие в GILLA',
      run: () => {
        setGillaGod((prev) => {
          const next = !prev;
          logAdmin(next ? 'Бессмертие ВКЛ!' : 'Бессмертие ВЫКЛ!');
          return next;
        });
      },
    },
    {
      label: '7. 🚀 Супер-прыжок GILLA',
      run: () => {
        setGillaJump(-18);
        logAdmin('Супер-прыжок активирован!');
      },
    },
    {
      label: '8. 🔔 Взорвать 3 колокола',
      run: () => {
        setGillaExplodeTrigger((n) => n + 1);
        logAdmin('Все 3 колокола нажаты!');
      },
    },
    {
      label: '9. 🎛️ Авто-Бот в Overdrive',
      run: () => {
        setOdAutoBot((prev) => {
          const next = !prev;
          logAdmin(next ? 'Бот-диджей ВКЛЮЧЁН!' : 'Бот ВЫКЛ.');
          return next;
        });
      },
    },
    {
      label: '10. 🔥 +202 700 очков Overdrive',
      run: () => {
        setOdBonusTrigger((n) => n + 1);
        logAdmin('+202 700 очков и 100% Overdrive!');
      },
    },
    {
      label: '11. 🌨️ Буран 300%',
      run: () => {
        setSnowCount(260);
        setSnowSpeed(3.8);
        logAdmin('Мега-буран включён!');
      },
    },
    {
      label: '12. 🌈 Радужный неон',
      run: () => {
        document.body.classList.toggle('rainbow');
        logAdmin('Радуга переключена!');
      },
    },
    {
      label: '13. 🙃 Переворот экрана',
      run: () => {
        document.body.classList.toggle('flipped');
        logAdmin('Экран перевёрнут!');
      },
    },
    {
      label: '14. 📟 Режим Матрицы',
      run: () => {
        document.body.classList.toggle('matrix');
        logAdmin('Матрица переключена!');
      },
    },
    {
      label: '15. 💎 Взлом счёта 2027',
      run: () => {
        setQuizScore(2027);
        logAdmin('Счёт 2027!');
      },
    },
    {
      label: '16. 🎄 Jingle Bells Синт',
      run: () => {
        audioRef.current?.pause();
        playJingleBells();
        setPlayerStatus('Играет Jingle Bells');
        setIsPlaying(true);
        logAdmin('Jingle Bells играет!');
      },
    },
    {
      label: '17. 🔊 808 BassBoost',
      run: () => {
        playBassBoost();
        logAdmin('808 Бас!');
      },
    },
    {
      label: '18. 🎆 Мега-Салют 2027',
      run: () => {
        for (let i = 0; i < 6; i++) {
          window.setTimeout(() => {
            boom(
              window.innerWidth * (0.12 + Math.random() * 0.76),
              window.innerHeight * (0.16 + Math.random() * 0.44),
              true
            );
          }, i * 320);
        }
        logAdmin('Запущен залп из 6 салютов!');
      },
    },
    {
      label: '19. 🐌 Замедлить Слушателя',
      run: () => {
        setGillaListenerSpeed(0.4);
        logAdmin('Слушатель замедлен!');
      },
    },
    {
      label: '20. 📐 Сетка разработчика',
      run: () => {
        document.body.classList.toggle('devgrid');
        logAdmin('Сетка переключена!');
      },
    },
    {
      label: '21. 🧹 Очистить галерею',
      run: () => {
        setGalleryOpen(false);
        logAdmin('Галерея очищена!');
      },
    },
    {
      label: '22. 🔄 Полный сброс 2027',
      run: () => {
        window.location.reload();
      },
    },
  ];

  const currentChar = quizList[quizIndex];
  const currentTrack = PLAYLIST[trackIndex];

  return (
    <>
      <FxCanvas ref={fxRef} snowCount={snowCount} snowSpeed={snowSpeed} />

      <div className="garland">
        {Array.from({ length: 16 }).map((_, idx) => (
          <div className="bulb-wrap" key={idx}>
            <div className="bulb" />
          </div>
        ))}
      </div>

      <header>
        <div className="logo" onClick={handleLogoClick}>
          🎆 DJ AKIM 2027
        </div>
        <nav>
          <button
            className={`nav-btn ${tab === 'home' ? 'active' : ''}`}
            onClick={() => switchTab('home')}
          >
            🥂 2027
          </button>
          <button
            className={`nav-btn ${tab === 'games' ? 'active' : ''}`}
            onClick={() => switchTab('games')}
          >
            🎮 Игры (4)
          </button>
          <button
            className={`nav-btn ${tab === 'quiz' ? 'active' : ''}`}
            onClick={() => switchTab('quiz')}
          >
            🎭 Угадайка (18)
          </button>
          <button
            className={`nav-btn nav-fac ${tab === 'fac' ? 'active' : ''}`}
            onClick={() => switchTab('fac')}
          >
            📈 Фабрика
          </button>
          <button
            className={`nav-btn nav-od ${tab === 'od' ? 'active' : ''}`}
            onClick={() => switchTab('od')}
          >
            🎛️ Overdrive
          </button>
          {gillaUnlocked && (
            <button
              className={`nav-btn nav-gilla ${tab === 'gilla' ? 'active' : ''}`}
              onClick={() => switchTab('gilla')}
            >
              🦍 GILLA
            </button>
          )}
          <button className="nav-btn nav-admin" onClick={handleAdminButton}>
            🔐 Админка
          </button>
        </nav>
      </header>

      <audio
        ref={audioRef}
        preload="metadata"
        onEnded={nextTrack}
        onTimeUpdate={(e) => setTrackTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setTrackDuration(e.currentTarget.duration || 0)}
        onError={() => {
          if (!isSynthPlaying()) {
            startSynth(trackIndex, 'Ошибка аудио — включён встроенный синт');
          }
        }}
      />

      <main className="wrap">
        {tab === 'home' && (
          <section className="card">
            <div className="ny-banner">
              <div>
                <div className="ny-year-badge">🎄 ИВЕНТ-ОБНОВА 2027</div>
                <div className="ny-title">🥂 С НОВЫМ 2027 ГОДОМ, БРО!</div>
                <div className="arial" style={{ fontSize: '13px', color: '#f1f5f9' }}>
                  Вышла игра <b>Tweenslop Overdrive</b>, 18 персов и реалистичный салют!
                </div>
              </div>
              <button
                className="btn btn-y"
                onClick={() => {
                  boom(window.innerWidth * 0.5, window.innerHeight * 0.3, true);
                  window.setTimeout(
                    () => boom(window.innerWidth * 0.28, window.innerHeight * 0.26, false),
                    240
                  );
                  window.setTimeout(
                    () => boom(window.innerWidth * 0.72, window.innerHeight * 0.28, false),
                    420
                  );
                }}
              >
                🎆 Залп салюта 2027!
              </button>
            </div>
            <p className="arial" style={{ fontSize: '13px', color: '#cbd5e1', marginBottom: '12px' }}>
              Все 4 игры открыты (GILLA возвращается в Админке по коду <b>4710</b> или 5 кликам по
              логотипу).
            </p>
            <div className="pbar">
              <div className="pbar-top">
                <div>
                  <div style={{ fontSize: '14px', color: '#fef08a', fontWeight: 800 }}>
                    🔊 {currentTrack.t}
                  </div>
                  <div className="arial" style={{ fontSize: '12px', color: '#94a3b8' }}>
                    {playerStatus}
                  </div>
                </div>
                <div className="pbar-controls">
                  <button className="btn" onClick={prevTrack}>
                    ⏮
                  </button>
                  <button className="btn" onClick={togglePlay}>
                    {isPlaying ? '⏸ Пауза' : '▶ Трек'}
                  </button>
                  <button className="btn btn-p" onClick={() => startSynth(trackIndex)}>
                    🎹 Синт
                  </button>
                  <button className="btn" onClick={nextTrack}>
                    ⏭
                  </button>
                  <label className="pbar-vol" title="Громкость">
                    <span>{volume === 0 ? '🔇' : '🔉'}</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={volume}
                      className="pbar-vol-range"
                      onChange={(e) => setVolume(Number(e.target.value))}
                    />
                  </label>
                </div>
              </div>

              <div className="pbar-seek">
                <span className="pbar-time">
                  {Math.floor(trackTime / 60)}:{String(Math.floor(trackTime % 60)).padStart(2, '0')}
                </span>
                <input
                  type="range"
                  min={0}
                  max={trackDuration > 0 ? trackDuration : 1}
                  step={0.1}
                  value={trackDuration > 0 ? Math.min(trackTime, trackDuration) : 0}
                  className="pbar-range"
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setTrackTime(next);
                    if (audioRef.current) audioRef.current.currentTime = next;
                  }}
                />
                <span className="pbar-time">
                  {Math.floor(trackDuration / 60)}:
                  {String(Math.floor(trackDuration % 60)).padStart(2, '0')}
                </span>
              </div>

              <div className="track-list">
                {PLAYLIST.map((tr, idx) => (
                  <button
                    key={tr.f}
                    className={`track-chip ${idx === trackIndex ? 'active' : ''}`}
                    onClick={() => selectTrack(idx)}
                  >
                    {idx === trackIndex && isPlaying ? '▶ ' : '🎵 '}
                    {tr.short}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {tab === 'games' && (
          <section className="grid">
            <div className="gcard">
              <div style={{ fontSize: '38px' }}>🎅👀</div>
              <h3>Угадайка (18)</h3>
              <p className="arial" style={{ fontSize: '12px', color: '#cbd5e1' }}>
                18 твинслоперов + Санта Аким 2027!
              </p>
              <button className="btn btn-g" onClick={() => switchTab('quiz')}>
                ▶ ИГРАТЬ
              </button>
            </div>
            <div className="gcard" style={{ borderColor: '#facc15' }}>
              <div style={{ fontSize: '38px' }}>📈💥</div>
              <h3>Фабрика кривых</h3>
              <p className="arial" style={{ fontSize: '12px', color: '#cbd5e1' }}>
                Рендери ключи и охлаждай GPU!
              </p>
              <button className="btn btn-y" onClick={() => switchTab('fac')}>
                ▶ ЗАПУСТИТЬ
              </button>
            </div>
            <div className="gcard" style={{ borderColor: '#f43f5e' }}>
              <div style={{ fontSize: '38px' }}>🎛️🔥</div>
              <h3>Tweenslop Overdrive</h3>
              <p className="arial" style={{ fontSize: '12px', color: '#cbd5e1' }}>
                Ритм-аркада за пультом (A S D F)!
              </p>
              <button className="btn btn-p" onClick={() => switchTab('od')}>
                ▶ ЗА ПУЛЬТ
              </button>
            </div>
            {gillaUnlocked && (
              <div className="gcard" style={{ borderColor: '#4ade80' }}>
                <div style={{ fontSize: '38px' }}>🦍🔔</div>
                <h3>GILLA (Лёгкая)</h3>
                <p className="arial" style={{ fontSize: '12px', color: '#cbd5e1' }}>
                  A/D — бег, W/Клик — прыжок!
                </p>
                <button className="btn" onClick={() => switchTab('gilla')}>
                  ▶ ИГРАТЬ
                </button>
              </div>
            )}
          </section>
        )}

        {tab === 'quiz' && (
          <section
            className={`qbox ${quizShake ? 'shake' : ''}`}
            onAnimationEnd={() => setQuizShake(false)}
          >
            <h3 style={{ color: '#facc15' }}>🎄 Угадай твинслопера (2027)</h3>
            <div style={{ fontSize: '13px', color: '#38bdf8', marginTop: '4px' }}>
              Счет: {quizScore} / {quizList.length}
            </div>

            {quizPhase === 'question' && currentChar && (
              <div>
                <div className="emj">{currentChar.e}</div>
                <div>
                  {quizOptions.map((opt) => (
                    <button key={opt} className="opt" onClick={() => checkQuizAnswer(opt)}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {quizPhase === 'reveal' && currentChar && (
              <div>
                <div
                  className="ava"
                  dangerouslySetInnerHTML={{ __html: currentChar.s }}
                />
                <h3 style={{ color: '#4ade80', fontSize: '17px', marginBottom: '10px' }}>
                  ВЕРНО! ЭТО {currentChar.n}
                </h3>
                <button className="btn btn-g" onClick={nextQuiz}>
                  {quizIndex + 1 < quizList.length ? 'Дальше ➔' : 'Итоги 🏆'}
                </button>
              </div>
            )}

            {quizPhase === 'final' && (
              <div>
                <div className="ava">🏆</div>
                <h3 style={{ color: '#4ade80', fontSize: '17px', marginBottom: '10px' }}>
                  ФИНАЛ 2027! СЧЕТ: {quizScore} ИЗ {quizList.length}
                </h3>
                <button className="btn btn-g" onClick={initQuiz}>
                  Снова ↻
                </button>
              </div>
            )}

            {quizPhase === 'admin-win' && (
              <div>
                <div className="ava">👑</div>
                <h3 style={{ color: '#4ade80', fontSize: '17px', marginBottom: '10px' }}>
                  ПОБЕДА 2027! {quizScore}/{CHARACTERS.length}
                </h3>
                <button className="btn btn-g" onClick={initQuiz}>
                  Снова ↻
                </button>
              </div>
            )}
          </section>
        )}

        {tab === 'fac' && (
          <section className="card" style={{ textAlign: 'center', borderColor: '#facc15' }}>
            <h2 style={{ color: '#facc15' }}>📈 ФАБРИКА КРИВЫХ</h2>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-around',
                margin: '12px 0',
                background: 'rgba(0,0,0,0.45)',
                padding: '10px',
                borderRadius: '12px',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div>
                👁️ Просмотры:{' '}
                <span style={{ color: '#4ade80' }}>{facViews.toLocaleString('ru-RU')}</span>
              </div>
              <div>
                🎬 Эдитов: <span style={{ color: '#38bdf8' }}>{facEdits}</span>
              </div>
              <div>
                🌡️ GPU:{' '}
                <span style={{ color: facTemp >= 80 ? '#ef4444' : '#facc15' }}>
                  {Math.round(facTemp)}°C
                </span>
              </div>
            </div>
            <div className="hbar">
              <div className="hfill" style={{ width: `${Math.min(100, facTemp)}%` }} />
            </div>
            <div
              style={{
                display: 'flex',
                gap: '6px',
                justifyContent: 'center',
                flexWrap: 'wrap',
                margin: '10px 0',
              }}
            >
              {CURVES.map((c, idx) => (
                <button
                  key={c.label}
                  className={`chip ${facCurveIdx === idx ? 'active' : ''}`}
                  onClick={() => {
                    playSfx('c');
                    setFacCurveIdx(idx);
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div
              style={{
                display: 'flex',
                gap: '8px',
                justifyContent: 'center',
                flexWrap: 'wrap',
                marginTop: '12px',
              }}
            >
              <button
                className="btn btn-g"
                style={{ fontSize: '15px', padding: '12px 20px' }}
                onClick={renderKey}
              >
                ⚡ РЕНДЕР КЛЮЧА (Пробел)
              </button>
              <button
                className="btn"
                style={{ fontSize: '14px', padding: '12px 16px' }}
                onClick={coolGpu}
              >
                ❄️ Кулер (-30°C)
              </button>
            </div>
            <div
              className="arial"
              style={{ fontSize: '13px', color: '#f0abfc', marginTop: '10px' }}
            >
              {facLog}
            </div>
          </section>
        )}

        <div style={{ display: tab === 'od' ? 'block' : 'none' }}>
          <OverdriveGame
            active={tab === 'od'}
            autoBot={odAutoBot}
            bonusTrigger={odBonusTrigger}
            onBoom={boomCenter}
          />
        </div>

        <div style={{ display: tab === 'gilla' ? 'block' : 'none' }}>
          <GillaGame
            active={tab === 'gilla'}
            godMode={gillaGod}
            jumpPower={gillaJump}
            listenerSpeed={gillaListenerSpeed}
            explodeTrigger={gillaExplodeTrigger}
            onBoom={boomCenter}
          />
        </div>

        {tab === 'admin' && (
          <section className="card" style={{ borderColor: '#ef4444' }}>
            <h3 style={{ color: '#f87171' }}>
              🔐 АДМИН-ПАНЕЛЬ DJ AKIM 2027 (22 КОМАНДЫ)
            </h3>
            <div
              className="arial"
              style={{ fontSize: '13px', color: '#4ade80', margin: '6px 0 12px' }}
            >
              {adminLog}
            </div>
            <div className="grid grid-admin">
              {adminCommands.map((cmd) => (
                <button key={cmd.label} className="btn btn-r" onClick={cmd.run}>
                  {cmd.label}
                </button>
              ))}
            </div>
            {galleryOpen && (
              <div className="grid grid-gal">
                {CHARACTERS.map((char) => (
                  <div key={char.n} className="gcard" style={{ padding: '8px' }}>
                    <div
                      className="ava ava-sm"
                      dangerouslySetInnerHTML={{ __html: char.s }}
                    />
                    <div>{char.e}</div>
                    <div style={{ fontSize: '11px', color: '#38bdf8' }}>{char.n}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <AdminModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        onSuccess={() => {
          setAdminModalOpen(false);
          setAdminUnlocked(true);
          playSfx('w');
          setTab('admin');
        }}
        onError={() => playSfx('e')}
      />
    </>
  );
}

export default App;
