const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createQuestionRouter } = require("../question-routes");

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
