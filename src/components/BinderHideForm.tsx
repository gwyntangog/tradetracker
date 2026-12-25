import { saveBinderCardHidden } from "@/app/actions/binder";

export function BinderHideForm({
  binderId,
  hidden,
}: {
  binderId: string;
  hidden: boolean;
}) {
  return (
    <form action={saveBinderCardHidden}>
      <input type="hidden" name="binderId" value={binderId} />
      <input type="hidden" name="hidden" value={hidden ? "0" : "1"} />
      <button className="btn" type="submit">
        {hidden ? "Show to others" : "Hide from others"}
      </button>
    </form>
  );
}
