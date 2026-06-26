/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import { 
  Zap, 
  Trash2, 
  Power, 
  Cpu, 
  TrendingUp, 
  Award, 
  Star, 
  Database, 
  Settings, 
  Eye, 
  EyeOff, 
  AlertTriangle, 
  KeyRound, 
  CheckCircle2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import Header from './components/Header';
import AviatorSimulator from './components/AviatorSimulator';
import SignalFeed from './components/SignalFeed';
import { Signal, GameRound, AppConfig, ScraperLog } from './types';

// Default configuration with local storage lookup
const DEFAULT_CONFIG: AppConfig = {
  supabaseUrl: '',
  supabaseKey: '',
  consecutiveLowCandles: 3,
  lowCandleThreshold: 1.50,
  targetMinMultiplier: 1.50,
  targetMaxMultiplier: 2.00,
  useRealSupabase: false,
};

// Default historical rounds to give immediate analytical substance on mount
const INITIAL_ROUNDS: GameRound[] = [
  { id: 'r_init_1', multiplier: 1.22, timestamp: '09:00:15' },
  { id: 'r_init_2', multiplier: 2.85, timestamp: '09:01:02' },
  { id: 'r_init_3', multiplier: 11.45, timestamp: '09:02:40' },
  { id: 'r_init_4', multiplier: 1.84, timestamp: '09:03:15' },
  { id: 'r_init_5', multiplier: 1.34, timestamp: '09:04:02' },
  { id: 'r_init_6', multiplier: 1.12, timestamp: '09:04:30' },
  { id: 'r_init_7', multiplier: 1.05, timestamp: '09:04:55' },
];

const INITIAL_SIGNALS: Signal[] = [
  {
    id: 'sig_init_1',
    jogo: 'Aviator',
    padrao: '3 Velas Baixas Seguidas (< 1.50x)',
    entrada: 'Imediata (Próxima Rodada)',
    saida_sugerida: '1.50x a 2.00x',
    criado_em: '09:02:15',
    status: 'GREEN',
    multiplier_reached: 1.84,
  },
  {
    id: 'sig_init_2',
    jogo: 'Aviator',
    padrao: '3 Velas Baixas Seguidas (< 1.50x)',
    entrada: 'Imediata (Próxima Rodada)',
    saida_sugerida: '1.50x a 2.00x',
    criado_em: '08:58:34',
    status: 'RED',
    multiplier_reached: 1.22,
  },
];

const INITIAL_LOGS: ScraperLog[] = [
  { id: 'log_0', timestamp: '09:08:01', type: 'info', message: '[MONITOR] Inicializando gateway de sinais inteligentes Aviator...' },
  { id: 'log_1', timestamp: '09:08:02', type: 'info', message: '[SELENIUM] Inicializando o navegador Chrome em modo virtual...' },
  { id: 'log_2', timestamp: '09:08:04', type: 'success', message: '[SELENIUM] Conectado à plataforma de apostas com sucesso.' },
  { id: 'log_3', timestamp: '09:08:05', type: 'info', message: '[SELENIUM] Contexto alterado para o Iframe do Aviator.' },
  { id: 'log_4', timestamp: '09:08:06', type: 'success', message: '[MONITOR] Pronto para capturar payouts em tempo real.' },
];

export default function App() {
  // Config state synced with localStorage
  const [config, setConfig] = useState<AppConfig>(() => {
    try {
      const saved = localStorage.getItem('aviator_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_CONFIG, ...parsed };
      }
    } catch (e) {
      console.error('Falha ao carregar configurações salvas:', e);
    }
    return DEFAULT_CONFIG;
  });

  // Main operational state
  const [signals, setSignals] = useState<Signal[]>(() => {
    try {
      const saved = localStorage.getItem('aviator_signals');
      return saved ? JSON.parse(saved) : INITIAL_SIGNALS;
    } catch (e) {
      return INITIAL_SIGNALS;
    }
  });

  const [recentRounds, setRecentRounds] = useState<GameRound[]>(() => {
    try {
      const saved = localStorage.getItem('aviator_rounds');
      return saved ? JSON.parse(saved) : INITIAL_ROUNDS;
    } catch (e) {
      return INITIAL_ROUNDS;
    }
  });

  const [logs, setLogs] = useState<ScraperLog[]>(INITIAL_LOGS);
  const [supabaseConnected, setSupabaseConnected] = useState<boolean>(false);
  const [testingConnection, setTestingConnection] = useState<boolean>(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'stats' | 'config' | 'exporter' | 'logs'>('stats');
  const [autoSignalEnabled, setAutoSignalEnabled] = useState<boolean>(true);
  const [showDbConfig, setShowDbConfig] = useState<boolean>(false);
  const [showKey, setShowKey] = useState<boolean>(false);

  // Sync state to localStorage when changed
  useEffect(() => {
    localStorage.setItem('aviator_config', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem('aviator_signals', JSON.stringify(signals));
  }, [signals]);

  useEffect(() => {
    localStorage.setItem('aviator_rounds', JSON.stringify(recentRounds));
  }, [recentRounds]);

  // Handle Log generation from components
  const handleLogGenerated = (log: ScraperLog) => {
    setLogs(prev => [...prev.slice(-99), log]); // Keep last 100 logs
  };

  // Quick helper to write local logger messages
  const writeLocalLog = (type: ScraperLog['type'], message: string) => {
    handleLogGenerated({
      id: Math.random().toString(),
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
    });
  };

  // Test Supabase credentials using lazy initialization
  const handleTestSupabaseConnection = async () => {
    if (!config.supabaseUrl || !config.supabaseKey) {
      setConnectionError('URL e Key do Supabase são obrigatórios para realizar o teste.');
      return;
    }

    setTestingConnection(true);
    setConnectionError(null);
    writeLocalLog('info', `🔌 [SUPABASE] Testando comunicação com ${config.supabaseUrl}...`);

    try {
      const supabase = createClient(config.supabaseUrl, config.supabaseKey, {
        auth: { persistSession: false }
      });
      // Ping a single item of signals to test credentials and schema
      const { error } = await supabase.from('sinais').select('*').limit(1);
      
      if (error) {
        throw error;
      }

      setSupabaseConnected(true);
      writeLocalLog('success', '🔌 [SUPABASE] Conexão ativa! Tabela "sinais" localizada e operando em tempo real.');
    } catch (err: any) {
      setSupabaseConnected(false);
      const errMsg = err.message || String(err);
      setConnectionError(errMsg);
      writeLocalLog('error', `❌ [SUPABASE] Falha na conexão com banco: ${errMsg}`);
    } finally {
      setTestingConnection(false);
    }
  };

  // Triggers sending a signal payload to a real Supabase database if configured
  const sendSignalToSupabase = async (signalData: Omit<Signal, 'id' | 'status' | 'multiplier_reached' | 'criado_em'>) => {
    if (!config.useRealSupabase || !config.supabaseUrl || !config.supabaseKey) return;

    try {
      const supabase = createClient(config.supabaseUrl, config.supabaseKey, {
        auth: { persistSession: false }
      });

      const { error } = await supabase.from('sinais').insert({
        jogo: signalData.jogo,
        padrao: signalData.padrao,
        entrada: signalData.entrada,
        saida_sugerida: signalData.saida_sugerida,
      });

      if (error) {
        writeLocalLog('error', `❌ [SUPABASE] Falha ao registrar sinal: ${error.message}`);
      } else {
        writeLocalLog('success', '🚀 [SUPABASE] Sinal propagado ao banco de dados em tempo real!');
      }
    } catch (e: any) {
      writeLocalLog('error', `❌ [SUPABASE] Falha na rede Supabase: ${e.message}`);
    }
  };

  // Central Round Complete Handler
  const handleRoundCompleted = (multiplier: number) => {
    const timestamp = new Date().toLocaleTimeString();
    const newRound: GameRound = {
      id: Math.random().toString(),
      multiplier,
      timestamp,
    };

    // 1. Update round history list (max 30 entries)
    let updatedRounds: GameRound[] = [];
    setRecentRounds(prev => {
      updatedRounds = [newRound, ...prev].slice(0, 30);
      return updatedRounds;
    });

    // 2. Evaluate any pending signals
    setSignals(prevSignals => {
      let updated = [...prevSignals];
      const pendingIdx = updated.findIndex(s => s.status === 'PENDING');
      
      if (pendingIdx !== -1) {
        const targetMin = config.targetMinMultiplier;
        const isWin = multiplier >= targetMin;
        
        updated[pendingIdx] = {
          ...updated[pendingIdx],
          status: isWin ? 'GREEN' : 'RED',
          multiplier_reached: multiplier,
        };

        writeLocalLog(
          isWin ? 'success' : 'error',
          isWin 
            ? `🟢 [ANALISADOR] SINAL CONCLUÍDO COM SUCESSO! Entrada bateu o alvo de ${targetMin.toFixed(2)}x (Vela finalizou em: ${multiplier.toFixed(2)}x)`
            : `🔴 [ANALISADOR] SINAL DERROTADO. Avião caiu em ${multiplier.toFixed(2)}x antes do alvo mínimo de ${targetMin.toFixed(2)}x`
        );
      }
      return updated;
    });

    // 3. Probabilistic Pattern Scanning
    // We scan the newly updatedRounds list
    setTimeout(() => {
      if (!autoSignalEnabled) {
        writeLocalLog('warn', '⚠️ [ANALISADOR] Varredura de padrões suspensa (Automação de sinais desligada pelo operador).');
        return;
      }

      // Analyze consecutive candles
      const requiredLow = config.consecutiveLowCandles;
      const lowThreshold = config.lowCandleThreshold;

      // We need at least 'requiredLow' rounds in history to execute analysis
      if (updatedRounds.length >= requiredLow) {
        const lastCandles = updatedRounds.slice(0, requiredLow);
        const allLow = lastCandles.every(r => r.multiplier < lowThreshold);

        // Calculate consecutive active count for helpful logs
        let activeLowSeq = 0;
        for (const r of updatedRounds) {
          if (r.multiplier < lowThreshold) {
            activeLowSeq++;
          } else {
            break;
          }
        }

        writeLocalLog(
          'info', 
          `📊 [ANALISADOR] Escaneamento concluído. Sequência atual de velas baixas (&lt; ${lowThreshold.toFixed(2)}x): ${activeLowSeq}/${requiredLow}`
        );

        if (allLow) {
          // Trigger signal!
          const padraoTexto = `${requiredLow} Velas Baixas Seguidas (< ${lowThreshold.toFixed(2)}x)`;
          const alvoTexto = `${config.targetMinMultiplier.toFixed(2)}x a ${config.targetMaxMultiplier.toFixed(2)}x`;
          
          const newSignal: Signal = {
            id: `sig_${Math.random().toString(36).substring(2, 9)}`,
            jogo: 'Aviator',
            padrao: padraoTexto,
            entrada: 'Imediata (Próxima Rodada)',
            saida_sugerida: alvoTexto,
            criado_em: new Date().toLocaleTimeString(),
            status: 'PENDING',
          };

          setSignals(prev => [newSignal, ...prev].slice(0, 20)); // Keep last 20 signals
          writeLocalLog('success', `🎯 [GATILHO] Padrão de ${requiredLow} Velas Baixas encontrado! Sinal gerado com sucesso.`);

          // Synchronize to external database
          sendSignalToSupabase({
            jogo: newSignal.jogo,
            padrao: newSignal.padrao,
            entrada: newSignal.entrada,
            saida_sugerida: newSignal.saida_sugerida,
          });
        }
      }
    }, 50);
  };

  // Manual signal generation (for instant operator overrides and layout testing)
  const handleManualSignalTrigger = () => {
    const requiredLow = config.consecutiveLowCandles;
    const lowThreshold = config.lowCandleThreshold;
    const padraoTexto = `Injeção Manual (${requiredLow} Velas Baixas < ${lowThreshold.toFixed(2)}x)`;
    const alvoTexto = `${config.targetMinMultiplier.toFixed(2)}x a ${config.targetMaxMultiplier.toFixed(2)}x`;

    const manualSignal: Signal = {
      id: `sig_${Math.random().toString(36).substring(2, 9)}`,
      jogo: 'Aviator',
      padrao: padraoTexto,
      entrada: 'Imediata (Próxima Rodada)',
      saida_sugerida: alvoTexto,
      criado_em: new Date().toLocaleTimeString(),
      status: 'PENDING',
    };

    setSignals(prev => [manualSignal, ...prev]);
    writeLocalLog('warn', `⚡ [OPERADOR] Gatilho de sinal manual injetado. Aguardando resultado da próxima decolagem...`);
    
    // Send to Supabase
    sendSignalToSupabase({
      jogo: manualSignal.jogo,
      padrao: manualSignal.padrao,
      entrada: manualSignal.entrada,
      saida_sugerida: manualSignal.saida_sugerida,
    });
  };

  // State Clearers
  const handleClearSignals = () => {
    setSignals([]);
    writeLocalLog('info', '🧹 [MONITOR] Histórico de sinais limpo pelo operador.');
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  const completedSignals = signals.filter(s => s.status !== 'PENDING');
  const greens = completedSignals.filter(s => s.status === 'GREEN').length;
  const reds = completedSignals.filter(s => s.status === 'RED').length;
  const currentWinRate = completedSignals.length > 0 ? (greens / completedSignals.length) * 100 : 0;

  let currentStreak = 0;
  for (let i = 0; i < signals.length; i++) {
    if (signals[i].status === 'GREEN') {
      currentStreak++;
    } else if (signals[i].status === 'RED') {
      break;
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-rose-500/30 selection:text-white">
      
      {/* Premium Navigation Header */}
      <Header
        config={config}
        supabaseConnected={supabaseConnected}
        systemStatus={config.useRealSupabase && !supabaseConnected ? 'error' : 'online'}
        signalCount={completedSignals.length}
        winRate={currentWinRate}
      />

      {/* Main Terminal Frame Layout */}
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Global Signal Management Panel */}
        <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
          {/* Subtle grid accent background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f1f1f_1px,transparent_1px),linear-gradient(to_bottom,#1f1f1f_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6 z-10">
            {/* Operator info section */}
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
                <Cpu className="h-6 w-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-black uppercase tracking-wider text-white font-sans">
                    Console Geral de Gestão do Sinal
                  </h2>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                    autoSignalEnabled 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 animate-pulse' 
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${autoSignalEnabled ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    {autoSignalEnabled ? 'Automação Ativa' : 'Aguardando Operador'}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-0.5 font-sans">
                  Controle mestre para disparar, limpar e alterar a inteligência artificial de sinais do Aviator
                </p>
              </div>
            </div>

            {/* Quick Action Buttons Group */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Toggle automation button */}
              <button
                onClick={() => {
                  setAutoSignalEnabled(!autoSignalEnabled);
                  writeLocalLog(
                    autoSignalEnabled ? 'warn' : 'success', 
                    `⚙️ [OPERADOR] Automação de varredura automática de sinais foi ${!autoSignalEnabled ? 'HABILITADA' : 'DESABILITADA'}.`
                  );
                }}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold uppercase tracking-widest transition-all border ${
                  autoSignalEnabled
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                }`}
              >
                <Power className="h-4 w-4" />
                <span>{autoSignalEnabled ? 'Pausar Automação' : 'Ativar Automação'}</span>
              </button>

              {/* Trigger manual signal */}
              <button
                onClick={() => {
                  handleManualSignalTrigger();
                }}
                className="flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold uppercase tracking-widest transition-all bg-rose-600 hover:bg-rose-500 text-white border border-rose-500/20 shadow-[0_0_20px_rgba(225,29,72,0.4)] hover:scale-[1.02] active:scale-95"
              >
                <Zap className="h-4 w-4 fill-current" />
                <span>Gerar Sinal Imediato</span>
              </button>

              {/* Erase and clean signals */}
              <button
                onClick={() => {
                  if (confirm('Deseja realmente limpar todo o histórico de sinais da tela?')) {
                    handleClearSignals();
                  }
                }}
                className="flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-extrabold uppercase tracking-widest transition-all bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 active:scale-95"
              >
                <Trash2 className="h-4 w-4" />
                <span>Limpar Sinais</span>
              </button>
            </div>
          </div>
        </div>
        
        {/* Main 2-Column Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Live Phone Simulators */}
          <div className="lg:col-span-8 space-y-6">
            <AviatorSimulator
              config={config}
              onRoundCompleted={handleRoundCompleted}
              onLogGenerated={handleLogGenerated}
              recentRounds={recentRounds}
              setRecentRounds={setRecentRounds}
              signals={signals}
              onManualSignalTrigger={handleManualSignalTrigger}
            />
          </div>

          {/* Right Column: Integrated Stats, Feed and Compact Rules */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* 1. Terminal de Sinais (Compact Signal Feed) */}
            <SignalFeed
              signals={signals}
              onManualSignalTrigger={handleManualSignalTrigger}
              onClearSignals={handleClearSignals}
            />

            {/* 2. Compact Strategy Rules (Gatilhos do Robô) */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-rose-500" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-sans">
                    Parâmetros de Análise
                  </h3>
                </div>
                <span className="text-[10px] uppercase font-mono text-neutral-500">Configuração Rápida</span>
              </div>

              <div className="space-y-4">
                
                {/* Qtd Velas Baixas */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs text-neutral-400">
                    <span className="font-medium">Qtd. Velas Baixas</span>
                    <span className="font-mono text-white bg-neutral-950 px-2 py-0.5 rounded border border-neutral-800">{config.consecutiveLowCandles}</span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="10"
                    value={config.consecutiveLowCandles}
                    onChange={(e) => setConfig({ ...config, consecutiveLowCandles: Number(e.target.value) })}
                    className="w-full accent-rose-500 bg-neutral-950 h-1 rounded-lg appearance-none cursor-pointer"
                  />
                  <p className="text-[9px] text-neutral-500 leading-tight">Sequência de velas de perda antes de disparar o sinal.</p>
                </div>

                {/* Limite Vela Baixa */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs text-neutral-400">
                    <span className="font-medium">Limite Vela Baixa</span>
                    <span className="font-mono text-rose-400 bg-neutral-950 px-2 py-0.5 rounded border border-neutral-800">{config.lowCandleThreshold.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="1.05"
                    max="3.00"
                    step="0.05"
                    value={config.lowCandleThreshold}
                    onChange={(e) => setConfig({ ...config, lowCandleThreshold: Number(e.target.value) })}
                    className="w-full accent-rose-500 bg-neutral-950 h-1 rounded-lg appearance-none cursor-pointer"
                  />
                  <p className="text-[9px] text-neutral-500 leading-tight">Qualquer decolagem menor que este multiplicador aciona o gatilho.</p>
                </div>

                {/* Alvo Mínimo/Máximo Sugerido */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-[10px] text-neutral-400 block font-medium">Alvo Mínimo (x)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="1.10"
                      value={config.targetMinMultiplier}
                      onChange={(e) => setConfig({ ...config, targetMinMultiplier: Number(e.target.value) || 1.1 })}
                      className="w-full bg-neutral-950 border border-neutral-800 focus:border-rose-500/50 rounded-lg px-2.5 py-1 text-xs text-white font-mono focus:outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-neutral-400 block font-medium">Alvo Máximo (x)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="1.20"
                      value={config.targetMaxMultiplier}
                      onChange={(e) => setConfig({ ...config, targetMaxMultiplier: Number(e.target.value) || 2.0 })}
                      className="w-full bg-neutral-950 border border-neutral-800 focus:border-rose-500/50 rounded-lg px-2.5 py-1 text-xs text-white font-mono focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Database Toggle Accordion */}
                <div className="border-t border-neutral-800 pt-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setShowDbConfig(!showDbConfig)}
                    className="flex items-center justify-between w-full text-xs text-neutral-400 hover:text-white transition-colors"
                  >
                    <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px]">
                      <Database className="h-3.5 w-3.5 text-rose-500" />
                      Banco Supabase
                    </span>
                    {showDbConfig ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>

                  {showDbConfig && (
                    <div className="space-y-3 pt-3 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-neutral-500">Enviar sinais ao banco real:</span>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            name="useRealSupabase" 
                            checked={config.useRealSupabase}
                            onChange={(e) => setConfig({ ...config, useRealSupabase: e.target.checked })}
                            className="sr-only peer" 
                          />
                          <div className="w-8 h-4 bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-neutral-400 after:border-neutral-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-rose-500 peer-checked:after:bg-white" />
                        </label>
                      </div>

                      {config.useRealSupabase ? (
                        <div className="space-y-2.5">
                          <div>
                            <label className="text-[9px] text-neutral-500 block mb-1">Project URL</label>
                            <input
                              type="text"
                              placeholder="https://seu-projeto.supabase.co"
                              value={config.supabaseUrl}
                              onChange={(e) => setConfig({ ...config, supabaseUrl: e.target.value })}
                              className="w-full bg-neutral-950 border border-neutral-800 focus:border-rose-500/50 rounded-lg px-2.5 py-1 text-[11px] text-white font-mono focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[9px] text-neutral-500 block mb-1">Anon Key</label>
                            <div className="relative">
                              <input
                                type={showKey ? 'text' : 'password'}
                                placeholder="anon-key-ou-service-role"
                                value={config.supabaseKey}
                                onChange={(e) => setConfig({ ...config, supabaseKey: e.target.value })}
                                className="w-full bg-neutral-950 border border-neutral-800 focus:border-rose-500/50 rounded-lg pl-2.5 pr-8 py-1 text-[11px] text-white font-mono focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => setShowKey(!showKey)}
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-neutral-500 hover:text-white"
                              >
                                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleTestSupabaseConnection}
                            disabled={testingConnection || !config.supabaseUrl || !config.supabaseKey}
                            className="w-full py-1.5 bg-neutral-950 hover:bg-neutral-850 border border-neutral-800 hover:border-neutral-700 text-[10px] text-neutral-300 font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40"
                          >
                            {testingConnection ? 'Conectando...' : 'Testar Conexão'}
                          </button>

                          {supabaseConnected && (
                            <span className="text-[9px] text-emerald-400 block text-center mt-1">✓ Conectado com sucesso!</span>
                          )}
                          {connectionError && (
                            <span className="text-[9px] text-rose-500 block text-center mt-1">⚠ {connectionError.substring(0, 40)}</span>
                          )}
                        </div>
                      ) : (
                        <p className="text-[10px] text-neutral-500 mt-1 leading-normal">
                          Operando localmente. Seus sinais gerados não são enviados para banco real.
                        </p>
                      )}
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* 3. Compact Analytics Widget (Métricas Rápidas) */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-rose-500" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-sans">
                    Inteligência de Ciclos
                  </h3>
                </div>
                <span className="text-[10px] uppercase font-mono text-neutral-500">Métricas</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Assertividade */}
                <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-850 text-center relative overflow-hidden">
                  <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-widest block">Assertividade</span>
                  <span className="text-xl font-black font-sans text-emerald-400 block mt-1">
                    {completedSignals.length > 0 ? `${currentWinRate.toFixed(1)}%` : '---'}
                  </span>
                  <span className="text-[9px] font-mono text-neutral-500 mt-0.5 block">
                    {greens}G / {reds}R
                  </span>
                </div>

                {/* Sequência Ativa */}
                <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-850 text-center relative overflow-hidden">
                  <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-widest block">Sequência Greens</span>
                  <span className="text-xl font-black font-sans text-amber-400 block mt-1 flex items-center justify-center gap-1">
                    {currentStreak}
                    {currentStreak >= 3 && <span className="text-[8px] bg-amber-500/10 text-amber-400 px-1 rounded animate-pulse">🔥</span>}
                  </span>
                  <span className="text-[9px] font-mono text-neutral-500 mt-0.5 block">
                    Vitórias seguidas
                  </span>
                </div>
              </div>

              {/* Distribution list */}
              {recentRounds.length > 0 && (
                <div className="bg-neutral-950/40 p-3 rounded-xl border border-neutral-850/60 text-[10px] font-mono space-y-1.5">
                  <span className="text-neutral-500 uppercase tracking-widest text-[9px] block mb-1 font-bold">Resumo das Decolagens</span>
                  <div className="flex justify-between text-neutral-400">
                    <span>Velas Baixas (&lt; {config.lowCandleThreshold.toFixed(2)}x):</span>
                    <span className="text-white">{recentRounds.filter(r => r.multiplier < config.lowCandleThreshold).length} decolagens</span>
                  </div>
                  <div className="flex justify-between text-neutral-400">
                    <span>Velas Alvo (&gt;= {config.lowCandleThreshold.toFixed(2)}x):</span>
                    <span className="text-emerald-400">{recentRounds.filter(r => r.multiplier >= config.lowCandleThreshold).length} decolagens</span>
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>

      </main>

      {/* Footer copyright */}
      <footer className="border-t border-neutral-900 bg-neutral-950 py-8 text-center text-xs text-neutral-600 font-mono">
        <p>© 2026 AVIATOR SIGNALS INTEL GATEWAY • LICENCIADO SOB APACHE-2.0</p>
        <p className="mt-1">CONECTOR DE BANCOS AUTÔNOMO VIRTUALIZADO</p>
      </footer>

    </div>
  );
}
