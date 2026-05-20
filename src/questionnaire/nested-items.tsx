import { type SimpleQuestionnaireResponseItem } from "./utils/simple-types";
import { useFieldArray } from "react-hook-form";
import { type Lens } from "@hookform/lenses";
import { QuestionnaireItemDisplay } from "./item-types/display";
import { QuestionnaireTextItem } from "./item-types/text";
import { QuestionnaireGroupItem } from "./item-types/group";
import type { Questionnaire, QuestionnaireItem } from "@medplum/fhirtypes";
import { QuestionnaireDateTimeItem } from "./item-types/dateTime";
import { QuestionnaireBooleanItem } from "./item-types/boolean";
import { match } from "ts-pattern";
import { useEnableWhenSubscription } from "./enable-when/enable-when-subscription";

interface QuestionnaireNestedItemProps {
  /**
   * The questionnaire item or questionnaire definition.
   */
  definition: QuestionnaireItem | Questionnaire;
  /**
   * Lens to a response containing nested items, in practice this will be a
   * QuestionnaireResponseItem or a QuestionnaireResponseAnswer.
   */
  response: Lens<{ item?: SimpleQuestionnaireResponseItem[] | undefined }>;
}

/**
 * Renders a nested set of questionnaire items
 */
export function QuestionnaireNestedItems({
  definition,
  response,
}: QuestionnaireNestedItemProps) {
  const nestedDefinitions = definition.item;
  const nestedResponses = response.focus("item").defined();
  const { fields, append, remove } = useFieldArray(nestedResponses.interop());

  // Subscribe to form changes and handle enableWhen logic
  useEnableWhenSubscription(
    response.interop().name,
    nestedDefinitions,
    fields,
    append,
    remove,
  );

  // Collect a rendering of each nested response
  const renderedNestedResponses = nestedDefinitions?.map((nestedDefinition) => {
    // There may be more than one linkId represented in the nested responses, we want
    // to group them by linkId here to render them together
    const relevantResponses = nestedResponses
      .map(fields, (value, lens, index) => ({
        linkId: value.linkId,
        id: value.id,
        index,
        lens,
      }))
      .filter(({ linkId }) => linkId === nestedDefinition.linkId);

    if (relevantResponses.length === 0) {
      return null;
    }

    // NOTE: this is not form validation, this is just a sanity check for rendering logic
    if (nestedDefinition.type !== "group" && relevantResponses.length > 1) {
      throw new Error(
        `Multiple item level responses found for non-group item ${nestedDefinition.linkId}`,
      );
    }
    if (!nestedDefinition.repeats && relevantResponses.length > 1) {
      throw new Error(
        `Multiple item level responses found for non-repeating group item ${nestedDefinition.linkId}`,
      );
    }

    // Map the questionnaire item type to the appropriate component
    const QuestionnaireItem = match(nestedDefinition.type)
      .with("group", () => QuestionnaireGroupItem)
      .with("display", () => QuestionnaireItemDisplay)
      .with("text", "string", () => QuestionnaireTextItem)
      .with("dateTime", () => QuestionnaireDateTimeItem)
      .with("boolean", () => QuestionnaireBooleanItem)
      .otherwise(() => null);

    if (QuestionnaireItem === null) {
      console.error(
        `Unsupported item type: ${nestedDefinition.type}. Defaulting to an error placeholder. Responses will be incomplete and may create an invalid QuestionnaireResponse.`,
      );
      return (
        <p key={nestedDefinition.linkId}>
          Unsupported item type: {nestedDefinition.type}
        </p>
      );
    }

    return (
      <QuestionnaireItem
        key={nestedDefinition.linkId}
        item={nestedDefinition}
        responseItemLens={relevantResponses[0].lens}
        // Relevant to groups only
        responses={relevantResponses}
        append={append}
        remove={remove}
      />
    );
  });

  if (!renderedNestedResponses) {
    return null;
  }

  return <div className="flex flex-col gap-4">{renderedNestedResponses}</div>;
}
