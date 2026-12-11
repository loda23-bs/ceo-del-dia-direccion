import type { Imagen, Letra } from '../data/preguntas'

export interface PreguntaVista {
  pos: number
  idx: number
  id: string
  empresa: string
  tema: string
  caso: string
  pregunta: string
  opciones: Record<Letra, string>
  order: Letra[]
  imagen: Imagen
  cadena: null | { id: string; titulo: string; paso: number; total: number; decision: string; aviso?: string }
}

export interface Juego {
  id: string; status: 'lobby' | 'question' | 'reveal' | 'leaderboard' | 'final'; mode: 'individual' | 'equipos'
  q_pos: number; total: number; q_started_at: string | null; q_duration: number | null; paused_at: string | null
  paused_total: number; revealed_at: string | null; version: number
}
