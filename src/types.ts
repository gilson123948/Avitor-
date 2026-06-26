/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Signal {
  id: string;
  jogo: string;
  padrao: string;
  entrada: string;
  saida_sugerida: string;
  criado_em: string;
  status: 'PENDING' | 'GREEN' | 'RED';
  multiplier_reached?: number;
}

export interface GameRound {
  id: string;
  multiplier: number;
  timestamp: string;
}

export interface AppConfig {
  supabaseUrl: string;
  supabaseKey: string;
  consecutiveLowCandles: number;
  lowCandleThreshold: number;
  targetMinMultiplier: number;
  targetMaxMultiplier: number;
  useRealSupabase: boolean;
}

export interface ScraperLog {
  id: string;
  timestamp: string;
  type: 'info' | 'success' | 'warn' | 'error' | 'round';
  message: string;
}
