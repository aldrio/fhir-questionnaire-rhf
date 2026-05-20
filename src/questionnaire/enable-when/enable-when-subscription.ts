import type { QuestionnaireItem } from "@medplum/fhirtypes";
import { useRef, useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { checkIsEnabled } from "../enable-when/enable-when";
import { type ItemInstancePath, getPathToId } from "../enable-when/path";
import type {
  SimpleQuestionnaireResponseItem,
  SimpleQuestionnaireResponse,
  SimpleQuestionnaireResponseItemAnswer,
} from "../utils/simple-types";
import { stubQuestionnaireResponseItem } from "../utils/structure";

/**
 * A hook to monitor form state and add/remove nested items based on enableWhen conditions.
 */
export function useEnableWhenSubscription(
  /**
   * The path to the response items in the form state
   */
  name: string,
  /**
   * Definitions for the possible response items
   */
  nestedDefinitions: QuestionnaireItem[] | undefined,
  /**
   * The current fields in the response
   */
  fields: SimpleQuestionnaireResponseItem[],
  /**
   * Append a new item to the response
   */
  append: (
    value: SimpleQuestionnaireResponseItem[],
    options?: { shouldFocus: boolean }
  ) => void,
  /**
   * Remove an item from the response by index
   */
  remove: (index: number | number[]) => void
) {
  const form = useFormContext<SimpleQuestionnaireResponse>();

  // Map to "revive" entered responses when enableWhen is toggled back and forth
  const reviveRef = useRef(
    new Map<string, SimpleQuestionnaireResponseItem[]>()
  );

  useEffect(() => {
    if (!nestedDefinitions?.some((n) => n.enableWhen)) {
      return;
    }

    return form.subscribe({
      formState: {
        values: true,
      },
      callback({ values }) {
        for (const nestedDefinition of nestedDefinitions ?? []) {
          if (!nestedDefinition.enableWhen) {
            continue;
          }

          const responseValue = form.getValues(
            name as keyof SimpleQuestionnaireResponse
          ) as
            | SimpleQuestionnaireResponseItem
            | SimpleQuestionnaireResponseItemAnswer;

          // Only continue if there's a response
          if (!responseValue) {
            continue;
          }

          // Get the path to this response item in the overall response
          let searchPath: ItemInstancePath | undefined;
          if (responseValue.id) {
            searchPath = getPathToId(values, responseValue.id);
          } else if ("resourceType" in responseValue) {
            // The responseValue is the root QuestionnaireResponse
            searchPath = [];
          }

          if (!searchPath) {
            throw new Error("Could not find path to item");
          }

          // Determine if the nested item is enabled
          const isEnabled = checkIsEnabled(
            values,
            nestedDefinition,
            searchPath
          );

          // Find existing responses for this linkId
          const existingResponses = fields.filter(
            (field) => field.linkId === nestedDefinition.linkId
          );

          if (!isEnabled && existingResponses.length > 0) {
            // Store existing responses for potential revival later
            reviveRef.current.set(nestedDefinition.linkId, existingResponses);
            // Remove existing responses by index
            const existingResponsesIndexes = existingResponses.map((response) =>
              fields.findIndex((field) => field.id === response.id)
            );
            remove(existingResponsesIndexes);
          } else if (isEnabled && existingResponses.length === 0) {
            // Restore any previously entered responses
            const newResponses =
              reviveRef.current.get(nestedDefinition.linkId) ?? [];

            // If nothing was restored, create a new stub item
            if (newResponses.length === 0) {
              newResponses.push(
                stubQuestionnaireResponseItem(nestedDefinition)
              );
            }

            // TODO: stub even if we revived in case there's more enabled items than before

            append(newResponses, {
              shouldFocus: false,
            });
          }
        }
      },
    });
  }, [name, nestedDefinitions, remove, form, fields, append]);
}
