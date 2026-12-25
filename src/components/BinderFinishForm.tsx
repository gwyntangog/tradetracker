import { saveBinderCardFinish } from "@/app/actions/binder";
import { finishLabel, type CardFinish } from "@/lib/card-finish";

export function BinderFinishForm({
  binderId,
  finishes,
  currentFinish,
}: {
  binderId: string;
  finishes: CardFinish[];
  currentFinish?: string | null;
}) {
  if (finishes.length === 0) return null;

  return (
    <form className="stack" action={saveBinderCardFinish}>
      <input type="hidden" name="binderId" value={binderId} />
      <p className="muted">
        {currentFinish
          ? "Change the finish if this copy is different."
          : "This card was saved before finishes were tracked. Choose Normal or Reverse Holofoil if you know it."}
      </p>
      <div className="tabs">
        {finishes.map((finish) => (
          <button
            key={finish}
            className={currentFinish === finish ? "btn solid" : "btn"}
            type="submit"
            name="finish"
            value={finish}
          >
            {finishLabel(finish)}
          </button>
        ))}
      </div>
    </form>
  );
}
