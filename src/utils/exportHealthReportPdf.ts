import { jsPDF } from 'jspdf';
import { MockFoodItem } from '../data/mockFoodDb';
import { MetabolicInsightsData } from '../components/AIMetabolicCoachCard';

export interface HealthReportParams {
  userName: string;
  userEmail: string;
  dailySteps: number;
  dailyStepGoal: number;
  dailyCalorieTarget: number;
  metabolicScore: number;
  savedFoods: MockFoodItem[];
  insights: MetabolicInsightsData | null;
}

export function exportHealthReportPdf(params: HealthReportParams): void {
  const {
    userName,
    userEmail,
    dailySteps,
    dailyStepGoal,
    dailyCalorieTarget,
    metabolicScore,
    savedFoods,
    insights,
  } = params;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const now = new Date();
  const dateIso = now.toISOString().slice(0, 10);
  const formattedDate = now.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const totalCalories = savedFoods.reduce((sum, f) => sum + (Number(f.calories) || 0), 0);
  const caloriesBurned = Math.round(dailySteps * 0.04);
  const netCalories = totalCalories - caloriesBurned;
  const distanceKm = (dailySteps * 0.00076).toFixed(2);
  const stepProgressPct = Math.min(100, Math.round((dailySteps / Math.max(1, dailyStepGoal)) * 100));

  // Header Banner
  doc.setFillColor(16, 185, 129); // Emerald 500
  doc.rect(0, 0, pageWidth, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(28, 46, 30);
  doc.text('GlycoLens Health', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('Personal Nutrition & Metabolic Health Report', margin, y + 6);
  doc.text(`${formattedDate} · ${formattedTime}`, pageWidth - margin, y + 6, { align: 'right' });

  y += 12;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // User Info & Targets Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(28, 46, 30);
  doc.text(userName || 'Health Member', margin + 5, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(userEmail || '', margin + 5, y + 13);

  doc.setTextColor(51, 65, 85);
  doc.text(
    `Daily Step Goal: ${dailyStepGoal.toLocaleString()} steps   |   Daily Calorie Target: ${dailyCalorieTarget.toLocaleString()} kcal`,
    margin + 5,
    y + 19.5
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(5, 150, 105);
  doc.text(`${metabolicScore}/100`, pageWidth - margin - 5, y + 11, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Metabolic Score', pageWidth - margin - 5, y + 16, { align: 'right' });

  y += 32;

  // Daily Summary Metrics (4 KPI tiles)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(28, 46, 30);
  doc.text('Daily Energy & Activity Summary', margin, y);
  y += 5;

  const colGap = 4;
  const colWidth = (contentWidth - colGap * 3) / 4;
  const kpis = [
    {
      label: 'Logged Intake',
      value: `${totalCalories} kcal`,
      sub: `Target ${dailyCalorieTarget} kcal`,
      fill: [255, 241, 242] as [number, number, number],
      accent: [225, 29, 72] as [number, number, number],
    },
    {
      label: 'Walking Burn',
      value: `-${caloriesBurned} kcal`,
      sub: `${distanceKm} km walked`,
      fill: [236, 253, 245] as [number, number, number],
      accent: [5, 150, 105] as [number, number, number],
    },
    {
      label: 'Net Balance',
      value: `${netCalories} kcal`,
      sub: `${savedFoods.length} meal(s) logged`,
      fill: [248, 250, 252] as [number, number, number],
      accent: [30, 41, 59] as [number, number, number],
    },
    {
      label: 'Steps Today',
      value: `${dailySteps.toLocaleString()}`,
      sub: `${stepProgressPct}% of goal`,
      fill: [236, 253, 245] as [number, number, number],
      accent: [16, 185, 129] as [number, number, number],
    },
  ];

  kpis.forEach((kpi, i) => {
    const x = margin + i * (colWidth + colGap);
    doc.setFillColor(...kpi.fill);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, colWidth, 21, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 3.5, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...kpi.accent);
    doc.text(kpi.value, x + 3.5, y + 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.sub, x + 3.5, y + 17.5);
  });

  y += 29;

  // AI Coaching Summary
  ensureSpace(38);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(28, 46, 30);
  doc.text('AI Metabolic Coaching Summary', margin, y);
  y += 5;

  const coachSummaryText = insights
    ? `${insights.statusLabel ? `${insights.statusLabel}: ` : ''}${insights.dailySummary || ''}`
    : `Logged ${savedFoods.length} meal(s) totaling ${totalCalories} kcal against your ${dailyCalorieTarget} kcal target, with ${dailySteps.toLocaleString()} steps burning ${caloriesBurned} kcal.`;

  const coachGlycemicText = insights?.glycemicAnalysis || '';
  const coachNextMeal = insights?.nextMealSuggestion || '';
  const coachWalk = insights
    ? `Recommended post-meal walk: ${insights.walkMinutesRecommended} min — ${insights.walkReason}`
    : 'Aim for a 10–15 minute post-meal walk to keep postprandial glucose steady.';

  const wrappedSummary = doc.splitTextToSize(coachSummaryText, contentWidth - 10);
  const wrappedGlycemic = coachGlycemicText
    ? doc.splitTextToSize(`Glycemic Note: ${coachGlycemicText}`, contentWidth - 10)
    : [];
  const wrappedNextMeal = coachNextMeal
    ? doc.splitTextToSize(`Next Meal Idea: ${coachNextMeal}`, contentWidth - 10)
    : [];
  const wrappedWalk = doc.splitTextToSize(coachWalk, contentWidth - 10);

  const totalCoachLines =
    wrappedSummary.length + wrappedGlycemic.length + wrappedNextMeal.length + wrappedWalk.length;
  const coachBoxHeight = Math.max(22, totalCoachLines * 4.5 + 10);
  ensureSpace(coachBoxHeight + 6);

  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(margin, y, contentWidth, coachBoxHeight, 2.5, 2.5, 'FD');

  let cy = y + 6.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(wrappedSummary, margin + 5, cy);
  cy += wrappedSummary.length * 4.5 + 1.5;

  if (wrappedGlycemic.length > 0) {
    doc.text(wrappedGlycemic, margin + 5, cy);
    cy += wrappedGlycemic.length * 4.5 + 1.5;
  }
  if (wrappedNextMeal.length > 0) {
    doc.text(wrappedNextMeal, margin + 5, cy);
    cy += wrappedNextMeal.length * 4.5 + 1.5;
  }
  doc.setTextColor(5, 120, 85);
  doc.text(wrappedWalk, margin + 5, cy);

  y += coachBoxHeight + 10;

  // Logged Meals & Nutrient Highlights
  ensureSpace(22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(28, 46, 30);
  doc.text(`Logged Meals & Nutrient Highlights (${savedFoods.length})`, margin, y);
  y += 6;

  if (savedFoods.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'No meals have been logged yet today. Use Meal & Nutrition Chat to analyze and save meals.',
      margin,
      y
    );
    y += 10;
  } else {
    savedFoods.forEach((meal, idx) => {
      const goodLines = doc.splitTextToSize(`Good: ${meal.good || 'Balanced nutrients'}`, contentWidth - 10);
      const badText = meal.bad && meal.bad !== 'None' ? meal.bad : 'None (Balanced profile)';
      const badLines = doc.splitTextToSize(`Caution: ${badText}`, contentWidth - 10);
      const cardHeight = 16 + (goodLines.length + badLines.length) * 4.2 + 4;

      ensureSpace(cardHeight + 4);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, contentWidth, cardHeight, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(28, 46, 30);
      doc.text(`${idx + 1}. ${meal.name}`, margin + 4.5, y + 6.5);

      const spikeTag = meal.sugarSpikeLevel ? `Sugar Spike: ${meal.sugarSpikeLevel} · ` : '';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(16, 185, 129);
      doc.text(`${meal.calories} kcal`, pageWidth - margin - 4.5, y + 6.5, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `${spikeTag}Protein ${meal.protein}  ·  Carbs ${meal.carbs}  ·  Fat ${meal.fat}  ·  Fiber ${meal.fiber || '4g'}`,
        margin + 4.5,
        y + 12
      );

      let my = y + 17;
      doc.setTextColor(5, 150, 105);
      doc.text(goodLines, margin + 4.5, my);
      my += goodLines.length * 4.2 + 1;

      doc.setTextColor(225, 29, 72);
      doc.text(badLines, margin + 4.5, my);

      y += cardHeight + 4;
    });
  }

  // Footer
  ensureSpace(12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Generated by GlycoLens Health', margin, pageHeight - 10);

  doc.save(`GlycoLens-Health-Report-${dateIso}.pdf`);
}
