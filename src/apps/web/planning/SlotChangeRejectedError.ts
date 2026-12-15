import type { WeekMenuErrorCode } from '../../contracts/weekMenus.ts';

export class SlotChangeRejectedError extends Error {
  readonly code: WeekMenuErrorCode | undefined;

  constructor(code: WeekMenuErrorCode | undefined) {
    super(code ?? 'unknown');
    this.name = 'SlotChangeRejectedError';
    this.code = code;
  }
}
