import { useState, useRef } from "react";
import { QuestionnaireForm } from "./questionnaire/questionnaire-form";
import type { Questionnaire } from "@medplum/fhirtypes";

const DEFAULT_QUESTIONNAIRE: Questionnaire = {
  resourceType: "Questionnaire",
  status: "active",
  item: [
    {
      linkId: "title",
      text: "Patient Contact Information",
      type: "display",
    },
    {
      linkId: "contact",
      text: "Contact",
      type: "group",
      repeats: true,
      item: [
        {
          linkId: "relationship-to-patient",
          text: "Relationship to patient",
          type: "text",
          required: true,
        },
        {
          linkId: "birthdate",
          text: "What is their birthdate?",
          type: "dateTime",
        },
        {
          linkId: "nickname",
          text: "What is their nickname? (use 'smith' to test enableWhen)",
          type: "text",
        },
        {
          linkId: "favorite-color",
          text: "What is their favorite color? (add a value here and change smith to see how the answer persists)",
          type: "string",
          enableBehavior: "all",
          enableWhen: [
            {
              question: "nickname",
              operator: "=",
              answerString: "smith",
            },
          ],
        },
        {
          linkId: "favorite-food",
          repeats: true,
          required: true,
          text: "What are their favorite foods? (at least 1 required)",
          type: "string",
        },
      ],
    },
  ],
};

function App() {
  const [questionnaire, setQuestionnaire] = useState<Questionnaire>(
    DEFAULT_QUESTIONNAIRE,
  );
  const [pasteValue, setPasteValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openModal = () => {
    setPasteValue("");
    setError(null);
    dialogRef.current?.showModal();
  };

  const closeModal = () => {
    dialogRef.current?.close();
  };

  const handleLoad = () => {
    try {
      const parsed = JSON.parse(pasteValue);
      if (parsed.resourceType !== "Questionnaire") {
        setError('JSON must have resourceType: "Questionnaire"');
        return;
      }
      setQuestionnaire(parsed);
      closeModal();
    } catch {
      setError("Invalid JSON — please check your input.");
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) closeModal();
  };

  return (
    <>
      <div style={{ textAlign: "right", padding: "1rem" }}>
        <button onClick={openModal}>Load Questionnaire</button>
      </div>

      <dialog
        ref={dialogRef}
        onClick={handleBackdropClick}
        style={{ width: "600px", maxWidth: "90vw" }}
      >
        <h2>Paste FHIR Questionnaire JSON</h2>
        <textarea
          style={{
            width: "100%",
            height: "300px",
            fontFamily: "monospace",
            boxSizing: "border-box",
          }}
          placeholder='{ "resourceType": "Questionnaire", ... }'
          value={pasteValue}
          onChange={(e) => {
            setPasteValue(e.target.value);
            setError(null);
          }}
          spellCheck={false}
        />
        {error && <p style={{ color: "red" }}>{error}</p>}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "0.5rem",
            marginTop: "0.5rem",
          }}
        >
          <button onClick={closeModal}>Cancel</button>
          <button onClick={handleLoad} disabled={!pasteValue.trim()}>
            Load
          </button>
        </div>
      </dialog>

      <QuestionnaireForm
        key={JSON.stringify(questionnaire)}
        questionnaire={questionnaire}
      />
    </>
  );
}

export default App;
