import type { Lens } from "@hookform/lenses";
import type { QuestionnaireItem } from "@medplum/fhirtypes";
import type {
  SimpleQuestionnaireResponseItem,
  SimpleQuestionnaireResponseItemAnswer,
} from "./utils/simple-types";
import type React from "react";
import { useFieldArray } from "react-hook-form";
import { stubQuestionnaireResponseItem } from "./utils/structure";
import { QuestionnaireNestedItems } from "./nested-items";

interface GenericRepeatableAnswerProps {
  item: QuestionnaireItem;
  responseItemLens: Lens<SimpleQuestionnaireResponseItem>;

  AnswerInput: React.ComponentType<{
    item: QuestionnaireItem;
    responseItemAnswerLens: Lens<SimpleQuestionnaireResponseItemAnswer>;
  }>;
}

export function GenericRepeatableAnswer({
  item,
  responseItemLens,
  AnswerInput,
}: GenericRepeatableAnswerProps) {
  const answersLens = responseItemLens.focus("answer").defined();
  const { fields, append, remove } = useFieldArray({
    ...answersLens.interop(),
  });

  return (
    <div className="flex flex-col gap-2">
      <label>{item.text ?? item.linkId}</label>
      {answersLens.map(fields, (value, answerLens, index) => (
        <div className="flex flex-col gap-2" key={value.id}>
          <div className="flex flex-row gap-1 items-baseline">
            <AnswerInput item={item} responseItemAnswerLens={answerLens} />
            {item.repeats && (
              <button
                type="button"
                onClick={() => remove(index)}
                disabled={fields.length <= 1}
              >
                X
              </button>
            )}
          </div>
          <QuestionnaireNestedItems definition={item} response={answerLens} />
        </div>
      ))}
      {item.repeats && (
        <button
          type="button"
          onClick={() => {
            append({
              item: item.item?.flatMap(stubQuestionnaireResponseItem),
            });
          }}
        >
          Add another answer
        </button>
      )}
    </div>
  );
}
