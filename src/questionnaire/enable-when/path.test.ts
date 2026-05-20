import { describe, expect, it } from "vitest";
import {
  findEnableWhenQuestionAnswer,
  getAnswerByLinkId,
  getPathToId,
} from "./path";
import type {
  QuestionnaireResponse,
  QuestionnaireResponseItem,
} from "@medplum/fhirtypes";

describe("findEnableWhenQuestionAnswer", () => {
  it("should find answers nested under the search path", () => {
    const response: QuestionnaireResponse = {
      resourceType: "QuestionnaireResponse",
      status: "in-progress",
      item: [
        {
          id: "my-item-id",
          linkId: "parent-group",
          item: [
            {
              linkId: "target-link-id",
              answer: [{ valueString: "Nested answer" }],
            },
          ],
        },
      ],
    };

    const result = findEnableWhenQuestionAnswer(
      response,
      getPathToId(response, "my-item-id")!,
      "target-link-id"
    );

    expect(result).toEqual(
      expect.objectContaining({ valueString: "Nested answer" })
    );
  });

  it("throws if the linkId refers to a group rather than an answer", () => {
    const response: QuestionnaireResponse = {
      resourceType: "QuestionnaireResponse",
      status: "in-progress",
      item: [
        {
          linkId: "target-group",
          item: [],
        },
        {
          id: "my-item-id",
          linkId: "1",
          answer: [],
        },
      ],
    };

    expect(() =>
      findEnableWhenQuestionAnswer(
        response,
        getPathToId(response, "my-item-id")!,
        "target-group"
      )
    ).toThrow("Expected linkId to refer to an answer, found a group");
  });

  describe("direct ancestors", () => {
    it("should return undefined if no answer is found", () => {
      const response: QuestionnaireResponse = {
        resourceType: "QuestionnaireResponse",
        status: "in-progress",
        item: [
          {
            id: "my-item-id",
            linkId: "some-question",
            answer: [
              {
                id: "q1-answer",
                valueString: "Answer 1",
              },
            ],
          },
        ],
      };

      const result = findEnableWhenQuestionAnswer(
        response,
        getPathToId(response, "q1-answer")!,
        "non-existent-link-id"
      );

      expect(result).toBeUndefined();
    });
  });

  describe("ancestor siblings", () => {
    it("should prefer direct ancestor when there are multiple matches", () => {
      const response: QuestionnaireResponse = {
        resourceType: "QuestionnaireResponse",
        status: "in-progress",
        item: [
          {
            id: "my-item-id",
            linkId: "question-with-multiple-answers",
            answer: [
              { valueString: "Answer 1" },
              { id: "answer-2", valueString: "Answer 2" },
              { valueString: "Answer 3" },
            ],
          },
        ],
      };

      // From the point of view of an item that would be nested under 'Answer 2'
      const result = findEnableWhenQuestionAnswer(
        response,
        getPathToId(response, "answer-2")!,
        "question-with-multiple-answers"
      );

      expect(result).toEqual(
        expect.objectContaining({ valueString: "Answer 2" })
      );
    });

    describe("inside of groups", () => {
      it("should prefer lower indexed siblings", () => {
        const response: QuestionnaireResponse = {
          resourceType: "QuestionnaireResponse",
          status: "in-progress",
          item: [
            {
              linkId: "duplicate-question",
              answer: [{ valueString: "Low index answer (but further away)" }],
            },
            {
              linkId: "duplicate-question",
              answer: [{ valueString: "Low index answer" }],
            },
            {
              id: "search-from-here",
              linkId: "search-from-here",
              item: [],
            },
            {
              linkId: "duplicate-question",
              answer: [{ valueString: "High index answer" }],
            },
          ],
        };

        // From the point of view of an item that would be nested under 'q2'
        const result = findEnableWhenQuestionAnswer(
          response,
          getPathToId(response, "search-from-here")!,
          "duplicate-question"
        );

        expect(result).toEqual(
          expect.objectContaining({ valueString: "Low index answer" })
        );
      });

      it("can find answer in higher indexed siblings", () => {
        const response: QuestionnaireResponse = {
          resourceType: "QuestionnaireResponse",
          status: "in-progress",
          item: [
            {
              id: "search-from-here",
              linkId: "search-from-here",
              item: [],
            },
            {
              linkId: "target-link-id",
              answer: [{ valueString: "High index answer" }],
            },
            {
              linkId: "target-link-id",
              answer: [{ valueString: "High index answer (but further away)" }],
            },
          ],
        };

        // From the point of view of an item that would be nested under 'q2'
        const result = findEnableWhenQuestionAnswer(
          response,
          getPathToId(response, "search-from-here")!,
          "target-link-id"
        );

        expect(result).toEqual(
          expect.objectContaining({ valueString: "High index answer" })
        );
      });
    });

    describe("nested in answers", () => {
      it("should prefer closer lower indexed siblings", () => {
        const response: QuestionnaireResponse = {
          resourceType: "QuestionnaireResponse",
          status: "in-progress",
          item: [
            {
              linkId: "parent-question",
              answer: [
                {
                  item: [
                    {
                      linkId: "duplicate-question",
                      answer: [
                        { valueString: "Low index answer (but further away)" },
                      ],
                    },
                  ],
                },
                {
                  item: [
                    { linkId: "irrelevant-question" },
                    {
                      linkId: "duplicate-question",
                      answer: [{ valueString: "Low index answer" }],
                    },
                  ],
                },
                {
                  item: [
                    {
                      linkId: "irrelevant-question",
                    },
                    {
                      id: "search-from-here",
                      linkId: "search-from-here",
                      item: [],
                    },
                  ],
                },
                {
                  item: [
                    {
                      linkId: "irrelevant-question",
                    },
                    {
                      linkId: "duplicate-question",
                      answer: [{ valueString: "High index answer" }],
                    },
                  ],
                },
              ],
            },
          ],
        };

        // From the point of view of an item that would be nested under 'q2'
        const result = findEnableWhenQuestionAnswer(
          response,
          getPathToId(response, "search-from-here")!,
          "duplicate-question"
        );

        expect(result).toEqual(
          expect.objectContaining({ valueString: "Low index answer" })
        );
      });

      it("can find answer in higher indexed siblings", () => {
        const response: QuestionnaireResponse = {
          resourceType: "QuestionnaireResponse",
          status: "in-progress",
          item: [
            {
              linkId: "parent-question",
              answer: [
                {
                  item: [
                    {
                      id: "search-from-here",
                      linkId: "search-from-here",
                      item: [],
                    },
                  ],
                },
                {
                  item: [
                    {
                      linkId: "target-link-id",
                      answer: [{ valueString: "High index answer" }],
                    },
                    {
                      linkId: "target-link-id",
                      answer: [
                        { valueString: "High index answer (but further away)" },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        };

        // From the point of view of an item that would be nested under 'q2'
        const result = findEnableWhenQuestionAnswer(
          response,
          getPathToId(response, "search-from-here")!,
          "target-link-id"
        );

        expect(result).toEqual(
          expect.objectContaining({ valueString: "High index answer" })
        );
      });
    });
  });
});

describe("getPathToId", () => {
  it("returns undefined if id is not present", () => {
    const qr: QuestionnaireResponse = {
      resourceType: "QuestionnaireResponse",
      status: "in-progress",
      item: [
        {
          linkId: "some-item",
        },
      ],
    };

    const path = getPathToId(qr, "non-existent-id");
    expect(path).toBeUndefined();
  });

  it("can find path to deeply nested item", () => {
    const qr: QuestionnaireResponse = {
      resourceType: "QuestionnaireResponse",
      status: "in-progress",
      item: [
        {
          id: "not-this-one",
          linkId: "top-level-item",
          answer: [
            {
              id: undefined,
              valueString: "some answer",
              item: [
                {
                  id: "not-this-one-either",
                  linkId: "nested-item",
                },
              ],
            },
            {
              valueString: "second answer",
              item: [
                {
                  id: "target-id",
                  linkId: "deeply-nested-item",
                },
              ],
            },
          ],
        },
      ],
    };

    const path = getPathToId(qr, "target-id");
    expect(path).toBeDefined();
    expect(path).toEqual([0, 1, 0]);
  });
});

describe("getAnswersByLinkId", () => {
  it("returns answers matching the linkId", () => {
    const qri: QuestionnaireResponseItem = {
      linkId: "some-item",
      answer: [
        {
          valueString: "Answer 1",
        },
        {
          valueString: "Answer 2",
        },
      ],
    };

    const answers = getAnswerByLinkId(qri, "some-item", "higher");
    expect(answers).toEqual({ valueString: "Answer 2" });
  });

  it("searches nested in group items", () => {
    const qri: QuestionnaireResponseItem = {
      linkId: "parent-group",
      item: [
        {
          linkId: "some-irrelevant-item",
          item: [],
        },
        {
          linkId: "some-item",
          item: [
            {
              linkId: "nested-item",
              answer: [
                {
                  valueString: "Nested Answer 1",
                },
                {
                  valueString: "Nested Answer 2",
                },
              ],
            },
          ],
        },
      ],
    };

    const answers = getAnswerByLinkId(qri, "nested-item", "higher");
    expect(answers).toEqual({ valueString: "Nested Answer 2" });
  });

  it("searches nested in answers' items", () => {
    const qri: QuestionnaireResponseItem = {
      linkId: "some-item",
      answer: [
        {
          valueString: "Some other answer",
          item: [],
        },
        {
          valueString: "Parent Answer",
          item: [
            {
              linkId: "nested-item",
              answer: [
                {
                  valueString: "Nested Answer 1",
                },
                {
                  valueString: "Nested Answer 2",
                },
              ],
            },
          ],
        },
      ],
    };

    const answers = getAnswerByLinkId(qri, "nested-item", "higher");
    expect(answers).toEqual({ valueString: "Nested Answer 2" });
  });

  it("can prefer higher or lower indexed answers", () => {
    const qri: QuestionnaireResponseItem = {
      linkId: "parent-group",
      item: [
        {
          linkId: "target-item",
          answer: [{ valueString: "Lower index answer" }],
        },
        {
          linkId: "target-item",
          answer: [{ valueString: "Higher index answer" }],
        },
      ],
    };

    expect(getAnswerByLinkId(qri, "target-item", "lower")).toEqual({
      valueString: "Lower index answer",
    });

    expect(getAnswerByLinkId(qri, "target-item", "higher")).toEqual({
      valueString: "Higher index answer",
    });
  });

  it("can prefer higher or lower indexed answers via nested answers", () => {
    const qri: QuestionnaireResponseItem = {
      linkId: "parent-group",
      item: [
        {
          linkId: "some-item",
          answer: [
            {
              valueString: "Lower index parent answer",
              item: [
                {
                  linkId: "target-item",
                  answer: [{ valueString: "Lower index answer" }],
                },
                {
                  linkId: "target-item",
                  answer: [
                    { valueString: "Lower index answer (but not the lowest)" },
                  ],
                },
              ],
            },
            {
              valueString: "Higher index parent answer",
              item: [
                {
                  linkId: "target-item",
                  answer: [
                    { valueString: "Higher index (but not the highest)" },
                  ],
                },
                {
                  linkId: "target-item",
                  answer: [{ valueString: "Higher index answer" }],
                },
              ],
            },
          ],
        },
      ],
    };

    expect(getAnswerByLinkId(qri, "target-item", "lower")).toEqual({
      valueString: "Lower index answer",
    });

    expect(getAnswerByLinkId(qri, "target-item", "higher")).toEqual({
      valueString: "Higher index answer",
    });
  });
});
