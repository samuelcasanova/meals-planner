import { describe, expect, it } from 'vitest';
import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekNeeds } from './WeekNeeds.ts';

const monday = '2026-12-14';
const thursday = '2026-12-17';
const saturday = '2026-12-19';

const lentejas = MealId.from('lentejas');
const tortilla = MealId.from('tortilla');
const chorizo = IngredientId.from('chorizo');
const huevos = IngredientId.from('huevos');

const ingredients = new Map([
  [lentejas.value, [chorizo]],
  [tortilla.value, [huevos]],
]);
const ingredientsOf = (mealId: MealId) => ingredients.get(mealId.value) ?? [];

const nothingRecorded = WeekNeeds.from({ week: monday, meals: [] });

describe('WeekNeeds', () => {
  it('records the ingredients of each meal as pending', () => {
    const needs = nothingRecorded.reconcile({
      slots: [
        { date: thursday, mealId: lentejas },
        { date: saturday, mealId: tortilla },
      ],
      ingredientsOf,
      today: monday,
    });

    expect(needs.meals).toEqual([
      { mealId: lentejas, ingredientIds: [chorizo], cleared: false },
      { mealId: tortilla, ingredientIds: [huevos], cleared: false },
    ]);
  });

  it('records a meal of today, but none of a day gone by', () => {
    const needs = nothingRecorded.reconcile({
      slots: [
        { date: monday, mealId: lentejas },
        { date: thursday, mealId: tortilla },
      ],
      ingredientsOf,
      today: thursday,
    });

    expect(needs.meals.map(({ mealId }) => mealId)).toEqual([tortilla]);
  });

  it('keeps the ingredients a meal was recorded with', () => {
    const slots = [{ date: thursday, mealId: lentejas }];
    const recorded = nothingRecorded.reconcile({ slots, ingredientsOf, today: monday });

    const again = recorded.reconcile({ slots, ingredientsOf: () => [huevos], today: monday });

    expect(again.meals).toEqual([{ mealId: lentejas, ingredientIds: [chorizo], cleared: false }]);
  });

  it('changes nothing when repeated', () => {
    const menu = { slots: [{ date: thursday, mealId: lentejas }], ingredientsOf, today: monday };
    const recorded = nothingRecorded.reconcile(menu);

    expect(recorded.reconcile(menu)).toEqual(recorded);
  });

  it('drops a pending meal that left the menu', () => {
    const recorded = nothingRecorded.reconcile({
      slots: [{ date: thursday, mealId: lentejas }],
      ingredientsOf,
      today: monday,
    });

    const needs = recorded.reconcile({ slots: [{ date: thursday, mealId: tortilla }], ingredientsOf, today: monday });

    expect(needs.meals.map(({ mealId }) => mealId)).toEqual([tortilla]);
  });

  it('keeps a pending meal whose day has gone by', () => {
    const slots = [{ date: monday, mealId: lentejas }];
    const recorded = nothingRecorded.reconcile({ slots, ingredientsOf, today: monday });

    expect(recorded.reconcile({ slots, ingredientsOf, today: thursday })).toEqual(recorded);
  });

  it('keeps a cleared meal that left the menu, and does not record it again when put back', () => {
    const cleared = WeekNeeds.from({
      week: monday,
      meals: [{ mealId: lentejas.value, ingredientIds: [chorizo.value], cleared: true }],
    });

    const without = cleared.reconcile({ slots: [], ingredientsOf, today: monday });
    const putBack = without.reconcile({ slots: [{ date: saturday, mealId: lentejas }], ingredientsOf, today: monday });

    expect(without).toEqual(cleared);
    expect(putBack).toEqual(cleared);
  });

  it('records a meal without ingredients, so ingredients added later create no needs', () => {
    const slots = [{ date: thursday, mealId: lentejas }];
    const recorded = nothingRecorded.reconcile({ slots, ingredientsOf: () => [], today: monday });

    const again = recorded.reconcile({ slots, ingredientsOf, today: monday });

    expect(again.meals).toEqual([{ mealId: lentejas, ingredientIds: [], cleared: false }]);
  });

  it('records a meal held by two slots once', () => {
    const needs = nothingRecorded.reconcile({
      slots: [
        { date: thursday, mealId: lentejas },
        { date: saturday, mealId: lentejas },
      ],
      ingredientsOf,
      today: monday,
    });

    expect(needs.meals).toHaveLength(1);
  });

  it('marks every recorded meal as cleared', () => {
    const recorded = nothingRecorded.reconcile({
      slots: [
        { date: thursday, mealId: lentejas },
        { date: saturday, mealId: tortilla },
      ],
      ingredientsOf,
      today: monday,
    });

    const cleared = recorded.clear();

    expect(cleared.meals.map((meal) => meal.cleared)).toEqual([true, true]);
    expect(cleared.pendingMeals()).toEqual([]);
  });
});
