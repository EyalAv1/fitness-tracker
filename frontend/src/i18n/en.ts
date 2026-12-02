/** English strings. Keys are grouped by screen; `{name}` placeholders are filled by t(). */
const en = {
  // App shell
  "app.name": "Fitness Tracker",
  "nav.today": "Today",
  "nav.log": "Log food",
  "nav.progress": "Progress",
  "nav.profile": "Profile",
  "nav.scan": "Scan barcode",
  "nav.signOut": "Sign out",
  "nav.main": "Main",
  "lang.label": "Language",

  // Common
  "common.loading": "Loading",
  "common.save": "Save",
  "common.saving": "Saving...",
  "common.cancel": "Cancel",
  "common.close": "Close",
  "common.edit": "Edit",
  "common.delete": "Delete",
  "common.undo": "Undo",
  "common.optional": "optional",
  "common.kcal": "kcal",
  "common.g": "g",
  "common.gProtein": "g protein",
  "common.calories": "Calories",
  "common.protein": "Protein",
  "common.grams": "Grams",
  "common.today": "Today",
  "common.yesterday": "Yesterday",
  "common.tomorrow": "Tomorrow",
  "common.previousDay": "Previous day",
  "common.nextDay": "Next day",
  "common.backToToday": "Back to today",

  // Goals
  "goal.GET_IN_SHAPE": "Get in shape",
  "goal.GET_IN_SHAPE.hint": "Lean out, feel lighter",
  "goal.GAIN_MUSCLE": "Gain muscle",
  "goal.GAIN_MUSCLE.hint": "Build size and strength",
  "goal.BOTH": "Both",
  "goal.BOTH.hint": "Recomp: lose fat, add muscle",
  "goal.label": "Goal",

  // Auth
  "auth.login.headline": "Close your rings every day.",
  "auth.login.intro":
    "Track calories and protein against goals built from your body and your training.",
  "auth.login.title": "Sign in",
  "auth.login.subtitle": "Welcome back. Pick up where you left off.",
  "auth.login.submit": "Sign in",
  "auth.login.submitting": "Signing in...",
  "auth.login.failed": "Sign-in failed. Check your email and password.",
  "auth.login.newHere": "New here?",
  "auth.login.createAccount": "Create an account",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.register.headline": "Build the habit, one day at a time.",
  "auth.register.intro":
    "Set your goal once. We'll turn it into daily calorie and protein targets.",
  "auth.register.title": "Create account",
  "auth.register.subtitle": "Takes about a minute.",
  "auth.register.account": "Your account",
  "auth.register.goal": "Your goal",
  "auth.register.body": "Your body",
  "auth.register.submit": "Create account",
  "auth.register.submitting": "Creating account...",
  "auth.register.failed": "Registration failed",
  "auth.register.haveAccount": "Already have an account?",
  "auth.register.signIn": "Sign in",

  // Body fields
  "body.name": "Name",
  "body.age": "Age",
  "body.gender": "Gender",
  "body.gender.MALE": "Male",
  "body.gender.FEMALE": "Female",
  "body.gender.OTHER": "Other",
  "body.weight": "Weight (kg)",
  "body.height": "Height (cm)",
  "body.autoCalculate": "Calculate my daily goals from these numbers",
  "body.calorieGoal": "Daily calorie goal (kcal)",
  "body.proteinGoal": "Daily protein goal (g)",
};

export type TranslationKey = keyof typeof en;
export default en;
