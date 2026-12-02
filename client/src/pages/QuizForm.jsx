// Form page for creating a new quiz or editing an existing quiz

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../utils/api";

// Create a blank question object with 4 empty options
const createEmptyQuestion = () => ({
  questionText: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  timeLimit: 20,
});

function QuizForm() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState([createEmptyQuestion()]);
  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // State for the AI question generator section
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(5);
  const [aiDifficulty, setAiDifficulty] = useState("medium");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  // In edit mode, load the existing quiz from the server
  useEffect(() => {
    if (!isEditMode) {
      return;
    }

    const loadQuiz = async () => {
      try {
        const data = await apiRequest(`/api/quizzes/${id}`);
        const quiz = data.quiz;
        setTitle(quiz.title);
        setDescription(quiz.description || "");
        setQuestions(
          quiz.questions.length > 0
            ? quiz.questions.map((q) => ({
                questionText: q.questionText,
                options: [...q.options],
                correctIndex: q.correctIndex,
                timeLimit: q.timeLimit,
              }))
            : [createEmptyQuestion()]
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadQuiz();
  }, [id, isEditMode]);

  // Update a field on a specific question
  const updateQuestionField = (questionIndex, field, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) =>
        idx === questionIndex ? { ...q, [field]: value } : q
      )
    );
  };

  // Update one of the 4 option strings on a specific question
  const updateOption = (questionIndex, optionIndex, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== questionIndex) {
          return q;
        }
        const updatedOptions = [...q.options];
        updatedOptions[optionIndex] = value;
        return { ...q, options: updatedOptions };
      })
    );
  };

  // Add a new blank question to the list
  const handleAddQuestion = () => {
    setQuestions((prev) => [...prev, createEmptyQuestion()]);
  };

  // Remove a question from the list
  const handleRemoveQuestion = (questionIndex) => {
    setQuestions((prev) => prev.filter((_, idx) => idx !== questionIndex));
  };

  // Call the AI endpoint and append generated questions to the form
  const handleGenerateWithAI = async () => {
    setAiError("");

    if (!aiTopic.trim()) {
      setAiError("Please enter a topic for AI generation.");
      return;
    }

    setAiLoading(true);

    try {
      const data = await apiRequest("/api/ai/generate-questions", {
        method: "POST",
        body: JSON.stringify({
          topic: aiTopic.trim(),
          count: Number(aiCount),
          difficulty: aiDifficulty,
        }),
      });

      // Replace the existing questions list with the newly generated questions
      setQuestions(data.questions);
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  // Validate the form before sending to the server
  const validateForm = () => {
    if (!title.trim()) {
      return "Quiz title is required.";
    }

    if (questions.length < 1) {
      return "Please add at least 1 question.";
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const num = i + 1;

      if (!q.questionText.trim()) {
        return `Question ${num} needs question text.`;
      }

      if (q.options.some((opt) => !opt.trim())) {
        return `Question ${num} must have all 4 options filled in.`;
      }

      const limit = Number(q.timeLimit);
      if (Number.isNaN(limit) || limit < 5 || limit > 120) {
        return `Question ${num} time limit must be between 5 and 120 seconds.`;
      }
    }

    return "";
  };

  // Submit the quiz to create or update endpoint
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      questions: questions.map((q) => ({
        questionText: q.questionText.trim(),
        options: q.options.map((opt) => opt.trim()),
        correctIndex: Number(q.correctIndex),
        timeLimit: Number(q.timeLimit),
      })),
    };

    setSubmitting(true);

    try {
      if (isEditMode) {
        await apiRequest(`/api/quizzes/${id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/api/quizzes", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      navigate("/teacher");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
        Loading quiz...
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">
          {isEditMode ? "Edit Quiz" : "Create New Quiz"}
        </h2>
        <Link
          to="/teacher"
          className="text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          Back to Dashboard
        </Link>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</p>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Quiz title and description */}
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <label
              htmlFor="title"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Quiz Title
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="e.g., JavaScript Basics"
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Description (optional)
            </label>
            <textarea
              id="description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="Short summary of what this quiz covers"
            />
          </div>
        </div>

        {/* Dynamic list of questions */}
        <div className="space-y-4">
          {/* AI Question Generator section */}
          <div className="space-y-4 rounded-lg border border-indigo-200 bg-indigo-50/50 p-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                AI Generate
              </h3>
              <p className="text-xs text-slate-600">
                AI-generated questions may contain mistakes. Please review before
                saving.
              </p>
            </div>

            {aiError && (
              <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {aiError}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-3">
                <label
                  htmlFor="aiTopic"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Topic
                </label>
                <input
                  id="aiTopic"
                  type="text"
                  maxLength={200}
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g., Photosynthesis or World War II"
                />
              </div>

              <div>
                <label
                  htmlFor="aiCount"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Number of Questions (1–10)
                </label>
                <input
                  id="aiCount"
                  type="number"
                  min={1}
                  max={10}
                  value={aiCount}
                  onChange={(e) => setAiCount(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="aiDifficulty"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Difficulty
                </label>
                <select
                  id="aiDifficulty"
                  value={aiDifficulty}
                  onChange={(e) => setAiDifficulty(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleGenerateWithAI}
                  className="w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {aiLoading ? "Generating..." : "Generate with AI"}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">
              Questions ({questions.length})
            </h3>
            <button
              type="button"
              onClick={handleAddQuestion}
              className="rounded-md border border-indigo-600 px-3 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
            >
              + Add Question
            </button>
          </div>

          {questions.map((question, qIndex) => (
            <div
              key={qIndex}
              className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">
                  Question {qIndex + 1}
                </span>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(qIndex)}
                    className="text-sm font-medium text-red-600 hover:underline"
                  >
                    Remove Question
                  </button>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Question Text
                </label>
                <input
                  type="text"
                  value={question.questionText}
                  onChange={(e) =>
                    updateQuestionField(qIndex, "questionText", e.target.value)
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  placeholder="Enter your question"
                />
              </div>

              {/* Four options with radio buttons to mark the correct answer */}
              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-700">
                  Options (select the correct answer)
                </span>
                {question.options.map((option, optIndex) => (
                  <div key={optIndex} className="flex items-center gap-3">
                    <input
                      type="radio"
                      name={`correct-${qIndex}`}
                      checked={Number(question.correctIndex) === optIndex}
                      onChange={() =>
                        updateQuestionField(qIndex, "correctIndex", optIndex)
                      }
                      aria-label={`Mark option ${optIndex + 1} as correct`}
                      className="h-4 w-4 text-indigo-600"
                    />
                    <input
                      type="text"
                      value={option}
                      onChange={(e) =>
                        updateOption(qIndex, optIndex, e.target.value)
                      }
                      className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                      placeholder={`Option ${optIndex + 1}`}
                    />
                  </div>
                ))}
              </div>

              <div className="max-w-xs">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Time Limit (seconds, 5–120)
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={question.timeLimit}
                  onChange={(e) =>
                    updateQuestionField(qIndex, "timeLimit", e.target.value)
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Submit button */}
        <div className="flex items-center justify-end gap-3">
          <Link
            to="/teacher"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting
              ? "Saving..."
              : isEditMode
                ? "Save Changes"
                : "Create Quiz"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default QuizForm;
