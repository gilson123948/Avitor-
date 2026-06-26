/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Square, 
  Cpu, 
  MessageSquare, 
  ChevronLeft, 
  ChevronRight, 
  Share2, 
  BookOpen, 
  Layers, 
  RotateCw, 
  Lock, 
  Signal as SignalIcon,
  Wifi,
  Battery,
  User,
  Star,
  CheckCircle2,
  Hourglass,
  Plus,
  Minus
} from 'lucide-react';
import { GameRound, ScraperLog, AppConfig, Signal } from '../types';

interface AviatorSimulatorProps {
  config: AppConfig;
  onRoundCompleted: (multiplier: number) => void;
  onLogGenerated: (log: ScraperLog) => void;
  recentRounds: GameRound[];
  setRecentRounds: React.Dispatch<React.SetStateAction<GameRound[]>>;
  signals: Signal[];
  onManualSignalTrigger: () => void;
}

type GameState = 'WAITING' | 'FLYING' | 'CRASHED';

export default function AviatorSimulator({
  config,
  onRoundCompleted,
  onLogGenerated,
  recentRounds,
  setRecentRounds,
  signals,
  onManualSignalTrigger,
}: AviatorSimulatorProps) {
  const [gameState, setGameState] = useState<GameState>('WAITING');
  const [multiplier, setMultiplier] = useState<number>(1.00);
  const [countdown, setCountdown] = useState<number>(5);
  const [forcedOutcome, setForcedOutcome] = useState<'low' | 'high' | null>(null);
  const [roundId, setRoundId] = useState<number>(1001);
  const [simulationActive, setSimulationActive] = useState<boolean>(true);

  // Theme selection state for Phone A (Hacker bot)
  const [phoneATheme, setPhoneATheme] = useState<'rays' | 'cyber' | 'luxury' | 'terminal'>('rays');

  // Gamification States matching the Image
  const [balance, setBalance] = useState<number>(8440.00);
  const [bet1Amount, setBet1Amount] = useState<number>(800.00);
  const [bet2Amount, setBet2Amount] = useState<number>(2.00);
  const [bet1Placed, setBet1Placed] = useState<boolean>(false);
  const [bet2Placed, setBet2Placed] = useState<boolean>(false);
  const [bet1CashedOut, setBet1CashedOut] = useState<boolean>(false);
  const [bet2CashedOut, setBet2CashedOut] = useState<boolean>(false);
  const [winMessage, setWinMessage] = useState<string | null>(null);

  // References for animation
  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const targetCrashRef = useRef<number>(1.50);
  const lastUpdateRef = useRef<number>(0);

  // Helper to add logs
  const addLog = (type: ScraperLog['type'], message: string) => {
    onLogGenerated({
      id: Math.random().toString(),
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
    });
  };

  // Generate realistic Aviator multiplier
  const generateMultiplier = (): number => {
    if (forcedOutcome === 'low') {
      setForcedOutcome(null);
      const maxVal = config.lowCandleThreshold - 0.01;
      const minVal = 1.00;
      return Number((Math.random() * (maxVal - minVal) + minVal).toFixed(2));
    }
    if (forcedOutcome === 'high') {
      setForcedOutcome(null);
      const minVal = config.lowCandleThreshold + 0.10;
      const maxVal = 8.50;
      return Number((Math.random() * (maxVal - minVal) + minVal).toFixed(2));
    }

    const rand = Math.random();
    
    // 10% instant crash at 1.00x
    if (rand < 0.10) {
      return 1.00;
    }
    // 35% low candles (< 1.50x)
    if (rand < 0.45) {
      return Number((1.00 + Math.random() * 0.49).toFixed(2));
    }
    // 25% medium multiplier (1.50x - 2.50x)
    if (rand < 0.70) {
      return Number((1.50 + Math.random() * 1.00).toFixed(2));
    }
    // 20% high multiplier (2.50x - 10.00x)
    if (rand < 0.90) {
      return Number((2.50 + Math.random() * 7.50).toFixed(2));
    }
    // 10% massive multiplier (10.00x - 120.00x)
    return Number((10.00 + Math.random() * 110.00).toFixed(2));
  };

  // Countdown timer logic for WAITING state
  useEffect(() => {
    if (!simulationActive) return;
    
    let timer: NodeJS.Timeout;
    if (gameState === 'WAITING') {
      // Reset bet statuses for the new round
      setBet1CashedOut(false);
      setBet2CashedOut(false);
      setWinMessage(null);

      if (countdown > 0) {
        timer = setTimeout(() => {
          setCountdown(prev => prev - 1);
          if (countdown === 3) {
            addLog('info', `[SELENIUM] Nova rodada iminente. Analisando quadro histórico...`);
          }
        }, 1000);
      } else {
        // Start flight!
        const target = generateMultiplier();
        targetCrashRef.current = target;
        setGameState('FLYING');
        setMultiplier(1.00);
        startTimeRef.current = performance.now();
        addLog('info', `🚀 [SELENIUM] Avião decolou! Monitorando multiplicador atual...`);
      }
    }
    return () => clearTimeout(timer);
  }, [gameState, countdown, simulationActive]);

  // Animation frame loop for FLYING state
  useEffect(() => {
    if (gameState !== 'FLYING' || !simulationActive) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const updateMultiplier = (timestamp: number) => {
      if (!startTimeRef.current) {
        startTimeRef.current = timestamp;
        lastUpdateRef.current = timestamp;
      }
      const elapsed = (timestamp - startTimeRef.current) / 1000;

      // Exponential growth multiplier = e^(0.16 * elapsed)
      const currentVal = Math.pow(Math.E, 0.16 * elapsed);
      const roundedVal = Number(currentVal.toFixed(2));

      if (roundedVal >= targetCrashRef.current) {
        // CRASH EVENT
        setMultiplier(targetCrashRef.current);
        setGameState('CRASHED');
        addLog('round', `💥 [SELENIUM] Avião voou para longe a ${targetCrashRef.current}x!`);
        
        // Mark remaining bets as lost
        setBet1Placed(false);
        setBet2Placed(false);

        const finishedRound: GameRound = {
          id: `r_${roundId}`,
          multiplier: targetCrashRef.current,
          timestamp: new Date().toLocaleTimeString(),
        };
        setRoundId(prev => prev + 1);
        
        // Parent callback
        onRoundCompleted(targetCrashRef.current);

        setTimeout(() => {
          setGameState('WAITING');
          setCountdown(5);
        }, 4000);
      } else {
        // Update at ~15fps (every 65ms) to save significant rendering work
        if (timestamp - lastUpdateRef.current >= 65) {
          setMultiplier(roundedVal);
          lastUpdateRef.current = timestamp;
        }
        animationFrameRef.current = requestAnimationFrame(updateMultiplier);
      }
    };

    animationFrameRef.current = requestAnimationFrame(updateMultiplier);

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [gameState, simulationActive, roundId]);

  const toggleSimulation = () => {
    setSimulationActive(prev => !prev);
    addLog('info', `[SIMULADOR] Simulação do jogo ${!simulationActive ? 'ATIVADA' : 'PAUSADA'}.`);
  };

  // SVG Plane coordinate scaling
  const getPlaneProgress = () => {
    if (gameState === 'WAITING') return { x: 10, y: 80 };
    if (gameState === 'CRASHED') return { x: 92, y: 15 };
    
    const currentT = Math.min(1, (multiplier - 1) / Math.max(0.1, targetCrashRef.current - 1));
    const x = 12 + currentT * 75;
    const y = 82 - Math.pow(currentT, 1.4) * 65;
    return { x, y };
  };

  const { x: planeX, y: planeY } = getPlaneProgress();

  // Handle placing/canceling bets in our sandbox
  const handlePlaceBet1 = () => {
    if (gameState === 'WAITING') {
      if (bet1Placed) {
        setBalance(prev => prev + bet1Amount);
        setBet1Placed(false);
      } else {
        if (balance >= bet1Amount) {
          setBalance(prev => prev - bet1Amount);
          setBet1Placed(true);
        }
      }
    } else if (gameState === 'FLYING' && bet1Placed && !bet1CashedOut) {
      // Cash out!
      const winVal = bet1Amount * multiplier;
      setBalance(prev => prev + winVal);
      setBet1CashedOut(true);
      setBet1Placed(false);
      setWinMessage(`Ganhou ZAR ${winVal.toFixed(2)} (x${multiplier.toFixed(2)})!`);
    }
  };

  const handlePlaceBet2 = () => {
    if (gameState === 'WAITING') {
      if (bet2Placed) {
        setBalance(prev => prev + bet2Amount);
        setBet2Placed(false);
      } else {
        if (balance >= bet2Amount) {
          setBalance(prev => prev - bet2Amount);
          setBet2Placed(true);
        }
      }
    } else if (gameState === 'FLYING' && bet2Placed && !bet2CashedOut) {
      // Cash out!
      const winVal = bet2Amount * multiplier;
      setBalance(prev => prev + winVal);
      setBet2CashedOut(true);
      setBet2Placed(false);
      setWinMessage(`Ganhou ZAR ${winVal.toFixed(2)} (x${multiplier.toFixed(2)})!`);
    }
  };

  // Get active signal data for Phone A
  const activeSignal = signals.find(s => s.status === 'PENDING') || signals[0];
  const activeSignalVal = activeSignal ? activeSignal.saida_sugerida : "22.05x";
  const signalStatusText = activeSignal 
    ? (activeSignal.status === 'PENDING' ? 'SINAL ANALISADO' : 'SINAL CONCLUÍDO')
    : 'RÉPLICA DA IMAGEM';

  // 4 Theme Styling Profiles for Phone A
  const themes = {
    rays: {
      id: 'rays',
      name: 'Rays Hacker (Fiel)',
      desc: 'Clássico Vermelho e Verde',
      outerBg: 'bg-gradient-to-b from-neutral-950 via-[#0a0202] to-neutral-950',
      glowOverlay: 'from-rose-950/20',
      planeColor: 'text-rose-600 drop-shadow-[0_0_10px_rgba(239,68,68,0.7)]',
      title: 'LET\'S HACK',
      titleColor: 'text-white font-sans font-black tracking-widest',
      chatBtn: 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]',
      auraBg: 'from-rose-950 to-neutral-950 border-red-500/20 shadow-[0_0_35px_rgba(239,68,68,0.35)]',
      orbitalBorder: 'border-red-500/30',
      innerFireRing: 'border-2 border-red-600 shadow-[0_0_20px_rgba(220,38,38,0.8),inset_0_0_15px_rgba(220,38,38,0.6)]',
      labelColor: 'text-red-500',
      multColor: 'text-emerald-400 drop-shadow-[0_0_12px_rgba(16,185,129,0.8)]',
      getBtn: 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950 shadow-[0_0_20px_rgba(16,185,129,0.5)] border-emerald-300/20',
      statusBox: 'bg-neutral-900/90 border-neutral-800 text-neutral-300',
    },
    cyber: {
      id: 'cyber',
      name: 'Cyber Hologram',
      desc: 'Futurista Azul e Ciano',
      outerBg: 'bg-gradient-to-b from-slate-950 via-[#01141a] to-slate-950',
      glowOverlay: 'from-cyan-950/25',
      planeColor: 'text-cyan-500 drop-shadow-[0_0_12px_rgba(6,182,212,0.8)]',
      title: 'CYBER BOT ALGO',
      titleColor: 'text-cyan-200 font-sans font-extrabold tracking-wider',
      chatBtn: 'bg-cyan-500 hover:bg-cyan-450 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.6)]',
      auraBg: 'from-cyan-950 to-slate-950 border-cyan-500/20 shadow-[0_0_35px_rgba(6,182,212,0.35)]',
      orbitalBorder: 'border-cyan-500/30',
      innerFireRing: 'border border-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.8),inset_0_0_15px_rgba(6,182,212,0.6)]',
      labelColor: 'text-cyan-400',
      multColor: 'text-fuchsia-400 drop-shadow-[0_0_12px_rgba(232,121,249,0.8)]',
      getBtn: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.5)] border-cyan-300/20',
      statusBox: 'bg-slate-900/95 border-cyan-950 text-cyan-300',
    },
    luxury: {
      id: 'luxury',
      name: 'VIP Gold',
      desc: 'Premium Preto e Ouro',
      outerBg: 'bg-gradient-to-b from-neutral-900 via-[#12110e] to-neutral-950',
      glowOverlay: 'from-amber-950/15',
      planeColor: 'text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.6)]',
      title: 'VIP GOLD SIGNALS',
      titleColor: 'text-amber-200 font-sans font-bold tracking-widest',
      chatBtn: 'bg-amber-600 hover:bg-amber-500 text-black shadow-[0_0_12px_rgba(217,119,6,0.5)]',
      auraBg: 'from-amber-950 to-neutral-950 border-amber-500/25 shadow-[0_0_35px_rgba(245,158,11,0.3)]',
      orbitalBorder: 'border-amber-500/25',
      innerFireRing: 'border border-amber-600/80 shadow-[0_0_15px_rgba(217,119,6,0.5)]',
      labelColor: 'text-amber-500',
      multColor: 'text-amber-100 drop-shadow-[0_0_10px_rgba(254,243,199,0.7)]',
      getBtn: 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 shadow-[0_0_20px_rgba(245,158,11,0.4)] border-amber-300/20',
      statusBox: 'bg-neutral-950/90 border-amber-950/50 text-amber-200',
    },
    terminal: {
      id: 'terminal',
      name: 'Matrix CRT',
      desc: 'Terminal Retro Hacker',
      outerBg: 'bg-black border border-green-950',
      glowOverlay: 'from-green-950/25',
      planeColor: 'text-green-500 drop-shadow-[0_0_6px_rgba(34,197,94,0.8)]',
      title: 'MATRIX BOT v3.1',
      titleColor: 'text-green-400 font-mono tracking-wide',
      chatBtn: 'bg-green-700 hover:bg-green-600 text-white shadow-[0_0_12px_rgba(34,197,94,0.4)]',
      auraBg: 'from-black to-green-950 border-green-500/30 shadow-[0_0_30px_rgba(34,197,94,0.2)]',
      orbitalBorder: 'border-green-500/25',
      innerFireRing: 'border border-green-500/50 shadow-[0_0_10px_rgba(34,197,94,0.4)]',
      labelColor: 'text-green-500 font-mono',
      multColor: 'text-green-400 drop-shadow-[0_0_8px_rgba(34,197,94,0.8)] font-mono',
      getBtn: 'bg-green-950/45 hover:bg-green-900/50 text-green-400 border border-green-500/40 shadow-[0_0_15px_rgba(34,197,94,0.3)]',
      statusBox: 'bg-black border-green-900/50 text-green-400 font-mono',
    },
  };

  const activeTheme = themes[phoneATheme];

  return (
    <div className="space-y-6">
      
      {/* Simulation Speed & Controls Shelf + THEME SELECTOR GRID */}
      <div className="bg-neutral-900/80 border border-neutral-800/80 rounded-2xl p-5 space-y-5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
            <div>
              <h4 className="text-xs font-bold text-neutral-200 tracking-wider uppercase font-sans">
                Console do Simulador de Entrada
              </h4>
              <p className="text-[10px] text-neutral-400">Gere padrões de vela para disparar as automações localmente</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 justify-end">
            <button
              onClick={toggleSimulation}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-bold tracking-wider uppercase transition-all ${
                simulationActive 
                  ? 'bg-rose-950/20 border-rose-900/40 text-rose-400 hover:bg-rose-900/30' 
                  : 'bg-emerald-950/20 border-emerald-900/40 text-emerald-400 hover:bg-emerald-900/30'
              }`}
            >
              {simulationActive ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{simulationActive ? 'Pausar Simulador' : 'Retomar Simulador'}</span>
            </button>

            <button
              onClick={() => {
                setForcedOutcome('low');
                addLog('warn', `⚠️ [OPERADOR] Próxima rodada forçada como Vela Baixa (< ${config.lowCandleThreshold}x).`);
              }}
              disabled={gameState !== 'WAITING' || !simulationActive}
              className="px-3 py-1.5 rounded-lg bg-neutral-850 hover:bg-neutral-800 border border-neutral-750 text-[10px] text-rose-400 font-mono tracking-wider transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              FORÇAR BAIXO (Vela &lt; {config.lowCandleThreshold}x)
            </button>

            <button
              onClick={() => {
                setForcedOutcome('high');
                addLog('info', `👍 [OPERADOR] Próxima rodada forçada como Vela Alta (> ${config.lowCandleThreshold}x).`);
              }}
              disabled={gameState !== 'WAITING' || !simulationActive}
              className="px-3 py-1.5 rounded-lg bg-neutral-850 hover:bg-neutral-800 border border-neutral-750 text-[10px] text-emerald-400 font-mono tracking-wider transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              FORÇAR ALTO (Vela &gt; {config.lowCandleThreshold}x)
            </button>
          </div>
        </div>

        {/* Live Interface Customizer Theme Bar */}
        <div className="border-t border-neutral-800/60 pt-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-500 font-sans">
                ESCOLHA SEU TEMPLATE DE DESIGN (PHONE A)
              </span>
              <p className="text-[9px] text-neutral-400">Escolha o melhor visual do robô de sinais clicando abaixo</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full md:w-auto">
              {(Object.keys(themes) as Array<keyof typeof themes>).map((key) => {
                const t = themes[key];
                const isSelected = phoneATheme === key;
                return (
                  <button
                    key={key}
                    onClick={() => {
                      setPhoneATheme(key);
                      addLog('info', `🎨 [INTERFACE] Visual do robô alterado para o tema: ${t.name}`);
                    }}
                    className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all ${
                      isSelected
                        ? 'bg-rose-500/10 border-rose-500/80 text-white shadow-lg'
                        : 'bg-neutral-950/40 border-neutral-800 hover:border-neutral-700 text-neutral-400'
                    }`}
                  >
                    <span className="text-[10px] font-black tracking-tight">{t.name}</span>
                    <span className="text-[8px] opacity-80 mt-0.5">{t.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Dual Smartphone Viewport */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 justify-center items-start">
        
        {/* PHONE A: RED HACKER APP (Rays bots center) */}
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-rose-500 font-bold uppercase tracking-widest mb-2 font-mono flex items-center gap-1.5">
            <SignalIcon className="h-3.5 w-3.5" />
            Rays Bot Center (Hacker)
          </span>

          {/* Smartphone Frame Wrapper */}
          <div className="relative w-full max-w-[340px] aspect-[9/19] rounded-[42px] border-[10px] border-neutral-900 bg-black shadow-2xl overflow-hidden ring-4 ring-neutral-850">
            {/* Camera/Speaker Notch */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-32 h-6 bg-neutral-900 rounded-b-2xl z-50 flex items-center justify-center">
              <div className="w-12 h-1 bg-neutral-800 rounded-full" />
              <div className="w-2.5 h-2.5 bg-neutral-950 rounded-full ml-3 border border-neutral-900" />
            </div>

            {/* Mobile Status Bar */}
            <div className="absolute top-1.5 left-0 right-0 px-6 flex justify-between items-center text-white/90 text-[10px] font-sans font-medium z-40">
              <span>13:36</span>
              <div className="flex items-center gap-1">
                <span className="text-[8px] font-mono opacity-80">5G</span>
                <Wifi className="h-2.5 w-2.5" />
                <Battery className="h-3 w-3 rotate-0" />
              </div>
            </div>

            {/* Smartphone screen background */}
            <div className={`h-full w-full ${activeTheme.outerBg} flex flex-col justify-between pt-9 pb-6 px-4 relative transition-all duration-300`}>
              
              {/* Decorative Subtle Glowing Lines */}
              <div className={`absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] ${activeTheme.glowOverlay} via-transparent to-transparent pointer-events-none`} />

              {/* Top Vector Logo Area */}
              <div className="flex flex-col items-center mt-6 z-10">
                {/* Vintage Biplane SVG styled with theme color */}
                <div className="relative h-14 w-32 flex items-center justify-center animate-bounce [animation-duration:4s]">
                  <svg className={`w-28 h-12 ${activeTheme.planeColor} transition-all duration-300`} viewBox="0 0 120 50" fill="currentColor">
                    {/* Plane Main Body */}
                    <path d="M20,25 C20,20 40,15 70,18 C85,19 95,21 100,24 C100,27 95,29 85,30 C70,33 40,28 20,25 Z" />
                    {/* Upper Wing */}
                    <path d="M48,15 L32,1 L68,1 Z" />
                    {/* Lower Wing */}
                    <path d="M48,31 L32,45 L68,45 Z" />
                    {/* Wing Struts */}
                    <line x1="36" y1="2" x2="36" y2="44" stroke="currentColor" strokeWidth="1.5" />
                    <line x1="64" y1="2" x2="64" y2="44" stroke="currentColor" strokeWidth="1.5" />
                    {/* Tail */}
                    <path d="M85,20 L98,6 L91,6 Z" />
                    {/* Propeller Hub */}
                    <path d="M18,22 C18,22 15,23 15,25 C15,27 18,28 18,28 Z" />
                    {/* Propeller Blades */}
                    <path d="M15,8 L15,42" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </div>

                <h1 className={`text-sm ${activeTheme.titleColor} mt-3 shadow-sm transition-all duration-300`}>
                  {activeTheme.title}
                </h1>
              </div>

              {/* Floating message chat bubble on the right */}
              <div className="absolute right-3 top-[32%] z-30">
                <button className={`h-9 w-9 rounded-full ${activeTheme.chatBtn} flex items-center justify-center transition-all active:scale-95`}>
                  <MessageSquare className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Central Glowing Energy Circle (Vela Predictor Aura) */}
              <div className="flex justify-center items-center my-auto z-10">
                <div className={`relative w-44 h-44 rounded-full flex items-center justify-center bg-gradient-to-tr ${activeTheme.auraBg} p-2 border transition-all duration-300`}>
                  {/* Rotating orbital border */}
                  <div className={`absolute inset-0 rounded-full border border-dashed ${activeTheme.orbitalBorder} animate-spin [animation-duration:20s]`} />
                  {/* Thick neon fire inner ring */}
                  <div className={`absolute inset-2.5 rounded-full ${activeTheme.innerFireRing} animate-pulse`} />

                  {/* Inner text state displays */}
                  <div className="text-center z-10 px-4">
                    <span className={`text-[8px] tracking-[0.2em] ${activeTheme.labelColor} block uppercase font-bold`}>
                      MULTIPLICADOR
                    </span>
                    
                    <span className={`text-3xl font-extrabold tracking-tighter ${activeTheme.multColor} block mt-1 select-none`}>
                      {gameState === 'FLYING' ? `${multiplier.toFixed(2)}x` : activeSignalVal}
                    </span>
                    
                    <span className="text-[8px] font-mono text-neutral-400 uppercase mt-1.5 block tracking-widest leading-tight">
                      {gameState === 'FLYING' ? 'HACK MONITOR' : signalStatusText}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Interactive Trigger Actions */}
              <div className="flex flex-col gap-3 items-center w-full mt-auto z-10 pb-4">
                <button
                  onClick={onManualSignalTrigger}
                  className={`w-full py-3.5 px-6 rounded-full ${activeTheme.getBtn} font-black text-xs uppercase tracking-widest transition-all duration-150 transform hover:scale-[1.02] active:scale-95`}
                >
                  GET SIGNALS
                </button>

                {/* Sub status indicators */}
                <div className={`px-5 py-1.5 rounded-md min-w-[120px] text-center shadow-lg border ${activeTheme.statusBox}`}>
                  <span className="text-[10px] tracking-wider font-bold flex items-center justify-center gap-1.5">
                    {gameState === 'WAITING' && (
                      <>
                        <Hourglass className="h-3 w-3 animate-spin text-rose-500" />
                        WAITING
                      </>
                    )}
                    {gameState === 'FLYING' && (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                        <span>LIVE HACKING</span>
                      </>
                    )}
                    {gameState === 'CRASHED' && (
                      <>
                        <CheckCircle2 className="h-3 w-3 text-rose-500" strokeWidth={3} />
                        COOLDOWN
                      </>
                    )}
                  </span>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* PHONE B: HOLLYWOODBETS / AVIATOR PLATFORM */}
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-purple-400 font-bold uppercase tracking-widest mb-2 font-mono flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" />
            Hollywoodbets.net (Aviator)
          </span>

          {/* Smartphone Frame Wrapper */}
          <div className="relative w-full max-w-[340px] aspect-[9/19] rounded-[42px] border-[10px] border-neutral-900 bg-[#141414] shadow-2xl overflow-hidden ring-4 ring-neutral-850">
            {/* Camera/Speaker Notch */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-32 h-6 bg-neutral-900 rounded-b-2xl z-50 flex items-center justify-center">
              <div className="w-12 h-1 bg-neutral-800 rounded-full" />
              <div className="w-2.5 h-2.5 bg-neutral-950 rounded-full ml-3 border border-neutral-900" />
            </div>

            {/* Mobile Status Bar */}
            <div className="absolute top-1.5 left-0 right-0 px-6 flex justify-between items-center text-white/90 text-[10px] font-sans font-medium z-45">
              <span>13:36</span>
              <div className="flex items-center gap-1">
                <span className="text-[8px] opacity-80">LTE</span>
                <Wifi className="h-2.5 w-2.5" />
                <Battery className="h-3 w-3 rotate-0" />
              </div>
            </div>

            {/* Chrome/Browser container wrapper */}
            <div className="h-full w-full flex flex-col justify-between pt-9 relative">
              
              {/* MAIN AVIATOR VIEWPORT SCROLLABLE ELEMENT */}
              <div className="flex-1 flex flex-col bg-[#141414] text-white overflow-hidden text-xs">
                
                {/* Purple Casino Title Bar */}
                <div className="bg-[#2c1c4d] px-3 py-2 flex items-center justify-between border-b border-[#3b2a63]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-rose-500 font-black font-mono italic text-[11px] uppercase tracking-tighter">Aviator</span>
                    <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="bg-emerald-950/40 border border-emerald-500/20 rounded px-2 py-0.5 flex items-center gap-1 text-[10px]">
                      <span className="text-emerald-400 font-bold font-mono">
                        {balance.toLocaleString('en-US', { minimumFractionDigits: 2 })} ZAR
                      </span>
                    </div>
                    {/* Purple hamburger button */}
                    <div className="h-5 w-5 rounded bg-neutral-850 flex flex-col justify-center items-center gap-0.5 cursor-pointer">
                      <div className="w-3.5 h-0.5 bg-neutral-300" />
                      <div className="w-3.5 h-0.5 bg-neutral-300" />
                      <div className="w-3.5 h-0.5 bg-neutral-300" />
                    </div>
                  </div>
                </div>

                {/* Horizontal Payout Multiplier History row */}
                <div className="bg-[#181818] py-1 px-2.5 flex gap-1.5 items-center overflow-x-auto border-b border-[#242424] h-7 scrollbar-none">
                  {recentRounds.slice(0, 7).map((round, index) => {
                    const isHigh = round.multiplier >= 2.0;
                    const isEpic = round.multiplier >= 10.0;
                    return (
                      <span 
                        key={round.id || index} 
                        className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border transition-all ${
                          isEpic 
                            ? 'bg-fuchsia-900/50 text-fuchsia-300 border-fuchsia-600/30 shadow-sm shadow-fuchsia-500/20' 
                            : isHigh 
                              ? 'bg-sky-950/60 text-sky-400 border-sky-850'
                              : 'bg-neutral-850 text-neutral-400 border-neutral-800'
                        }`}
                      >
                        {round.multiplier.toFixed(2)}x
                      </span>
                    );
                  })}
                  {recentRounds.length === 0 && (
                    <div className="text-[8px] text-neutral-500 font-mono">AGUARDANDO RODADAS...</div>
                  )}
                </div>

                {/* Central Canvas Screen Frame */}
                <div className="relative flex-1 bg-black border-b border-[#1f1f1f] flex flex-col justify-center items-center overflow-hidden min-h-[140px]">
                  {/* Subtle Grid overlay */}
                  <div className="absolute inset-0 bg-[radial-gradient(#1a1a1a_1px,transparent_1px)] [background-size:12px_12px] opacity-50" />

                  {/* Red/Purple Glow at bottom left */}
                  <div className="absolute bottom-0 left-0 w-44 h-44 bg-gradient-to-tr from-rose-950/20 to-transparent rounded-tr-full blur-xl pointer-events-none" />

                  {/* Sandbox Win Message Overlay */}
                  {winMessage && (
                    <div className="absolute top-2 left-1/2 transform -translate-x-1/2 bg-emerald-500/90 border border-emerald-400/30 text-neutral-950 font-black text-[9px] uppercase tracking-wider px-3 py-1 rounded-full z-40 shadow-lg shadow-emerald-500/10">
                      {winMessage}
                    </div>
                  )}

                  {/* Dynamic flight multiplier */}
                  {gameState === 'WAITING' && (
                    <div className="text-center z-10 animate-pulse">
                      <p className="text-[9px] font-mono tracking-wider text-neutral-400 uppercase">Aguardando Próxima Rodada</p>
                      <p className="text-4xl font-extrabold text-rose-500 font-sans tracking-tight mt-1">
                        {countdown}s
                      </p>
                      <div className="w-16 h-0.5 bg-neutral-900 mx-auto mt-2 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-rose-500 transition-all duration-1000 ease-linear"
                          style={{ width: `${(countdown / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {gameState === 'FLYING' && (
                    <div className="text-center z-10">
                      <p className="text-5xl font-black text-white font-sans tracking-tight">
                        {multiplier.toFixed(2)}x
                      </p>
                      <p className="text-[8px] font-mono tracking-widest text-neutral-400 uppercase mt-1">
                        SUBINDO...
                      </p>
                    </div>
                  )}

                  {gameState === 'CRASHED' && (
                    <div className="text-center z-10">
                      <p className="text-[9px] font-sans font-bold text-neutral-400 tracking-wider uppercase">FLEW AWAY!</p>
                      <p className="text-5xl font-black text-rose-600 font-sans tracking-tighter mt-1 select-none animate-bounce">
                        {multiplier.toFixed(2)}x
                      </p>
                    </div>
                  )}

                  {/* Curved Flight Path line */}
                  {gameState !== 'WAITING' && (
                    <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                      <path
                        d={`M 0,160 Q ${planeX * 2.8} 160, ${planeX * 3.1} ${planeY * 1.5}`}
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        className={gameState === 'CRASHED' ? 'opacity-20' : 'opacity-100'}
                      />
                    </svg>
                  )}

                  {/* Aviator Prop Plane flying */}
                  {gameState === 'FLYING' && (
                    <div
                      className="absolute transition-all duration-75 ease-out z-10"
                      style={{
                        left: `${planeX}%`,
                        top: `${planeY}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                    >
                      <div className="relative">
                        <div className="absolute -left-2 top-1.5 w-4 h-2 bg-rose-500 rounded-full blur-xs animate-ping opacity-60" />
                        <div className="w-7 h-7 rounded-full bg-rose-600 flex items-center justify-center border border-rose-400/20 shadow-md">
                          <svg className="h-4.5 w-4.5 text-white transform -rotate-45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                            <line x1="12" y1="22.08" x2="12" y2="12" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Double Bet Control Panels */}
                <div className="bg-[#181818] p-2 space-y-2 z-10 border-b border-[#242424]">
                  
                  {/* PANEL 1: 800 ZAR */}
                  <div className="bg-[#101010] p-1.5 rounded-lg border border-[#222] flex gap-2">
                    {/* Left block: Inputs */}
                    <div className="flex-1 flex flex-col justify-between">
                      {/* Top Bet/Auto tab toggles */}
                      <div className="flex bg-[#141414] p-0.5 rounded border border-neutral-800 text-[8px] text-center mb-1">
                        <span className="flex-1 font-bold text-neutral-300 py-0.5 bg-[#202020] rounded-sm">Bet</span>
                        <span className="flex-1 text-neutral-500 py-0.5">Auto</span>
                      </div>

                      {/* Number controller */}
                      <div className="flex items-center justify-between bg-[#141414] p-1 rounded border border-neutral-800">
                        <button 
                          onClick={() => setBet1Amount(prev => Math.max(1, prev - 10))}
                          disabled={gameState !== 'WAITING'}
                          className="h-4 w-4 rounded-full bg-neutral-850 flex items-center justify-center text-neutral-400 hover:text-white"
                        >
                          <Minus className="h-2.5 w-2.5" />
                        </button>
                        <span className="font-mono text-neutral-200 font-bold text-[10px]">{bet1Amount.toFixed(2)}</span>
                        <button 
                          onClick={() => setBet1Amount(prev => prev + 10)}
                          disabled={gameState !== 'WAITING'}
                          className="h-4 w-4 rounded-full bg-neutral-850 flex items-center justify-center text-neutral-400 hover:text-white"
                        >
                          <Plus className="h-2.5 w-2.5" />
                        </button>
                      </div>

                      {/* Quick Choice Pills */}
                      <div className="grid grid-cols-4 gap-1 mt-1 text-[8px]">
                        {[10, 20, 50, 100].map(val => (
                          <button
                            key={val}
                            onClick={() => setBet1Amount(val)}
                            disabled={gameState !== 'WAITING'}
                            className="bg-[#1f1f1f] hover:bg-[#282828] text-neutral-400 py-0.5 rounded font-mono font-bold"
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Right block: Giant Bet Action Button */}
                    <button
                      onClick={handlePlaceBet1}
                      disabled={
                        (gameState === 'WAITING' && balance < bet1Amount && !bet1Placed) ||
                        (gameState === 'FLYING' && !bet1Placed) ||
                        (gameState === 'CRASHED') ||
                        bet1CashedOut
                      }
                      className={`w-[110px] rounded-lg font-black uppercase text-[10px] flex flex-col justify-center items-center py-2 px-1 transition-all shadow-md ${
                        bet1Placed 
                          ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/10' 
                          : bet1CashedOut
                            ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950 shadow-emerald-500/10'
                      }`}
                    >
                      {gameState === 'WAITING' ? (
                        <>
                          <span className="text-[8px] leading-tight opacity-90">{bet1Placed ? 'CANCELAR' : 'BET'}</span>
                          <span className="font-mono mt-0.5 text-xs">{bet1Amount.toFixed(0)} ZAR</span>
                        </>
                      ) : (
                        <>
                          <span className="text-[8px] leading-tight">{bet1Placed ? 'CASH OUT' : 'WAITING...'}</span>
                          {bet1Placed && (
                            <span className="font-mono mt-0.5 text-[11px]">
                              {(bet1Amount * multiplier).toFixed(1)} ZAR
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  </div>

                  {/* PANEL 2: 2 ZAR */}
                  <div className="bg-[#101010] p-1.5 rounded-lg border border-[#222] flex gap-2">
                    {/* Left block: Inputs */}
                    <div className="flex-1 flex flex-col justify-between">
                      {/* Top Bet/Auto tab toggles */}
                      <div className="flex bg-[#141414] p-0.5 rounded border border-neutral-800 text-[8px] text-center mb-1">
                        <span className="flex-1 font-bold text-neutral-300 py-0.5 bg-[#202020] rounded-sm">Bet</span>
                        <span className="flex-1 text-neutral-500 py-0.5">Auto</span>
                      </div>

                      {/* Number controller */}
                      <div className="flex items-center justify-between bg-[#141414] p-1 rounded border border-neutral-800">
                        <button 
                          onClick={() => setBet2Amount(prev => Math.max(1, prev - 1))}
                          disabled={gameState !== 'WAITING'}
                          className="h-4 w-4 rounded-full bg-neutral-850 flex items-center justify-center text-neutral-400 hover:text-white"
                        >
                          <Minus className="h-2.5 w-2.5" />
                        </button>
                        <span className="font-mono text-neutral-200 font-bold text-[10px]">{bet2Amount.toFixed(2)}</span>
                        <button 
                          onClick={() => setBet2Amount(prev => prev + 1)}
                          disabled={gameState !== 'WAITING'}
                          className="h-4 w-4 rounded-full bg-neutral-850 flex items-center justify-center text-neutral-400 hover:text-white"
                        >
                          <Plus className="h-2.5 w-2.5" />
                        </button>
                      </div>

                      {/* Quick Choice Pills */}
                      <div className="grid grid-cols-4 gap-1 mt-1 text-[8px]">
                        {[5, 10, 20, 100].map(val => (
                          <button
                            key={val}
                            onClick={() => setBet2Amount(val)}
                            disabled={gameState !== 'WAITING'}
                            className="bg-[#1f1f1f] hover:bg-[#282828] text-neutral-400 py-0.5 rounded font-mono font-bold"
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Right block: Giant Bet Action Button */}
                    <button
                      onClick={handlePlaceBet2}
                      disabled={
                        (gameState === 'WAITING' && balance < bet2Amount && !bet2Placed) ||
                        (gameState === 'FLYING' && !bet2Placed) ||
                        (gameState === 'CRASHED') ||
                        bet2CashedOut
                      }
                      className={`w-[110px] rounded-lg font-black uppercase text-[10px] flex flex-col justify-center items-center py-2 px-1 transition-all shadow-md ${
                        bet2Placed 
                          ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/10' 
                          : bet2CashedOut
                            ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950 shadow-emerald-500/10'
                      }`}
                    >
                      {gameState === 'WAITING' ? (
                        <>
                          <span className="text-[8px] leading-tight opacity-90">{bet2Placed ? 'CANCELAR' : 'BET'}</span>
                          <span className="font-mono mt-0.5 text-xs">{bet2Amount.toFixed(0)} ZAR</span>
                        </>
                      ) : (
                        <>
                          <span className="text-[8px] leading-tight">{bet2Placed ? 'CASH OUT' : 'WAITING...'}</span>
                          {bet2Placed && (
                            <span className="font-mono mt-0.5 text-[11px]">
                              {(bet2Amount * multiplier).toFixed(1)} ZAR
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  </div>

                </div>

              </div>

              {/* MOBILE SAFARI/CHROME BROSWER CHROME URL BAR FOOTER (hollywoodbets.net) */}
              <div className="bg-[#f0f0f0] border-t border-neutral-300 px-4 py-2.5 flex items-center justify-between text-neutral-600 gap-3 z-20">
                <div className="flex gap-4">
                  <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
                  <ChevronRight className="h-4 w-4 stroke-[2.5] opacity-35" />
                </div>

                {/* Central web URL container with lock indicator */}
                <div className="flex-1 flex items-center justify-center gap-1.5 bg-white border border-neutral-300 rounded-lg py-1 px-3 text-[10px] font-sans text-neutral-800 tracking-wide shadow-xs">
                  <Lock className="h-2.5 w-2.5 text-emerald-600 fill-emerald-600" />
                  <span className="opacity-95 select-all">hollywoodbets.net</span>
                  <RotateCw className="h-2.5 w-2.5 text-neutral-400 ml-auto" />
                </div>

                <div className="flex gap-4">
                  <Share2 className="h-4 w-4" />
                  <BookOpen className="h-4 w-4" />
                  <Layers className="h-4 w-4" />
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
