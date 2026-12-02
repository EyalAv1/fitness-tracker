const goals = [
  {
    value: "GET_IN_SHAPE",
    label: "Get in shape",
    hint: "Lean out, feel lighter",
  },
  {
    value: "GAIN_MUSCLE",
    label: "Gain muscle",
    hint: "Build size and strength",
  },
  { value: "BOTH", label: "Both", hint: "Recomp: lose fat, add muscle" },
];

export default function GoalPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (goal: string) => void;
}) {
  return (
    <div className="goal-options" role="group" aria-label="Goal">
      {goals.map((goal) => (
        <button
          key={goal.value}
          type="button"
          className="goal-option"
          aria-pressed={value === goal.value}
          onClick={() => onChange(goal.value)}
        >
          {goal.label}
          <small>{goal.hint}</small>
        </button>
      ))}
    </div>
  );
}
