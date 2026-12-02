export type User = {
  id: string;
  email: string;
  name?: string;
  progressGoal: "GET_IN_SHAPE" | "GAIN_MUSCLE" | "BOTH";
  weightKg: number;
  heightCm: number;
  age: number;
  gender: string;
  autoCalculate: boolean;
  customCalorieGoal?: number;
  customProteinGoal?: number;
  workoutDays?: number[];
  adaptiveGoals?: boolean;
  adaptiveTdee?: number | null;
};

export type LogEntry = {
  id: string;
  grams: number;
  createdAt?: string;
  mealSlot?: string | null;
  type?: "meal" | "ingredient" | "barcodeProduct";
  calories?: number;
  protein?: number;
  product: {
    id: string;
    name: string;
    nameHe?: string | null;
    caloriesPer100g: number;
    proteinPer100g: number;
    unitName?: string | null;
    gramsPerUnit?: number | null;
  };
};

export type RecentFood = {
  key: string;
  kind: "ingredient" | "barcodeProduct" | "meal";
  id: string;
  name: string;
  nameHe?: string | null;
  lastGrams: number;
  lastUsed: string;
  count: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  unitName?: string | null;
  gramsPerUnit?: number | null;
  servingName?: string | null;
  servingWeightGrams?: number | null;
};

export type RecentFoodsResponse = { recent: RecentFood[]; frequent: RecentFood[] };

export type WeightEntry = { id: string; date: string; weightKg: number };

export type WeightInsights = {
  ready: boolean;
  adaptiveGoals: boolean;
  adaptiveTdee: number | null;
  formulaTdee: number;
  averageIntake: number;
  weightChangeKgPerWeek: number;
  loggedDays: number;
  weighIns: number;
  weighInSpanDays: number;
  requirements: { loggedDays: number; weighInSpanDays: number; windowDays: number };
};

export type DashboardResponse = {
  date: string;
  isWorkoutDay: boolean;
  goals: {
    calorieGoal: number;
    proteinGoal: number;
    source?: "custom" | "formula" | "adaptive";
  };
  totals: { caloriesEaten: number; proteinEaten: number };
  entries: LogEntry[];
};

export type ProgressResponse = {
  userId: string;
  range: { startDate: string; endDate: string };
  days: Array<{
    date: string;
    isWorkoutDay: boolean;
    caloriesEaten: number;
    proteinEaten: number;
    calorieGoal: number;
    proteinGoal: number;
    logged: boolean;
    proteinHit: boolean;
    caloriesOnTarget: boolean;
    ringsClosed: boolean;
  }>;
  totals: {
    calories: number;
    protein: number;
    averageCalories: number;
    averageProtein: number;
  };
};
