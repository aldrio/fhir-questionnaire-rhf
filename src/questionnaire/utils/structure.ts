import type { Questionnaire, QuestionnaireItem } from "@medplum/fhirtypes";
import type {
  SimpleQuestionnaireResponse,
  SimpleQuestionnaireResponseItem,
} from "./simple-types";

/**
 * Stubs out a QuestionnaireResponse structure based on the provided Questionnaire
 * leaving blank answers that can be filled in by a form.
 */
export function stubQuestionnaireResponse(
  item: Questionnaire
): SimpleQuestionnaireResponse {
  return {
    resourceType: "QuestionnaireResponse",
    status: "in-progress",
    item: item.item?.map(stubQuestionnaireResponseItem),
  };
}

/**
 * Stubs out a QuestionnaireResponseItem structure based on the provided QuestionnaireItem
 * leaving blank answers that can be filled in by a form.
 */
export function stubQuestionnaireResponseItem(
  item: QuestionnaireItem
): SimpleQuestionnaireResponseItem {
  const responseItem: SimpleQuestionnaireResponseItem = {
    id: crypto.randomUUID(),
    linkId: item.linkId,
  };

  if (item.type === "group") {
    responseItem.item = item.item?.flatMap(stubQuestionnaireResponseItem);
  } else {
    responseItem.answer = [
      {
        id: crypto.randomUUID(),
        item: item.item?.flatMap(stubQuestionnaireResponseItem),
      },
    ];
  }

  return responseItem;
}

/**
 * Prune empty responses and answers from a QuestionnaireResponse. Returns a new response with
 * empty items and answers removed.
 */
export function pruneEmptyResponse(
  response: SimpleQuestionnaireResponse
): SimpleQuestionnaireResponse {
  return {
    ...response,
    item: response.item
      ?.map((item) => pruneEmptyResponseItem(item))
      .filter(
        (item): item is SimpleQuestionnaireResponseItem => item !== undefined
      ),
  };
}

/**
 * Inner helper for pruning empty responses and answers from an individual response item (and its
 * descendants)
 */
function pruneEmptyResponseItem(
  responseItem: SimpleQuestionnaireResponseItem
): SimpleQuestionnaireResponseItem | undefined {
  /**
   * Helper to prune an array of items
   */
  function pruneEmptyItemList(
    items: SimpleQuestionnaireResponseItem[] | undefined
  ): SimpleQuestionnaireResponseItem[] | undefined {
    if (!items) {
      return undefined;
    }

    const prunedItems = items
      .map(pruneEmptyResponseItem)
      .filter(
        (item): item is SimpleQuestionnaireResponseItem => item !== undefined
      );

    if (prunedItems.length === 0) {
      return undefined;
    }

    return prunedItems;
  }

  const prunedItem: SimpleQuestionnaireResponseItem = {
    id: responseItem.id,
    linkId: responseItem.linkId,
  };

  const prunedItems = pruneEmptyItemList(responseItem.item);
  if (prunedItems) {
    prunedItem.item = prunedItems;
  }

  if (responseItem.answer) {
    const ignoredKeys = new Set(["id"]);
    const prunedAnswers = responseItem.answer
      .map((answer) => {
        const prunedAnswer: typeof answer = {
          id: answer.id,
        };

        // Keep non-empty value* fields
        for (const key of Object.keys(answer) as (keyof typeof answer)[]) {
          if (key.startsWith("value") && answer[key] !== undefined) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            prunedAnswer[key] = answer[key] as any;
          }
        }

        // Keep non-empty nested items
        const prunedItems = pruneEmptyItemList(answer.item);
        if (prunedItems) {
          prunedAnswer.item = prunedItems;
        }

        return prunedAnswer;
      })
      .filter((answer) =>
        Object.keys(answer).some((key) => !ignoredKeys.has(key))
      );
    if (prunedAnswers.length > 0) {
      prunedItem.answer = prunedAnswers;
    }
  }

  if (!prunedItem.item && !prunedItem.answer) {
    return undefined;
  }

  return prunedItem;
}
