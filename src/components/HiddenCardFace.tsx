import { CardFace } from "@/components/CardFace";

export function HiddenCardFace({
  name,
  image,
  hidden,
}: {
  name: string;
  image?: string | null;
  hidden?: boolean;
}) {
  return (
    <div className={hidden ? "card-hidden" : undefined}>
      <CardFace name={name} image={image} />
      {hidden ? <span className="card-hidden-label">Hidden</span> : null}
    </div>
  );
}
