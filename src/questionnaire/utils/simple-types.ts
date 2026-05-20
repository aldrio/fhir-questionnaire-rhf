import type { QuestionnaireResponse } from "@medplum/fhirtypes";

/**
 * A simplified version of the FHIR QuestionnaireResponse type for improved
 * performance with use-hook-form.
 */
export interface SimpleQuestionnaireResponse {
  id?: string;
  resourceType: "QuestionnaireResponse";
  status: QuestionnaireResponse["status"];
  item?: SimpleQuestionnaireResponseItem[];
}

/**
 * A simplified version of the FHIR QuestionnaireResponseItem type for improved
 * performance with use-hook-form.
 */
export interface SimpleQuestionnaireResponseItem {
  id?: string;
  linkId: string;
  text?: string;
  answer?: SimpleQuestionnaireResponseItemAnswer[];
  item?: SimpleQuestionnaireResponseItem[];
}

/**
 * A simplified version of the FHIR QuestionnaireResponseItemAnswer type for improved
 * performance with use-hook-form.
 */
export interface SimpleQuestionnaireResponseItemAnswer {
  id?: string;
  item?: SimpleQuestionnaireResponseItem[];

  valueString?: string;
  valueDateTime?: string;
  valueBoolean?: boolean;
}
