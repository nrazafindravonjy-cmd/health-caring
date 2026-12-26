import type { WorkoutKind } from './logic';

// Quantités : protocole d’origine (voir README). Les kcal et protéines du Super Veggie, et les
// protéines de la patate douce, sont nos estimations à partir des ingrédients.
export const RECIPES = [
  {
    name: 'Super Veggie',
    kcal: 520,
    protein: 27,
    note: 'Valeurs estimées',
    ingredients:
      'Lentilles noires 45 g (sec), brocoli 250 g, chou-fleur 150 g, champignons shiitaké ou maitaké 50 g, 1 gousse d’ail, gingembre 3 g, 1 citron vert, cumin 1 c. à s., vinaigre de cidre 1 c. à s., graines de chanvre 1 c. à s., huile d’olive 1 c. à s. après cuisson.',
    saving: 'Prenez des lentilles vertes, des champignons de Paris et des légumes surgelés.',
  },
  {
    name: 'Patate douce farcie',
    kcal: 500,
    protein: 14,
    note: 'Protéines estimées',
    ingredients:
      'Patate douce 300 g (cuite), pois chiches 45 g (cuits), 12 tomates cerises, ½ avocat, 4 radis, coriandre, 1 piment jalapeño, 2 citrons verts, 1 citron, piment en poudre 1 c. à c., huile 1 c. à s.',
    saving: 'Cuisez les pois chiches secs vous-même et remplacez l’avocat par des graines de tournesol.',
  },
];

export const KINDS: Record<WorkoutKind, { label: string; min: number }> = {
  strength: { label: 'Force', min: 45 },
  zone2: { label: 'Zone 2', min: 30 },
  vigorous: { label: 'Intense', min: 15 },
  mobility: { label: 'Mobilité', min: 15 },
};

// Semaine type du guide d’exercice cité dans le README, index 0 = lundi.
export const PLAN: { title: string; time: string; body: string }[] = [
  { title: 'Force et cardio modéré', time: '60 min', body: 'Squats 3×10-15, pompes 3×8-12, rowing à un bras 3×10-12, marche du fermier 3×30 s, planche 3×20-30 s. Puis 25 min de cardio modéré.' },
  { title: 'Intervalles courts', time: '10 min', body: '8 × 20 s à fond, 20 s de repos (40 s si vous débutez). Finissez en cardio modéré.' },
  { title: 'Force, équilibre, mobilité', time: '60 min', body: 'Étirements dynamiques 10 min, force 30 min en mouvements polyarticulaires, yoga 15 min, étirements statiques 5 min.' },
  { title: 'Norvégien 4×4', time: '40 min', body: 'Échauffement 10 min, puis 4 × (4 min à 85-95 % de la FC max + 3 min faciles), retour au calme 5 min. Terminez 4 h avant le coucher.' },
  { title: 'Force', time: '45 à 60 min', body: 'Fentes 3×10, développé épaules 3×10, développé couché haltères 3×10, planche latérale 20-30 s par côté, montées sur marche 3×10 par jambe.' },
  { title: 'Jouer dehors', time: 'Libre', body: 'Randonnée, vélo, natation ou sport entre amis.' },
  { title: 'Récupération active', time: '35 à 50 min', body: 'Yoga doux ou étirements 20-30 min, puis méditation 15-20 min.' },
];
