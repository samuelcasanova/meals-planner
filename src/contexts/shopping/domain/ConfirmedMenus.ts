export interface ConfirmedMenu {
  week: string;
  slots: readonly { date: string; mealId: string | null }[];
}

export interface ConfirmedMenus {
  list(): Promise<ConfirmedMenu[]>;
}
