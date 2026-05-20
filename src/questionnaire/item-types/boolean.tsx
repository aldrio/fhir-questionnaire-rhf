import type { Lens } from "@hookform/lenses";
import type {
  SimpleQuestionnaireResponseItem,
  SimpleQuestionnaireResponseItemAnswer,
} from "../utils/simple-types";
import type { QuestionnaireItem } from "@medplum/fhirtypes";
import { GenericRepeatableAnswer } from "../generic-repeatable-item";
import { useController } from "react-hook-form";

interface QuestionnaireBooleanItemProps {
  item: QuestionnaireItem;
  responseItemLens: Lens<SimpleQuestionnaireResponseItem>;
}

export function QuestionnaireBooleanItem({
  item,
  responseItemLens,
}: QuestionnaireBooleanItemProps) {
  return (
    <GenericRepeatableAnswer
      item={item}
      responseItemLens={responseItemLens}
      AnswerInput={QuestionnaireBooleanItemAnswer}
    />
  );
}

interface QuestionnaireBooleanItemAnswerProps {
  item: QuestionnaireItem;
  responseItemAnswerLens: Lens<SimpleQuestionnaireResponseItemAnswer>;
}

function QuestionnaireBooleanItemAnswer({
  item,
  responseItemAnswerLens,
}: QuestionnaireBooleanItemAnswerProps) {
  const valueBooleanLens = responseItemAnswerLens.focus("valueBoolean");
  const { field } = useController({
    ...valueBooleanLens.interop(),
    rules: { required: item.required ? "This field is required" : false },
  });

  return (
    <input
      type="checkbox"
      checked={field.value ?? false}
      onChange={(e) => field.onChange(e.target.checked)}
      onBlur={field.onBlur}
      ref={field.ref}
    />
  );
}
