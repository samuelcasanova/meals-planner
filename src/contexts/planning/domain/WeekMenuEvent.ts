export interface EventSlot {
  date: string;
  mealtime: string;
  mealId: string | null;
}

export interface WeekMenuEvent {
  type: 'MenuConfirmed' | 'ConfirmedMenuChanged';
  week: string;
  slots: EventSlot[];
}
