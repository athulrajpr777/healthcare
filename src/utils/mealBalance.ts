export interface MacroBreakdownRatios {
  proteinG: number;
  carbsG: number;
  fatG: number;
  totalG: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}

export interface MealBalanceTip {
  headline: string;
  suggestion: string;
  estimatedShift: string;
  walkMinutes: number;
  targetCurve: 'Low' | 'Steadier';
}

export function parseMacroGrams(value?: string | number): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
  }
  if (!value) return 0;
  const match = String(value).match(/[\d.]+/);
  if (!match) return 0;
  const num = Number(match[0]);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

export function computeMacroRatios(
  protein?: string | number,
  carbs?: string | number,
  fat?: string | number
): MacroBreakdownRatios {
  const proteinG = parseMacroGrams(protein);
  const carbsG = parseMacroGrams(carbs);
  const fatG = parseMacroGrams(fat);
  const totalG = proteinG + carbsG + fatG;

  if (totalG <= 0) {
    return {
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      totalG: 0,
      proteinPct: 34,
      carbsPct: 33,
      fatPct: 33,
    };
  }

  const proteinPct = Math.round((proteinG / totalG) * 100);
  const carbsPct = Math.round((carbsG / totalG) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);

  return {
    proteinG,
    carbsG,
    fatG,
    totalG,
    proteinPct,
    carbsPct,
    fatPct,
  };
}

export function getMealBalanceTip(meal: {
  name: string;
  sugarSpikeLevel?: string;
  glycemicIndex?: number;
  carbs?: string;
  protein?: string;
  fat?: string;
  bad?: string;
}): MealBalanceTip {
  const nameLower = (meal.name || '').toLowerCase();
  const badLower = (meal.bad || '').toLowerCase();
  const spikeLower = (meal.sugarSpikeLevel || '').toLowerCase();
  const carbsG = parseMacroGrams(meal.carbs);
  const proteinG = parseMacroGrams(meal.protein);
  const fatG = parseMacroGrams(meal.fat);
  const gi = Number(meal.glycemicIndex) || 0;

  const isSweetOrSugary =
    /sugar|sweet|cake|pastry|croissant|donut|soda|juice|dessert|cookie|ice cream|syrup|honey|frappuccino|candy|chocolate/.test(
      `${nameLower} ${badLower}`
    );
  const isFriedOrHeavyFat =
    /fried|crispy|fries|tempura|pakora|samosa|butter|cream|saturated|greasy|burger|pizza/.test(
      `${nameLower} ${badLower}`
    ) || fatG >= 28;
  const isRefinedCarb =
    /white rice|bread|pasta|noodle|bagel|muffin|tortilla|refined|flour|pancake|waffle|cereal/.test(
      `${nameLower} ${badLower}`
    ) || carbsG >= 45;

  const isHighSpike = spikeLower.includes('high') || gi >= 65;
  const isMediumSpike = spikeLower.includes('medium') || (gi >= 45 && gi < 65);

  if (isHighSpike || isSweetOrSugary) {
    return {
      headline: 'Pair with fiber + 12–15 min post-meal walk',
      suggestion: isSweetOrSugary
        ? 'Eat a small handful of almonds, chia yogurt, or leafy greens beforehand, and take a 15-minute brisk walk within 20 minutes of finishing.'
        : 'Add a side of non-starchy greens or vinegar-dressed cucumber salad, plus a 15-minute walk to engage muscle glucose uptake.',
      estimatedShift:
        'Non-medical estimate: pairing fiber/protein and walking may soften post-meal glucose rise by ~20–30%.',
      walkMinutes: 15,
      targetCurve: 'Steadier',
    };
  }

  if (isFriedOrHeavyFat) {
    return {
      headline: 'Add bitter/citrus greens + 12 min light walk',
      suggestion:
        'Balance richer fats with lemon-dressed arugula, steamed broccoli, or herbal tea to aid digestion and support a smoother late energy curve.',
      estimatedShift:
        'Non-medical estimate: fiber and light movement help blunt delayed post-meal sluggishness and steady energy by ~15–20%.',
      walkMinutes: 12,
      targetCurve: 'Steadier',
    };
  }

  if (isMediumSpike || isRefinedCarb || (carbsG > proteinG * 1.8 && carbsG >= 30)) {
    return {
      headline: 'Add lean protein/seeds + 10 min stroll',
      suggestion:
        'Pair with a boiled egg, Greek yogurt, or hemp/pumpkin seeds and follow with a relaxed 10-minute walk to buffer starch digestion.',
      estimatedShift:
        'Non-medical estimate: buffering carbs with protein and movement may smooth peak blood sugar curve by ~15–25%.',
      walkMinutes: 10,
      targetCurve: 'Low',
    };
  }

  return {
    headline: 'Well-balanced meal · optional 8 min stroll',
    suggestion:
      'Protein, fiber, and healthy fats are already well-proportioned. Stay hydrated with water or unsweetened green tea after eating.',
    estimatedShift:
      'Non-medical estimate: helps sustain steady baseline energy and minimizes post-meal glucose variability.',
    walkMinutes: 8,
    targetCurve: 'Low',
  };
}
