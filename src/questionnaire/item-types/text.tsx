import type { Lens } from "@hookform/lenses";
import type {
  SimpleQuestionnaireResponseItem,
  SimpleQuestionnaireResponseItemAnswer,
} from "../utils/simple-types";
import type { QuestionnaireItem } from "@medplum/fhirtypes";
import { GenericRepeatableAnswer } from "../generic-repeatable-item";
import { ErrorMessage } from "@hookform/error-message";

interface QuestionnaireTextItemProps {
  item: QuestionnaireItem;
  responseItemLens: Lens<SimpleQuestionnaireResponseItem>;
}

export function QuestionnaireTextItem({
  item,
  responseItemLens,
}: QuestionnaireTextItemProps) {
  return (
    <GenericRepeatableAnswer
      item={item}
      responseItemLens={responseItemLens}
      AnswerInput={QuestionnaireTextItemAnswer}
    />
  );
}

interface QuestionnaireTextItemAnswerProps {
  item: QuestionnaireItem;
  responseItemAnswerLens: Lens<SimpleQuestionnaireResponseItemAnswer>;
}

function QuestionnaireTextItemAnswer({
  item,
  responseItemAnswerLens,
}: QuestionnaireTextItemAnswerProps) {
  const valueStringLens = responseItemAnswerLens.focus("valueString");
  return (
    <div className="flex flex-col gap-1 w-full">
      <input
        type="text"
        {...valueStringLens.interop((ctrl, name) =>
          ctrl.register(name, {
            value: undefined,
            required: item.required ? "This field is required" : false,
            setValueAs(value) {
              // Empty strings are not valid FHIR
              if (value.trim() === "") {
                return undefined;
              }
              return value;
            },
          })
        )}
      />
      <ErrorMessage
        name={valueStringLens.interop().name}
        render={({ message }) => (
          <span className="text-red-500">{message}</span>
        )}
      />
    </div>
  );
}
