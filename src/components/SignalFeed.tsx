/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Bell, Flame, CheckCircle2, XCircle, RotateCcw, AlertCircle, HelpCircle } from 'lucide-react';
import { Signal } from '../types';

interface SignalFeedProps {
  signals: Signal[];
  onManualSignalTrigger: () => void;
  onClearSignals: () => void;
}

export default function SignalFeed({
  signals,
  onManualSignalTrigger,
  onClearSignals,
}: SignalFeedProps) {
  return (
    <div id="signal-feed-card" className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 flex flex-col h-full shadow-xl">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-800 pb-4 mb-5">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-rose-500 animate-bounce" />
          <div>
            <h2 className="text-base font-bold text-white font-sans">
              Terminal de Sinais Gerados
            </h2>
            <p className="text-xs text-neutral-400">
              Gateway de entradas probabilísticas em tempo real
            </p>
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={onManualSignalTrigger}
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-600 hover:bg-rose-500 text-white font-sans transition-colors tracking-wide uppercase"
            title="Dispara um sinal de teste manualmente"
          >
            Disparar Sinal
          </button>
          <button
            onClick={onClearSignals}
            className="p-2 rounded-lg bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            title="Limpar Histórico"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Signal List Feed */}
      <div className="flex-1 overflow-y-auto space-y-4 max-h-[420px] pr-1 scrollbar-thin scrollbar-thumb-neutral-800">
        {signals.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-12 w-12 rounded-full bg-neutral-950 flex items-center justify-center border border-neutral-800 mb-3">
              <Flame className="h-6 w-6 text-neutral-600" />
            </div>
            <h3 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider">Sem sinais ativos</h3>
            <p className="text-xs text-neutral-500 max-w-xs mt-1">
              O robô monitor está lendo o histórico. Quando 3 velas baixas seguidas ocorrerem, o sinal será disparado aqui.
            </p>
          </div>
        ) : (
          signals.map((signal) => {
            const isPending = signal.status === 'PENDING';
            const isGreen = signal.status === 'GREEN';
            const isRed = signal.status === 'RED';

            return (
              <div
                key={signal.id}
                className={`relative overflow-hidden rounded-xl border p-4 transition-all duration-300 shadow-md ${
                  isPending ? 'border-amber-500/30 bg-amber-950/5' :
                  isGreen ? 'border-emerald-500/30 bg-emerald-950/5' :
                  'border-rose-500/30 bg-rose-950/5'
                }`}
              >
                {/* Visual Accent Bar */}
                <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${
                  isPending ? 'bg-amber-500' :
                  isGreen ? 'bg-emerald-500' :
                  'bg-rose-500'
                }`} />

                {/* Signal Meta */}
                <div className="pl-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono uppercase bg-neutral-950 text-neutral-400 px-2.5 py-0.5 rounded-full border border-neutral-800">
                      ID: #{signal.id.substring(0, 6)}
                    </span>
                    <span className="text-[10px] font-mono text-neutral-400">
                      {signal.criado_em}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-white tracking-wide">
                        ENTRADA CONFIRMADA • {signal.jogo}
                      </h4>
                      <p className="text-xs text-neutral-400 mt-1 flex items-center gap-1.5">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500" />
                        Gatilho: <strong className="text-neutral-300 font-medium">{signal.padrao}</strong>
                      </p>
                    </div>

                    {/* Status Badge */}
                    <div className="flex flex-col items-end">
                      {isPending && (
                        <div className="flex items-center gap-1.5 bg-amber-950/50 border border-amber-900/40 text-amber-400 px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider font-mono uppercase animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                          AGUARDANDO
                        </div>
                      )}
                      {isGreen && (
                        <div className="flex items-center gap-1.5 bg-emerald-950/60 border border-emerald-900/30 text-emerald-400 px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider font-mono uppercase shadow-lg shadow-emerald-500/5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          GANHO • GREEN
                        </div>
                      )}
                      {isRed && (
                        <div className="flex items-center gap-1.5 bg-rose-950/60 border border-rose-900/30 text-rose-400 px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider font-mono uppercase">
                          <XCircle className="h-3.5 w-3.5 text-rose-400" />
                          PERDA • RED
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Operational Settings Grid */}
                  <div className="grid grid-cols-2 gap-3 mt-4 bg-neutral-950/40 p-3 rounded-lg border border-neutral-800/40">
                    <div>
                      <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-widest block">Momento de Entrada</span>
                      <span className="text-xs text-white font-medium font-sans block mt-0.5">{signal.entrada}</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-widest block">Saída / Alvo Sugerido</span>
                      <span className="text-xs text-rose-400 font-bold font-mono block mt-0.5">{signal.saida_sugerida}</span>
                    </div>
                  </div>

                  {/* Outcome report if finished */}
                  {!isPending && signal.multiplier_reached && (
                    <div className="mt-3 text-[10px] font-mono text-neutral-500 flex items-center justify-between">
                      <span>Resultado da rodada seguinte:</span>
                      <span className={isGreen ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                        {signal.multiplier_reached.toFixed(2)}x
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Signal Disclaimer */}
      <div className="mt-5 pt-4 border-t border-neutral-800 text-[10px] text-neutral-500 leading-relaxed font-sans">
        <span className="font-semibold text-rose-500 flex items-center gap-1 mb-1">
          <AlertCircle className="h-3 w-3" />
          Nota Importante sobre Risco
        </span>
        Os sinais são gerados através de regras estatísticas e probabilidade baseada em ciclos curtos. Gestão de banca rigorosa é recomendada ao operar de acordo com dados analíticos.
      </div>

    </div>
  );
}
