import type { Projeto } from 'cor-cinema';

export const ETAPAS = ['planejado', 'gravado', 'finalizado'] as const;
export type Etapa = (typeof ETAPAS)[number];
export type Parecer = 'sim' | 'refazer';
export interface Situacao { etapa: Etapa; aprovado?: Parecer; take?: string; nota?: string }

const ehObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** A situação do plano. Sem nada marcado, um plano com takes comparados já conta como gravado. */
export function situacaoDe(p: Projeto, id: string): Situacao {
  const todas = p.extras?.producao, s = ehObj(todas) && Object.hasOwn(todas, id) && ehObj(todas[id]) ? (todas[id] as Record<string, unknown>) : {};
  const etapa = ETAPAS.includes(s.etapa as Etapa) ? (s.etapa as Etapa) : p.comparacoes.some((c) => c.plano === id) ? 'gravado' : 'planejado';
  return { etapa, aprovado: s.aprovado === 'sim' || s.aprovado === 'refazer' ? s.aprovado : undefined, take: typeof s.take === 'string' ? s.take : undefined, nota: typeof s.nota === 'string' ? s.nota.slice(0, 600) : undefined };
}

export function mudarSituacao(p: Projeto, id: string, m: Partial<Situacao>): Projeto {
  const todas = ehObj(p.extras?.producao) ? p.extras!.producao : {};
  return { ...p, extras: { ...p.extras, producao: { ...todas, [id]: { ...situacaoDe(p, id), ...m } } } };
}

export interface Resposta { titulo: string; quem: string; planos: Record<string, { aprovado?: Parecer; nota?: string }> }

/** As respostas de quem revisou, só com planos que existem neste projeto. */
export function aplicarResposta(p: Projeto, r: Resposta): { projeto: Projeto; planos: number } {
  let projeto = p, planos = 0;
  for (const pl of p.planos) {
    const x = Object.hasOwn(r.planos, pl.id) ? r.planos[pl.id] : null;
    if (!x) continue;
    const nota = [x.nota, r.quem && x.nota ? `(${r.quem})` : ''].filter(Boolean).join(' ');
    projeto = mudarSituacao(projeto, pl.id, { ...(x.aprovado ? { aprovado: x.aprovado } : {}), ...(nota ? { nota } : {}) });
    planos++;
  }
  return { projeto, planos };
}

export function lerResposta(v: unknown): Resposta | null {
  if (!ehObj(v) || !ehObj(v.planos)) return null;
  const planos: Resposta['planos'] = {};
  for (const [id, x] of Object.entries(v.planos).slice(0, 500)) if (ehObj(x)) planos[id] = { aprovado: x.aprovado === 'sim' || x.aprovado === 'refazer' ? x.aprovado : undefined, nota: typeof x.nota === 'string' ? x.nota.slice(0, 600) : undefined };
  return Object.keys(planos).length ? { titulo: String(v.titulo ?? '').slice(0, 120), quem: String(v.quem ?? '').slice(0, 60), planos } : null;
}
