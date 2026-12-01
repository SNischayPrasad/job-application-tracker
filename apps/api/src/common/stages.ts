import { Stage } from '@prisma/client';

export const STAGES: Stage[] = ['SAVED', 'APPLIED', 'OA', 'SCREEN', 'TECH', 'HM', 'OFFER', 'REJECT', 'WITHDRAWN', 'ACCEPTED'];

/** Pipeline order used for funnel math — terminal outcomes excluded. */
export const FUNNEL: Stage[] = ['APPLIED', 'OA', 'SCREEN', 'TECH', 'HM', 'OFFER', 'ACCEPTED'];

export function stageRank(s: Stage): number {
  const i = FUNNEL.indexOf(s);
  return i;
}

export function isStage(s: string): s is Stage {
  return (STAGES as string[]).includes(s);
}
