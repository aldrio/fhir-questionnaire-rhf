import type { QuestionnaireItem } from "@medplum/fhirtypes";

interface QuestionnaireDisplayItemProps {
  item: QuestionnaireItem;
}

export function QuestionnaireItemDisplay({
  item,
}: QuestionnaireDisplayItemProps) {
  if (item.type !== "display") {
    throw new Error(
      "QuestionnaireDisplayItem can only be used with display items"
    );
  }

  return (
    <div className="text-lg font-bold">
      <h2>{item.text}</h2>
    </div>
  );
}
