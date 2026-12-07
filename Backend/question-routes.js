const express = require("express");
const { getPool } = require("./db");
const { validateQuiz, createQuiz } = require("./quiz-store");

function validId(value) {
    const id = /^\d+$/.test(value) ? Number(value) : NaN;
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function createQuestionRouter(database) {
    const router = express.Router();
    const connection = () => database || getPool();

    router.post("/quizzes", async (req, res, next) => {
        let quiz;
        try {
            quiz = validateQuiz(req.body);
        } catch (error) {
            return res.status(400).json({ error: error.message });
        }
        try {
            const quizId = await createQuiz(connection(), quiz);
            res.status(201).json({ quizId });
        } catch (error) { next(error); }
    });

    router.get("/quizzes", async (req, res, next) => {
        try {
            const [rows] = await connection().query(`
                SELECT z.quiz_id AS id, z.title, z.description,
                    z.default_time_seconds AS defaultTime,
                    (SELECT COUNT(*) FROM questions q
                     WHERE q.quiz_id = z.quiz_id AND q.question_kind = 'NORMAL') AS questionCount
                FROM quizzes z WHERE z.is_published = 1 ORDER BY z.quiz_id DESC
            `);
            res.json(rows);
        } catch (error) { next(error); }
    });

    router.get("/quizzes/:quizId/questions", async (req, res, next) => {
        const quizId = validId(req.params.quizId);
        if (quizId === null) return res.status(400).json({ error: "Invalid quiz ID." });
        try {
            const [rows] = await connection().execute(`
                SELECT q.question_id, q.question_text, q.question_kind, q.question_type,
                    COALESCE(q.time_seconds, z.default_time_seconds) AS time_seconds,
                    o.option_id, o.option_text
                FROM questions q JOIN quizzes z ON z.quiz_id = q.quiz_id
                LEFT JOIN answer_options o ON o.question_id = q.question_id
                WHERE q.quiz_id = ? AND z.is_published = 1
                ORDER BY q.question_order, o.option_order, o.option_id
            `, [quizId]);
            if (!rows.length) return res.status(404).json({ error: "Quiz not found or empty." });
            const questions = new Map();
            for (const row of rows) {
                if (!questions.has(row.question_id)) {
                    questions.set(row.question_id, {
                        id: row.question_id,
                        type: row.question_type === "TRUE_FALSE" ? "true-false" : "multiple-choice",
                        question: row.question_text,
                        isBonus: row.question_kind === "BONUS",
                        timeLimit: row.time_seconds,
                        answers: []
                    });
                }
                if (row.option_id !== null) questions.get(row.question_id).answers.push(row.option_text);
            }
            res.json([...questions.values()]);
        } catch (error) { next(error); }
    });

    // Check a question without sending the answer key to the browser.
    router.post("/questions/:questionId/answer", async (req, res, next) => {
        const questionId = validId(req.params.questionId);
        const answerIndex = req.body && req.body.answerIndex;
        if (questionId === null || !Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) {
            return res.status(400).json({ error: "Use a valid question ID and answer index (0-3)." });
        }
        try {
            const [options] = await connection().execute(`
                SELECT o.is_correct FROM answer_options o
                JOIN questions q ON q.question_id = o.question_id
                JOIN quizzes z ON z.quiz_id = q.quiz_id
                WHERE q.question_id = ? AND z.is_published = 1
                ORDER BY o.option_order, o.option_id
            `, [questionId]);
            if (!options.length) return res.status(404).json({ error: "Question not found." });
            if (answerIndex >= options.length) return res.status(400).json({ error: "Answer option not found." });
            res.json({ correct: Number(options[answerIndex].is_correct) === 1 });
        } catch (error) { next(error); }
    });

    router.use((error, req, res, next) => {
        console.error("Question database request failed:", error.code || "DATABASE_ERROR");
        res.status(503).json({ error: "Could not load the question database. Check the backend database settings." });
    });
    return router;
}

module.exports = { createQuestionRouter };
