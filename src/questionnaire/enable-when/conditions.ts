import type {
  QuestionnaireItem,
  QuestionnaireResponseItemAnswer,
  QuestionnaireItemEnableWhen,
  Quantity,
  Reference,
} from "@medplum/fhirtypes";

/**
 * Determine if a single answer passes an enableWhen condition
 */
export function answerPassesEnableWhenCondition(
  condition: NonNullable<QuestionnaireItem["enableWhen"]>[number],
  answer: QuestionnaireResponseItemAnswer | undefined,
) {
  if (condition.operator === "exists") {
    // For "exists", we just check if any answer value is defined
    const exists = Object.entries(condition).some(
      ([key, value]) => key.startsWith("answer") && value !== undefined,
    );

    return exists === condition.answerBoolean;
  }

  if (!answer) {
    return false;
  }

  if (condition.answerBoolean !== undefined) {
    return compareBoolean(
      condition.answerBoolean,
      answer?.valueBoolean,
      condition.operator,
    );
  } else if (condition.answerCoding !== undefined) {
    return compareCoding(
      condition.answerCoding,
      answer?.valueCoding,
      condition.operator,
    );
  } else if (condition.answerDate !== undefined) {
    return compareDate(
      condition.answerDate,
      answer?.valueDate,
      condition.operator,
    );
  } else if (condition.answerDateTime !== undefined) {
    return compareDateTime(
      condition.answerDateTime,
      answer?.valueDateTime,
      condition.operator,
    );
  } else if (condition.answerDecimal !== undefined) {
    return compareDecimal(
      condition.answerDecimal,
      answer.valueDecimal,
      condition.operator,
    );
  } else if (condition.answerInteger !== undefined) {
    return compareInteger(
      condition.answerInteger,
      answer.valueInteger,
      condition.operator,
    );
  } else if (condition.answerQuantity !== undefined) {
    return compareQuantity(
      condition.answerQuantity,
      answer.valueQuantity,
      condition.operator,
    );
  } else if (condition.answerReference !== undefined) {
    return compareReference(
      condition.answerReference,
      answer.valueReference,
      condition.operator,
    );
  } else if (condition.answerString !== undefined) {
    return compareString(
      condition.answerString,
      answer.valueString,
      condition.operator,
    );
  } else if (condition.answerTime !== undefined) {
    return compareTime(
      condition.answerTime,
      answer?.valueTime,
      condition.operator,
    );
  } else {
    console.error("Unsupported enableWhen answer type, defaulting to false");
    return false;
  }
}

function compareBoolean(
  expected: boolean,
  actual: boolean | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  if (actual === undefined) {
    return false;
  }

  if (operator === "=") {
    return actual === expected;
  } else if (operator === "!=") {
    return actual !== expected;
  } else {
    console.error(
      `Unsupported operator ${operator} for boolean comparison, defaulting to false`,
    );
    return false;
  }
}

function compareCoding(
  expected: QuestionnaireItemEnableWhen["answerCoding"],
  actual: QuestionnaireResponseItemAnswer["valueCoding"] | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  if (actual === undefined) {
    return false;
  }

  if (operator === "=") {
    return (
      actual?.system === expected?.system && actual?.code === expected?.code
    );
  } else if (operator === "!=") {
    return (
      actual?.system !== expected?.system || actual?.code !== expected?.code
    );
  } else {
    console.error(
      `Unsupported operator ${operator} for coding comparison, defaulting to false`,
    );
    return false;
  }
}

function compareDate(
  expected: string,
  actual: string | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  if (!actual) {
    return false;
  }

  const expectedDate = new Date(expected).getTime();
  const actualDate = new Date(actual).getTime();

  if (operator === "=") {
    return actualDate === expectedDate;
  } else if (operator === "!=") {
    return actualDate !== expectedDate;
  } else if (operator === ">") {
    return actualDate > expectedDate;
  } else if (operator === "<") {
    return actualDate < expectedDate;
  } else if (operator === ">=") {
    return actualDate >= expectedDate;
  } else if (operator === "<=") {
    return actualDate <= expectedDate;
  } else {
    console.error(
      `Unsupported operator ${operator} for date comparison, defaulting to false`,
    );
    return false;
  }
}

function compareDateTime(
  expected: string,
  actual: string | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  return compareDate(expected, actual, operator);
}

function compareDecimal(
  expected: number,
  actual: number | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  if (actual === undefined) {
    return false;
  }

  if (operator === "=") {
    return actual === expected;
  } else if (operator === "!=") {
    return actual !== expected;
  } else if (operator === ">") {
    return actual > expected;
  } else if (operator === "<") {
    return actual < expected;
  } else if (operator === ">=") {
    return actual >= expected;
  } else if (operator === "<=") {
    return actual <= expected;
  } else {
    console.error(
      `Unsupported operator ${operator} for decimal comparison, defaulting to false`,
    );
    return false;
  }
}

function compareInteger(
  expected: number,
  actual: number | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  return compareDecimal(expected, actual, operator);
}

function compareQuantity(
  expected: Quantity,
  actual: Quantity | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  return compareDecimal(expected.value!, actual?.value, operator);
}

function compareReference(
  expected: Reference,
  actual: Reference | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  if (expected?.reference === undefined) {
    console.error(
      "Cannot compare Reference with undefined reference, defaulting to false",
    );
    return false;
  }

  return compareString(expected.reference, actual?.reference, operator);
}

function compareString(
  expected: string,
  actual: string | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  if (operator === "=") {
    return actual === expected;
  } else if (operator === "!=") {
    return actual !== expected;
  } else {
    console.error(
      `Unsupported operator ${operator} for string comparison, defaulting to false`,
    );
    return false;
  }
}

function compareTime(
  expected: string,
  actual: string | undefined,
  operator: QuestionnaireItemEnableWhen["operator"],
) {
  if (actual === undefined) {
    return false;
  }

  if (operator === "=") {
    return actual === expected;
  } else if (operator === "!=") {
    return actual !== expected;
  } else {
    console.error(
      `Unsupported operator ${operator} for time comparison, defaulting to false`,
    );
    return false;
  }
}
