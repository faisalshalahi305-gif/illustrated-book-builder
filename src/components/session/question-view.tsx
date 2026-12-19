import { Check, X } from "lucide-react";
import { MathText } from "@/components/math-text";
import type { ItemRow } from "@/lib/data";
import { cn } from "@/lib/utils";

const LETTERS = ["أ", "ب", "ج", "د"];

/**
 * A question with its four choices in this attempt's shuffled order.
 * `reveal` shows the right answer and the user's pick; otherwise it is answerable.
 */
export function QuestionView({
  item,
  selected,
  onSelect,
  reveal = false,
}: {
  item: ItemRow;
  selected: number | null; // position on screen
  onSelect?: (pos: number) => void;
  reveal?: boolean;
}) {
  const q = item.question;
  return (
    <div className="space-y-4">
      <div className="text-lg font-medium">
        <MathText text={q.stem} />
      </div>
      {q.image_url && (
        <img src={q.image_url} alt="رسم السؤال" className="mx-auto max-h-64 rounded-xl border bg-card" />
      )}
      <div className="grid gap-2.5" role="radiogroup" aria-label="الخيارات">
        {item.choice_order.map((original, pos) => {
          const isPicked = selected === pos;
          const isRight = original === q.correct_index;
          return (
            <button
              key={pos}
              type="button"
              role="radio"
              aria-checked={isPicked}
              disabled={reveal}
              onClick={() => onSelect?.(pos)}
              className={cn(
                "flex min-h-14 items-center gap-3 rounded-xl border-2 bg-card px-4 py-3 text-start transition-colors",
                !reveal && "cursor-pointer hover:border-primary/50",
                !reveal && isPicked && "border-primary bg-accent",
                reveal && isRight && "border-success bg-success-soft",
                reveal && isPicked && !isRight && "border-destructive bg-danger-soft",
              )}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold">
                {LETTERS[pos]}
              </span>
              <span className="min-w-0 flex-1">
                <MathText text={q.choices[original] ?? ""} />
              </span>
              {reveal && isRight && <Check className="size-5 shrink-0 text-success" aria-label="الإجابة الصحيحة" />}
              {reveal && isPicked && !isRight && <X className="size-5 shrink-0 text-destructive" aria-label="إجابتك" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Screen position of the choice the user picked in this attempt, if any. */
export function pickedPosition(item: ItemRow): number | null {
  if (item.selected_index === null) return null;
  const pos = item.choice_order.indexOf(item.selected_index);
  return pos === -1 ? null : pos;
}
