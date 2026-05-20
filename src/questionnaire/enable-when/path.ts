import type {
  QuestionnaireResponse,
  QuestionnaireResponseItem,
  QuestionnaireResponseItemAnswer,
} from "@medplum/fhirtypes";

/**
 * An instance of a response to a questionnaire item.
 * This can be either a QuestionnaireResponseItem in the case of a group
 * or an answer within a QuestionnaireResponseItem.
 */
export type ItemInstance =
  | QuestionnaireResponseItem
  | NonNullable<QuestionnaireResponseItem["answer"]>[number];

export type ItemInstancePathPart = number;

/**
 * The path through a response to an instance of a response to a questionnaire item.
 */
export type ItemInstancePath = ItemInstancePathPart[];

function getChildren(itemInstance: ItemInstance): ItemInstance[] {
  if ("item" in itemInstance && itemInstance.item) {
    return itemInstance.item;
  }
  if ("answer" in itemInstance && itemInstance.answer) {
    return itemInstance.answer;
  }
  return [];
}

/**
 * Get ItemInstancePath to an ItemInstance by its ID
 */
export function getPathToId(
  response: QuestionnaireResponse | ItemInstance,
  id: string
): ItemInstancePath | undefined {
  if ("id" in response && response.id === id) {
    return [];
  }

  const children = getChildren(response);
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    const childPath = getPathToId(child, id);
    if (childPath !== undefined) {
      return [i, ...childPath];
    }
  }

  return undefined;
}

/**
 * Get the answer to an enableWhen question
 *
 * https://build.fhir.org/questionnaire-definitions.html#Questionnaire.item.enableWhen.question
 *
 * @param searchPath The path to start searching from. For the purposes of enableWhen this should
 * be the path to the question's parent, not the question itself (as it might not exist in the response yet)
 * @param linkId The question linkId to search for answers to
 *
 * @returns The nearest answer for the given link ID according to the rules in the spec, or
 * undefined if not found
 */
export function findEnableWhenQuestionAnswer(
  response: QuestionnaireResponse,
  searchPath: ItemInstancePath,
  linkId: string
): QuestionnaireResponseItemAnswer | undefined {
  const currentPath = followPath(response, searchPath);

  // First, check the current path's decendants
  const decendantAnswer = getAnswerByLinkId(
    currentPath.length === 0
      ? response
      : currentPath[currentPath.length - 1][1],
    linkId,
    "lower"
  );
  if (decendantAnswer) {
    return decendantAnswer;
  }

  // Traverse up the current path
  while (currentPath.length > 0) {
    const [currentPathPart, currentItemInstance] = currentPath.pop()!;
    const parent =
      currentPath.length === 0
        ? response
        : currentPath[currentPath.length - 1][1];

    // If our parent specifies the linkId we're looking for, our current instance should be the
    // target answer
    if ("linkId" in parent && parent.linkId === linkId) {
      if ("linkId" in currentItemInstance) {
        throw new Error(
          "Expected parent linkId to refer to an answer, found a group"
        );
      }

      return currentItemInstance;
    }

    const siblings = getChildren(parent);

    // Check lower indexed siblings
    for (let i = currentPathPart - 1; i >= 0; i--) {
      const sibling = siblings[i];

      // prefer the highest index answer (which would be nearest to current position)
      const answers = getAnswerByLinkId(sibling, linkId, "higher");
      if (answers !== undefined) {
        return answers;
      }
    }

    // Check higher indexed siblings
    for (let i = currentPathPart + 1; i < siblings.length; i++) {
      const sibling = siblings[i];

      // prefer the lowest index answer (which would be nearest to current position)
      const answers = getAnswerByLinkId(sibling, linkId, "lower");
      if (answers !== undefined) {
        return answers;
      }
    }
  }
  return undefined;
}

/**
 * Get answers by linkId from a QuestionnaireResponseItem, favoring either lower or higher index
 * answers.
 *
 * @internal For use by findEnableWhenQuestionAnswer only.
 */
export function getAnswerByLinkId(
  haystack: QuestionnaireResponseItem | QuestionnaireResponseItemAnswer,
  linkId: string,
  indexPreference: "lower" | "higher"
): QuestionnaireResponseItemAnswer | undefined {
  if ("linkId" in haystack && haystack.linkId === linkId) {
    if (haystack.item) {
      throw new Error("Expected linkId to refer to an answer, found a group");
    }

    if (haystack.answer === undefined || haystack.answer.length === 0) {
      return undefined;
    }

    return indexPreference === "lower"
      ? haystack.answer[0]
      : haystack.answer[haystack.answer.length - 1];
  }

  const children = getChildren(haystack);
  for (let i = 0; i < children.length; i++) {
    const child =
      children[indexPreference === "lower" ? i : children.length - 1 - i];
    const result = getAnswerByLinkId(child, linkId, indexPreference);
    if (result) {
      return result;
    }
  }

  return undefined;
}

/**
 * Get the item instance from a ItemInstancePath
 *
 * @throws If the path is invalid
 */
function followPath(
  root: QuestionnaireResponse,
  path: ItemInstancePath
): [ItemInstancePathPart, ItemInstance][] {
  return path.reduce<[ItemInstancePathPart, ItemInstance][]>(
    (currentPath, pathPart) => {
      const current =
        currentPath.length === 0
          ? root
          : currentPath[currentPath.length - 1][1];

      const children = getChildren(current);
      const next = children[pathPart];
      return [...currentPath, [pathPart, next]];
    },
    []
  );
}
