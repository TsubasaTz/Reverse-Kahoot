const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createQuestionRouter } = require("../question-routes");
const { validateQuiz } = require("../quiz-store");

test("question API loads ordered questions, checks answers, and validates requests", async t => {
    const database = {
        async query() { return [[{ id: 7, title: "Database Quiz", questionCount: 1 }]]; },
        async execute(sql, params) {
            assert.deepEqual(params, [7]);
            if (sql.includes("SELECT o.is_correct")) {
                return [[{ is_correct: 1 }, { is_correct: 0 }]];
            }
            return [[
                { question_id: 7, question_text: "Database question", question_kind: "NORMAL", question_type: "TRUE_FALSE", time_seconds: 20, option_id: 40, option_text: "True" },
                { question_id: 7, question_text: "Database question", question_kind: "NORMAL", question_type: "TRUE_FALSE", time_seconds: 20, option_id: 41, option_text: "False" }
            ]];
        }
    };
    const app = express();
    app.use(express.json());
    app.use("/api", createQuestionRouter(database));
    const server = app.listen(0, "127.0.0.1");
    await new Promise(resolve => server.once("listening", resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const base = `http://127.0.0.1:${server.address().port}/api`;

    assert.equal((await (await fetch(`${base}/quizzes`)).json())[0].id, 7);
    const questions = await (await fetch(`${base}/quizzes/7/questions`)).json();
    assert.deepEqual(questions, [{ id: 7, type: "true-false", question: "Database question", isBonus: false, timeLimit: 20, answers: ["True", "False"] }]);
    assert.equal("correctAnswer" in questions[0], false);
    for (const invalid of ["0", "-1", "abc", "1e2", "9007199254740992"]) {
        assert.equal((await fetch(`${base}/quizzes/${invalid}/questions`)).status, 400);
    }
    async function answer(answerIndex) {
        return fetch(`${base}/questions/7/answer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answerIndex }) });
    }
    assert.deepEqual(await (await answer(0)).json(), { correct: true });
    assert.deepEqual(await (await answer(1)).json(), { correct: false });
    for (const invalid of [-1, 2, 4, "0", null, 0.5]) {
        assert.equal((await answer(invalid)).status, 400);
    }
});

test("database failures return a controlled error without connection details", async t => {
    const app = express();
    app.use("/api", createQuestionRouter({ async query() { throw Object.assign(new Error("private connection details"), { code: "ECONNREFUSED" }); } }));
    const server = app.listen(0, "127.0.0.1");
    await new Promise(resolve => server.once("listening", resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/quizzes`);
    assert.equal(response.status, 503);
    assert.doesNotMatch(await response.text(), /private connection details/);
});

function exampleQuiz() {
    return {
        title: "  Creator quiz  ", defaultTime: 30,
        questions: [{
            text: "  Is water a liquid?  ", type: "true-false", timeLimit: 20,
            answers: [{ text: "True", isCorrect: true }, { text: "False", isCorrect: false }]
        }]
    };
}

test("quiz validation rejects incomplete questions and supplies a bonus when needed", () => {
    const valid = validateQuiz(exampleQuiz());
    assert.equal(valid.title, "Creator quiz");
    assert.equal(valid.questions[0].text, "Is water a liquid?");
    assert.equal(valid.questions[0].timeLimit, 20);
    for (const change of [
        quiz => { quiz.title = " "; },
        quiz => { quiz.defaultTime = 1; },
        quiz => { quiz.questions = []; },
        quiz => { quiz.questions[0].isBonus = true; },
        quiz => { quiz.questions[0].answers[0].isCorrect = false; },
        quiz => { quiz.questions[0].answers[1].isCorrect = true; },
        quiz => { quiz.questions[0].answers[1].text = "TRUE"; },
        quiz => { quiz.questions[0].answers.pop(); },
        quiz => { quiz.questions[0].timeLimit = 301; }
    ]) {
        const quiz = exampleQuiz();
        change(quiz);
        assert.throws(() => validateQuiz(quiz));
    }
    const quiz = exampleQuiz();
    quiz.questions = Array.from({ length: 3 }, () => exampleQuiz().questions[0]);
    const result = validateQuiz(quiz);
    assert.equal(result.questions.length, 4);
    assert.equal(result.questions[3].isBonus, true);
});

test("creating quizzes saves every question and answer in a single transaction", async t => {
    const events = [];
    const database = {
        async getConnection() {
            return {
                async beginTransaction() { events.push("begin"); },
                async execute(sql, params) {
                    events.push({ sql, params });
                    return [{ insertId: sql.includes("INSERT INTO quizzes") ? 42 : 77 }];
                },
                async commit() { events.push("commit"); },
                async rollback() { events.push("rollback"); },
                release() { events.push("release"); }
            };
        }
    };
    const app = express();
    app.use(express.json());
    app.use("/api", createQuestionRouter(database));
    const server = app.listen(0, "127.0.0.1");
    await new Promise(resolve => server.once("listening", resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/quizzes`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(exampleQuiz())
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { quizId: 42 });
    assert.equal(events[0], "begin");
    assert.deepEqual(events.slice(-2), ["commit", "release"]);
    assert.deepEqual(events[2].params, [42, "Is water a liquid?", "NORMAL", "TRUE_FALSE", 1, 20]);
    assert.deepEqual(events[3].params, [77, "True", 1, 0]);
    assert.deepEqual(events[4].params, [77, "False", 0, 1]);
});

test("failed saves roll back and invalid quizzes never open a database connection", async t => {
    const events = [];
    const database = {
        async getConnection() {
            events.push("connect");
            return {
                async beginTransaction() { events.push("begin"); },
                async execute(sql) {
                    if (sql.includes("answer_options")) throw new Error("private storage details");
                    return [{ insertId: 1 }];
                },
                async commit() { events.push("commit"); },
                async rollback() { events.push("rollback"); },
                release() { events.push("release"); }
            };
        }
    };
    const app = express();
    app.use(express.json());
    app.use("/api", createQuestionRouter(database));
    const server = app.listen(0, "127.0.0.1");
    await new Promise(resolve => server.once("listening", resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const url = `http://127.0.0.1:${server.address().port}/api/quizzes`;
    const send = body => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    assert.equal((await send({})).status, 400);
    assert.deepEqual(events, []);
    const response = await send(exampleQuiz());
    assert.equal(response.status, 503);
    assert.doesNotMatch(await response.text(), /private storage details/);
    assert.deepEqual(events, ["connect", "begin", "rollback", "release"]);
});
