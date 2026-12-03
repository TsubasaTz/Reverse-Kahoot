(() => {
    let currentQuestionIndex = 0;
    let hasSubmitted = false;
    let autoNextTimeout = null;

    const questionTypeLabel = document.getElementById("question-type-label");
    const gameContainer = document.querySelector(".game-container");
    const questionText = document.getElementById("question-text");
    const answerContainer = document.getElementById("answer-container");
    const progress = document.getElementById("question-progress");
    const progressBar = document.getElementById("progress-bar");
    const feedbackPanel = document.getElementById("feedback-panel");
    const feedbackTitle = document.getElementById("feedback-title");
    const feedbackMessage = document.getElementById("feedback-message");

    const gameQuestions = questions.flatMap((question, index) => {
        const sequence = [{ ...question, isBonus: false }];
        const regularQuestionCount = index + 1;

        if (regularQuestionCount % 3 === 0) {
            const bonusQuestion = bonusQuestions[regularQuestionCount / 3 - 1];

            if (bonusQuestion) {
                sequence.push({ ...bonusQuestion, isBonus: true });
            }
        }

        return sequence;
    });

    function displayQuestion() {
        clearTimeout(autoNextTimeout);
        stopTimer();

        const question = gameQuestions[currentQuestionIndex];
        if (!question) {
            finishQuiz();
            return;
        }

        hasSubmitted = false;
        questionText.textContent = question.question;
        progress.textContent =
            `Question ${currentQuestionIndex + 1} of ${gameQuestions.length}`;
        progressBar.style.width =
            `${((currentQuestionIndex + 1) / gameQuestions.length) * 100}%`;
        answerContainer.replaceChildren();
        feedbackPanel.hidden = true;
        feedbackPanel.className = "";
        questionTypeLabel.hidden = !question.isBonus;
        gameContainer.classList.toggle("bonus-mode", question.isBonus);

        question.answers.forEach((answer, index) => {
            const button = document.createElement("button");
            button.textContent = answer;
            button.className = "answer-button";
            button.type = "button";
            button.addEventListener("click", () => selectAnswer(index));
            answerContainer.appendChild(button);
        });

        startTimer(question.timeLimit, () => {
            if (hasSubmitted) return;

            hasSubmitted = true;
            lockAnswers();
            showFeedback(
                "Time's up!",
                "You didn't answer in time. Moving to the next question...",
                "incorrect"
            );
            scheduleNextQuestion();
        });
    }

    function selectAnswer(index) {
        if (hasSubmitted) return;

        hasSubmitted = true;
        lockAnswers();

        const question = gameQuestions[currentQuestionIndex];
        if (index === question.correctAnswer) {
            const title = question.isBonus
                ? "Bonus completed! 🎉"
                : "Correct! 🎉";
            const message = question.isBonus
                ? "You answered correctly and earned a random power-up!"
                : "Great job! You got the answer right.";

            showFeedback(title, message, "correct");
        } else {
            showFeedback(
                "Incorrect!",
                "Better luck on the next question!",
                "incorrect"
            );
        }

        scheduleNextQuestion();
    }

    function lockAnswers() {
        stopTimer();
        answerContainer.querySelectorAll(".answer-button").forEach((button) => {
            button.disabled = true;
        });
    }

    function showFeedback(title, message, style) {
        feedbackPanel.hidden = false;
        feedbackPanel.className = style;
        feedbackTitle.textContent = title;
        feedbackMessage.textContent = message;
    }

    function scheduleNextQuestion() {
        clearTimeout(autoNextTimeout);
        autoNextTimeout = setTimeout(nextQuestion, 2000);
    }

    function nextQuestion() {
        clearTimeout(autoNextTimeout);
        stopTimer();
        currentQuestionIndex++;
        displayQuestion();
    }

    function finishQuiz() {
        clearTimeout(autoNextTimeout);
        stopTimer();
        questionTypeLabel.hidden = true;
        gameContainer.classList.remove("bonus-mode");
        questionText.textContent = "Quiz Completed! 🎉";
        answerContainer.replaceChildren();
        feedbackPanel.hidden = false;
        feedbackPanel.className = "correct";
        feedbackTitle.textContent = "Well Done!";
        feedbackMessage.textContent =
            "You have completed all the questions. Thanks for playing Reverse Kahoot!";
        progress.textContent = "Quiz Finished!";
        progressBar.style.width = "100%";
    }

    displayQuestion();
})();
