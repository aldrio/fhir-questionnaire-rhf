import type {
  Questionnaire,
  QuestionnaireItem,
  QuestionnaireResponse,
  QuestionnaireResponseItem,
} from "@medplum/fhirtypes";
import {
  findEnableWhenQuestionAnswer,
  getPathToId,
  type ItemInstancePath,
} from "./path";
import { match } from "ts-pattern";
import { answerPassesEnableWhenCondition } from "./conditions";

/**
 * Checks if a questionnaire item is enabled based on its enableWhen rules and the given response.
 */
export function checkIsEnabled(
  response: QuestionnaireResponse,
  item: QuestionnaireItem,
  searchPath: ItemInstancePath,
): boolean {
  if (!item.enableWhen || item.enableWhen.length === 0) {
    return true;
  }

  function conditionMatches(
    condition: NonNullable<QuestionnaireItem["enableWhen"]>[number],
  ) {
    const answer = findEnableWhenQuestionAnswer(
      response,
      searchPath!,
      condition.question,
    );

    return answerPassesEnableWhenCondition(condition, answer);
  }

  return match(item.enableBehavior ?? "all")
    .with("all", () => item.enableWhen!.every(conditionMatches))
    .with("any", () => item.enableWhen!.some(conditionMatches))
    .exhaustive();
}

/**
 * Resolves enableWhen rules for a response. Returns a new response with disabled items removed.
 */
export function pruneEnableWhen(
  questionnaire: Questionnaire | QuestionnaireItem,
  response: QuestionnaireResponse,
): QuestionnaireResponse {
  function pruneItemInstance(
    item: QuestionnaireItem,
    itemResponse: QuestionnaireResponseItem,
  ) {
    const isEnabled = checkIsEnabled(
      response,
      item,
      getPathToId(response, itemResponse.id!)!,
    );

    if (!isEnabled) {
      return undefined;
    }

    const prunedItemInstance = { ...itemResponse };

    // Prune nested items if this is a group
    prunedItemInstance.item = prunedItemInstance.item
      ?.map((nestedItem) => {
        if (!item.item) {
          return undefined;
        }

        return pruneItemInstance(
          item.item.find((qItem) => qItem.linkId === nestedItem.linkId)!,
          nestedItem,
        );
      })
      .filter((v) => v !== undefined);

    if (prunedItemInstance.item?.length === 0) {
      prunedItemInstance.item = undefined;
    }

    // Prune nested ansewrs
    prunedItemInstance.answer = prunedItemInstance.answer
      ?.map((answer) => {
        const prunedAnswer = { ...answer };

        prunedAnswer.item = prunedAnswer.item
          ?.map((nestedItem) => {
            if (!item.item) {
              return undefined;
            }

            return pruneItemInstance(
              item.item!.find((qItem) => qItem.linkId === nestedItem.linkId)!,
              nestedItem,
            );
          })
          .filter((v) => v !== undefined);

        if (prunedAnswer.item?.length === 0) {
          prunedAnswer.item = undefined;
        }

        return prunedAnswer;
      })
      .filter((v) => v !== undefined);

    if (prunedItemInstance.answer?.length === 0) {
      prunedItemInstance.item = undefined;
    }

    return prunedItemInstance;
  }

  const prunedResponse = {
    ...response,
    item: response.item
      ?.map((itemInstance) => {
        const questionnaireItem = questionnaire.item?.find(
          (qItem) => qItem.linkId === itemInstance.linkId,
        );
        if (!questionnaireItem) {
          throw new Error(
            `Questionnaire item not found for linkId ${itemInstance.linkId}`,
          );
        }
        return pruneItemInstance(questionnaireItem, itemInstance);
      })
      .filter((v) => v !== undefined),
  };

  return prunedResponse;
}
