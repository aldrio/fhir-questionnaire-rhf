import type { Lens } from "@hookform/lenses";
import type { SimpleQuestionnaireResponseItem } from "../utils/simple-types";
import { stubQuestionnaireResponseItem } from "../utils/structure";
import { QuestionnaireNestedItems } from "../nested-items";
import type { QuestionnaireItem } from "@medplum/fhirtypes";

interface QuestionnaireGroupItemProps {
  item: QuestionnaireItem;
  responses: {
    index: number;
    id: string;
    lens: Lens<SimpleQuestionnaireResponseItem>;
  }[];
  append: (value: SimpleQuestionnaireResponseItem) => void;
  remove: (index: number | number[]) => void;
}

export function QuestionnaireGroupItem({
  item,
  responses,
  append,
  remove,
}: QuestionnaireGroupItemProps) {
  if (item.type !== "group") {
    throw new Error("QuestionnaireItemGroup can only be used with group items");
  }

  return (
    <>
      {responses.map(({ id, lens, index }) => (
        <fieldset key={id}>
          <legend className="flex flex-row gap-2 items-baseline">
            {item.text ?? item.linkId}
            {item.repeats && (
              <button
                type="button"
                onClick={() => {
                  remove(index);
                }}
                disabled={responses.length <= 1}
              >
                X
              </button>
            )}
          </legend>
          <QuestionnaireNestedItems definition={item} response={lens.cast()} />
        </fieldset>
      ))}
      {item.repeats && (
        <button
          type="button"
          onClick={() => {
            append(stubQuestionnaireResponseItem(item));
          }}
        >
          Add another {item.text}
        </button>
      )}
    </>
  );
}
