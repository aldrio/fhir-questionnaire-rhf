import { useCallback, useMemo } from "react";
import { type SimpleQuestionnaireResponse } from "./utils/simple-types";
import {
  pruneEmptyResponse,
  stubQuestionnaireResponse,
} from "./utils/structure";
import { FormProvider, type SubmitHandler, useForm } from "react-hook-form";
import { useLens } from "@hookform/lenses";
import { pruneEnableWhen } from "./enable-when/enable-when";
import type { Questionnaire } from "@medplum/fhirtypes";
import { QuestionnaireNestedItems } from "./nested-items";

export interface QuestionnaireFormProps {
  questionnaire: Questionnaire;
}

/**
 * A dynamically rendered FHIR Questionnaire form
 */
export function QuestionnaireForm({ questionnaire }: QuestionnaireFormProps) {
  const defaultResponse = useMemo(() => {
    return pruneEnableWhen(
      questionnaire,
      stubQuestionnaireResponse(questionnaire),
    );
  }, [questionnaire]);

  const form = useForm<SimpleQuestionnaireResponse>({
    defaultValues: defaultResponse,
  });
  const response = useLens({ control: form.control });

  /**
   * Prepares the response for submission.
   * When in a rendered state, Questionnaires may include disabled or empty items for display
   * or answering purposes. These should not be included in the final submitted response.
   */
  const prepareResponse = useCallback(
    (response: SimpleQuestionnaireResponse) => {
      const emptyRemoved = pruneEmptyResponse(response);
      const enabledRemoved = pruneEnableWhen(questionnaire, emptyRemoved);

      // Finish with a final empty prune to remove things that were affected by enableWhen pruning
      return pruneEmptyResponse(enabledRemoved);
    },
    [questionnaire],
  );

  /**
   * Handles form submission
   */
  const handleSubmit = useCallback<SubmitHandler<SimpleQuestionnaireResponse>>(
    (response) => {
      alert(
        "Submitted response:\n" +
          JSON.stringify(prepareResponse(response), null, 2),
      );
    },
    [prepareResponse],
  );

  /**
   * Handles draft form submission (skipping validation)
   */
  const handleSubmitDraft = useCallback(
    (response: SimpleQuestionnaireResponse) => {
      alert(
        "Submitted draft response:\n" +
          JSON.stringify(prepareResponse(response), null, 2),
      );
    },
    [prepareResponse],
  );

  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="flex flex-col gap-4 max-w-2xl"
      >
        <QuestionnaireNestedItems
          definition={questionnaire}
          response={response.cast()}
        />
        <div className="flex flex-row">
          <button
            onClick={(e) => {
              e.preventDefault();
              handleSubmitDraft(form.getValues());
            }}
            type="button"
          >
            {/* Save draft allows skipping full validation */}
            Safe draft
          </button>
          <button type="submit">Submit</button>
        </div>
      </form>
    </FormProvider>
  );
}
