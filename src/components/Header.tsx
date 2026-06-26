/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Plane, Database, ShieldAlert, Cpu, Activity } from 'lucide-react';
import { AppConfig } from '../types';

interface HeaderProps {
  config: AppConfig;
  supabaseConnected: boolean;
  systemStatus: 'online' | 'error' | 'syncing';
  signalCount: number;
  winRate: number;
}

export default function Header({
  config,
  supabaseConnected,
  systemStatus,
  signalCount,
  winRate,
}: HeaderProps) {
  return (
    <header id="app-header" className="border-b border-neutral-800 bg-neutral-900/80 backdrop-blur-md px-6 py-4 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Title and Identity */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-rose-600 to-red-500 flex items-center justify-center shadow-lg shadow-rose-500/10 animate-pulse">
            <Plane className="h-5 w-5 text-white transform -rotate-45" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold font-sans tracking-tight text-white">
                Aviator Signals Intelligence
              </h1>
              <span className="text-[10px] uppercase font-mono bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/30">
                PRO v2.4
              </span>
            </div>
            <p className="text-xs text-neutral-400">
              Análise probabilística de velas & gateway de automação Supabase
            </p>
          </div>
        </div>

        {/* Real-time Status Badges */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* System status */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-mono text-neutral-300">
            <Activity className={`h-3.5 w-3.5 ${
              systemStatus === 'online' ? 'text-emerald-500 animate-pulse' : 
              systemStatus === 'syncing' ? 'text-amber-500 animate-spin' : 'text-rose-500'
            }`} />
            <span>SISTEMA:</span>
            <span className={
              systemStatus === 'online' ? 'text-emerald-400' : 
              systemStatus === 'syncing' ? 'text-amber-400' : 'text-rose-400'
            }>
              {systemStatus === 'online' ? 'ATIVO' : systemStatus === 'syncing' ? 'SINCRO' : 'FALHA'}
            </span>
          </div>

          {/* Database connection */}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-950 border text-xs font-mono transition-colors duration-300 ${
            config.useRealSupabase
              ? supabaseConnected
                ? 'border-emerald-900/30 text-emerald-400 bg-emerald-950/20'
                : 'border-rose-900/30 text-rose-400 bg-rose-950/20'
              : 'border-neutral-800 text-neutral-400'
          }`}>
            <Database className="h-3.5 w-3.5" />
            <span>SUPABASE:</span>
            <span>
              {!config.useRealSupabase 
                ? 'SIMULADO' 
                : supabaseConnected 
                  ? 'CONECTADO' 
                  : 'ERRO CONEXÃO'}
            </span>
          </div>

          {/* Win Rate Quick Display */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-mono">
            <Cpu className="h-3.5 w-3.5 text-rose-500" />
            <span>ASSERTIVIDADE:</span>
            <span className="text-white font-bold">
              {signalCount > 0 ? `${winRate.toFixed(1)}%` : '---'}
            </span>
          </div>
          
        </div>
        
      </div>
    </header>
  );
}
