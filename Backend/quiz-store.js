const DEFAULT_BONUS = {
  text: 'Which planet is known as the Red Planet?', type: 'multiple-choice',
  isBonus: true, timeLimit: 20,
  answers: [{ text: 'Venus', isCorrect: false }, { text: 'Mars', isCorrect: true },
    { text: 'Jupiter', isCorrect: false }, { text: 'Saturn', isCorrect: false }]
};

function validateQuiz(body) {
  if (!body || typeof body !== 'object') throw new Error('A quiz is required.');
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const defaultTime = body.defaultTime == null ? 30 : Number(body.defaultTime);
  if (!title || title.length > 150) throw new Error('Use a quiz title of 1–150 characters.');
  if (description.length > 500) throw new Error('Description must be at most 500 characters.');
  if (!Number.isInteger(defaultTime) || defaultTime < 5 || defaultTime > 300) throw new Error('Time must be 5–300 seconds.');
  if (!Array.isArray(body.questions) || !body.questions.length || body.questions.length > 100) throw new Error('Add 1–100 questions.');
  const questions = body.questions.map((q, index) => {
    if (!q || typeof q.text !== 'string' || !q.text.trim() || q.text.trim().length > 1000) throw new Error(`Question ${index + 1} needs text (up to 1000 characters).`);
    if (!['multiple-choice', 'true-false'].includes(q.type)) throw new Error(`Question ${index + 1} has an invalid type.`);
    const timeLimit = q.timeLimit == null ? defaultTime : Number(q.timeLimit);
    if (!Number.isInteger(timeLimit) || timeLimit < 5 || timeLimit > 300) throw new Error(`Question ${index + 1}: time must be 5–300 seconds.`);
    if (!Array.isArray(q.answers) || q.answers.length < 2 || q.answers.length > 4) throw new Error(`Question ${index + 1} needs 2–4 answers.`);
    const answers = q.answers.map(a => {
      if (!a || typeof a.text !== 'string' || !a.text.trim() || a.text.trim().length > 500 || typeof a.isCorrect !== 'boolean') throw new Error(`Question ${index + 1} has an invalid answer.`);
      return { text: a.text.trim(), isCorrect: a.isCorrect };
    });
    if (answers.filter(a => a.isCorrect).length !== 1) throw new Error(`Question ${index + 1} needs exactly one correct answer.`);
    if (new Set(answers.map(a => a.text.toLowerCase())).size !== answers.length) throw new Error(`Question ${index + 1}: answer choices must be different.`);
    if (q.type === 'true-false' && (answers.length !== 2 || answers[0].text.toLowerCase() !== 'true' || answers[1].text.toLowerCase() !== 'false')) throw new Error(`Question ${index + 1}: use only True and False.`);
    return { text: q.text.trim(), type: q.type, timeLimit, isBonus: q.isBonus === true, answers };
  });
  const regularCount = questions.filter(q => !q.isBonus).length;
  if (!regularCount) throw new Error('Add at least one regular question.');
  if (regularCount >= 3 && !questions.some(q => q.isBonus)) questions.push(DEFAULT_BONUS);
  return { title, description, defaultTime, questions };
}

async function insertQuestion(connection, quizId, question, order) {
  const [result] = await connection.execute(
    'INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds) VALUES (?, ?, ?, ?, ?, ?)',
    [quizId, question.text, question.isBonus ? 'BONUS' : 'NORMAL', question.type === 'true-false' ? 'TRUE_FALSE' : 'MULTIPLE_CHOICE', order, question.timeLimit]
  );
  for (const [index, answer] of question.answers.entries()) {
    await connection.execute('INSERT INTO answer_options (question_id, option_text, is_correct, option_order) VALUES (?, ?, ?, ?)',
      [result.insertId, answer.text, answer.isCorrect ? 1 : 0, index]);
  }
}

async function createQuiz(pool, quiz) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute('INSERT INTO quizzes (title, description, default_time_seconds, is_published, updated_at) VALUES (?, ?, ?, 1, NOW())',
      [quiz.title, quiz.description, quiz.defaultTime]);
    for (const [index, question] of quiz.questions.entries()) await insertQuestion(connection, result.insertId, question, index + 1);
    await connection.commit();
    return result.insertId;
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

module.exports = { validateQuiz, createQuiz };
