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
};

export type DashboardResponse = {
  date: string;
  isWorkoutDay: boolean;
  goals: { calorieGoal: number; proteinGoal: number };
  totals: { caloriesEaten: number; proteinEaten: number };
  entries: Array<{
    id: string;
    grams: number;
    product: {
      id: string;
      name: string;
      caloriesPer100g: number;
      proteinPer100g: number;
    };
  }>;
};

export type ProgressResponse = {
  userId: string;
  range: { startDate: string; endDate: string };
  days: Array<{
    date: string;
    isWorkoutDay: boolean;
    caloriesEaten: number;
    proteinEaten: number;
  }>;
  totals: {
    calories: number;
    protein: number;
    averageCalories: number;
    averageProtein: number;
  };
};
