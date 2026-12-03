// Use the existing hosted backend on GitHub Pages, or the local server's origin.
// Set window.REVERSE_KAHOOT_API_URL before this script to use another backend.
const QUESTION_API_URL = (
    window.REVERSE_KAHOOT_API_URL ||
    (window.location.hostname.endsWith(".github.io")
        ? "https://cs4440--reverse-kahoot--dkjmpzy2sfbg.code.run"
        : window.location.origin)
).replace(/\/$/, "");

const questions = [];
const bonusQuestions = [];
const questionsReady = loadQuestions();

async function questionRequest(path, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(`${QUESTION_API_URL}${path}`, {
            ...options, signal: controller.signal
        });
        if (!response.ok) throw new Error(`Question API returned ${response.status}.`);
        return await response.json();
    } finally { clearTimeout(timeout); }
}

async function loadQuestions() {
    const requestedId = new URLSearchParams(window.location.search).get("quizId");
    let quizId;
    if (requestedId !== null) {
        quizId = /^\d+$/.test(requestedId) ? Number(requestedId) : NaN;
        if (!Number.isSafeInteger(quizId) || quizId < 1) throw new Error("Invalid quiz ID.");
    } else {
        const quizzes = await questionRequest("/api/quizzes");
        quizId = quizzes.find(quiz => Number(quiz.questionCount) > 0)?.id;
        if (!quizId) throw new Error("No published quiz contains questions. Import the sample questions first.");
    }
    const loaded = await questionRequest(`/api/quizzes/${quizId}/questions`);
    for (const question of loaded) {
        if (question.answers.length < 2 || question.answers.length > 4) {
            throw new Error("A database question needs 2-4 answer choices.");
        }
        (question.isBonus ? bonusQuestions : questions).push(question);
    }
    if (!questions.length) throw new Error("This quiz has no regular questions.");
    return questions;
}

async function checkQuestionAnswer(questionId, answerIndex) {
    return questionRequest(`/api/questions/${questionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answerIndex })
    });
}
