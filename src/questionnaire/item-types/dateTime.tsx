import type { Lens } from "@hookform/lenses";
import type {
  SimpleQuestionnaireResponseItem,
  SimpleQuestionnaireResponseItemAnswer,
} from "../utils/simple-types";
import type { QuestionnaireItem } from "@medplum/fhirtypes";
import { GenericRepeatableAnswer } from "../generic-repeatable-item";
import { ErrorMessage } from "@hookform/error-message";

interface QuestionnaireDateTimeItemProps {
  item: QuestionnaireItem;
  responseItemLens: Lens<SimpleQuestionnaireResponseItem>;
}

export function QuestionnaireDateTimeItem({
  item,
  responseItemLens,
}: QuestionnaireDateTimeItemProps) {
  return (
    <GenericRepeatableAnswer
      item={item}
      responseItemLens={responseItemLens}
      AnswerInput={QuestionnaireDateTimeItemAnswer}
    />
  );
}

interface QuestionnaireDateTimeItemAnswerProps {
  item: QuestionnaireItem;
  responseItemAnswerLens: Lens<SimpleQuestionnaireResponseItemAnswer>;
}

function QuestionnaireDateTimeItemAnswer({
  item,
  responseItemAnswerLens,
}: QuestionnaireDateTimeItemAnswerProps) {
  const valueDateTimeLens = responseItemAnswerLens.focus("valueDateTime");
  return (
    <div className="flex flex-col gap-1 w-full">
      <input
        type="datetime-local"
        {...valueDateTimeLens.interop((ctrl, name) =>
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
        name={valueDateTimeLens.interop().name}
        render={({ message }) => (
          <span className="text-red-500">{message}</span>
        )}
      />
    </div>
  );
}
