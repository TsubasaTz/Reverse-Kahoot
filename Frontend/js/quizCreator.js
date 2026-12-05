const QUIZ_API_URL = (
    window.REVERSE_KAHOOT_API_URL ||
    (window.location.hostname.endsWith('.github.io')
        ? 'https://cs4440--reverse-kahoot--dkjmpzy2sfbg.code.run'
        : window.location.origin)
).replace(/\/$/, '');
const quizForm = document.getElementById('quiz-form');
const questionsList = document.getElementById('questions-list');
const addQuestionButton = document.getElementById('add-question');
const formStatus = document.getElementById('form-status');
let questionNumber = 0;
let saving = false;

function updateQuestionNumbers() {
    const cards = [...questionsList.children];
    cards.forEach((card, index) => {
        card.querySelector('h3').textContent = `Question ${index + 1}`;
        card.querySelector('.remove-button').disabled = cards.length === 1;
    });
    addQuestionButton.disabled = cards.length >= 100;
}

function createAnswerRow(questionId, optionIndex, value = '') {
    const row = document.createElement('div');
    row.className = 'answer-row';

    const correctRadio = document.createElement('input');
    correctRadio.type = 'radio';
    correctRadio.name = `correct-${questionId}`;
    correctRadio.value = optionIndex;
    correctRadio.title = `Mark answer ${optionIndex + 1} as correct`;
    correctRadio.setAttribute('aria-label', correctRadio.title);
    if (optionIndex === 0) correctRadio.checked = true;

    const answerInput = document.createElement('input');
    answerInput.type = 'text';
    answerInput.className = 'answer-input';
    answerInput.placeholder = `Answer ${optionIndex + 1}`;
    answerInput.value = value;
    answerInput.maxLength = 500;
    answerInput.required = optionIndex < 2;

    row.append(correctRadio, answerInput);
    return row;
}

function addQuestion() {
    if (questionsList.children.length >= 100) return;
    questionNumber += 1;
    const questionId = questionNumber;
    const card = document.createElement('article');
    card.className = 'question-card';
    card.dataset.questionId = questionId;

    card.innerHTML = `
        <div class="question-heading">
            <h3>Question ${questionId}</h3>
            <button class="remove-button" type="button">Remove</button>
        </div>
        <div class="question-meta">
            <label>
                Question type
                <select class="question-type">
                    <option value="multiple-choice">Multiple choice</option>
                    <option value="true-false">True / False</option>
                </select>
            </label>
            <label>
                Time limit (seconds)
                <input class="question-time" type="number" min="5" max="300" placeholder="Use default time">
            </label>
        </div>
        <label class="bonus-toggle">
            <input class="question-bonus" type="checkbox"> Use as a bonus question
        </label>
        <label>
            Question text
            <textarea class="question-text" maxlength="1000" required
                placeholder="Write your question here"></textarea>
        </label>
        <div class="answers-list"></div>
        <small>Select the radio button beside the correct answer.</small>
    `;

    const answersList = card.querySelector('.answers-list');
    for (let index = 0; index < 4; index += 1) {
        answersList.appendChild(createAnswerRow(questionId, index));
    }

    card.querySelector('.remove-button').addEventListener('click', () => {
        if (questionsList.children.length > 1) card.remove();
        updateQuestionNumbers();
    });

    card.querySelector('.question-type').addEventListener('change', (event) => {
        const inputs = [...card.querySelectorAll('.answer-input')];
        const radioButtons = [...card.querySelectorAll('input[type="radio"]')];
        const isTrueFalse = event.target.value === 'true-false';

        inputs.forEach((input, index) => {
            if (isTrueFalse) {
                input.value = index === 0 ? 'True' : index === 1 ? 'False' : '';
                input.disabled = index > 1;
                input.readOnly = index < 2;
                input.closest('.answer-row').hidden = index > 1;
                input.required = index < 2;
            } else {
                input.disabled = false;
                input.readOnly = false;
                input.closest('.answer-row').hidden = false;
                input.value = index < 2 ? input.value : '';
                input.required = index < 2;
            }
        });

        radioButtons.forEach((radio, index) => {
            radio.disabled = isTrueFalse && index > 1;
        });
        if (!radioButtons.some(radio => radio.checked && !radio.disabled)) {
            radioButtons.forEach((radio, index) => { radio.checked = index === 0; });
        }
    });

    questionsList.appendChild(card);
    updateQuestionNumbers();
}

function collectQuestions() {
    return [...questionsList.querySelectorAll('.question-card')].map((card) => {
        const answerInputs = [...card.querySelectorAll('.answer-input')];
        const radioButtons = [...card.querySelectorAll('input[type="radio"]')];
        const answers = answerInputs
            .map((input, index) => ({
                text: input.disabled ? '' : input.value.trim(),
                isCorrect: radioButtons[index].checked
            }))
            .filter((answer) => answer.text);

        return {
            text: card.querySelector('.question-text').value.trim(),
            type: card.querySelector('.question-type').value,
            timeLimit: card.querySelector('.question-time').value ? Number(card.querySelector('.question-time').value) : null,
            isBonus: card.querySelector('.question-bonus').checked,
            answers
        };
    });
}

quizForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (saving) return;
    formStatus.className = '';
    formStatus.textContent = 'Saving quiz...';
    const saveButton = quizForm.querySelector('button[type="submit"]');

    const payload = {
        title: document.getElementById('quiz-title').value.trim(),
        description: document.getElementById('quiz-description').value.trim(),
        defaultTime: Number(document.getElementById('default-time').value),
        questions: collectQuestions()
    };

    try {
        if (!payload.title) throw new Error('Enter a quiz title.');
        if (!payload.questions.some(question => !question.isBonus)) {
            throw new Error('Add at least one regular question.');
        }
        payload.questions.forEach((question, index) => {
            if (!question.text) throw new Error(`Question ${index + 1} needs text.`);
            if (question.answers.length < 2) throw new Error(`Question ${index + 1} needs at least two answers.`);
            if (question.answers.filter(answer => answer.isCorrect).length !== 1) {
                throw new Error(`Question ${index + 1}: enter text for the selected correct answer.`);
            }
        });
        saving = true;
        saveButton.disabled = true;
        const response = await fetch(`${QUIZ_API_URL}/api/quizzes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => {
            throw new Error('Could not save quiz. Check your connection and try again.');
        });

        if (!response.ok) throw new Error(result.error || 'Could not save quiz');

        formStatus.className = 'success';
        formStatus.textContent = 'Quiz saved! ';
        const link = document.createElement('a');
        link.href = `quizMaker.html?quizId=${result.quizId}`;
        link.textContent = 'Create a room with this quiz';
        formStatus.appendChild(link);
    } catch (error) {
        console.error(error);
        formStatus.className = 'error';
        formStatus.textContent = error.message;
    } finally {
        saving = false;
        saveButton.disabled = false;
    }
});

addQuestionButton.addEventListener('click', addQuestion);
addQuestion();

