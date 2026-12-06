(() => {
    const socket = window.socket;
    const roomCode = sessionStorage.getItem("roomCode");
    const playerToken = sessionStorage.getItem("playerToken");
    const hostToken = sessionStorage.getItem("hostToken");

    let state = null;
    let submitting = false;

    const questionTypeLabel = document.getElementById("question-type-label");
    const gameContainer = document.querySelector(".game-container");
    const questionText = document.getElementById("question-text");
    const answerContainer = document.getElementById("answer-container");
    const progress = document.getElementById("question-progress");
    const progressBar = document.getElementById("progress-bar");
    const feedbackPanel = document.getElementById("feedback-panel");
    const feedbackTitle = document.getElementById("feedback-title");
    const feedbackMessage = document.getElementById("feedback-message");
    const liveScoreboardList = document.getElementById("live-scoreboard-list");

    function renderLiveScores(entries) {
        liveScoreboardList.replaceChildren();

        if (!entries?.length) {
            const item = document.createElement("li");
            item.textContent = "Waiting for scores...";
            liveScoreboardList.append(item);
            return;
        }

        entries.slice(0, 5).forEach((entry, index) => {
            const item = document.createElement("li");

            const rank = document.createElement("span");
            rank.className = "live-rank";
            rank.textContent = `${index + 1}.`;

            const name = document.createElement("span");
            name.textContent = entry.name;

            const points = document.createElement("span");
            points.className = "live-points";
            points.textContent = new Intl.NumberFormat().format(entry.points);

            item.append(rank, name, points);
            liveScoreboardList.append(item);
        });
    }

    function showFeedback(title, message, style = "") {
        feedbackPanel.hidden = false;
        feedbackPanel.className = style;
        feedbackTitle.textContent = title;
        feedbackMessage.textContent = message;
    }

    function lockAnswers() {
        answerContainer.querySelectorAll(".answer-button").forEach(button => {
            button.disabled = true;
        });
    }

    function displayQuestion(nextState) {
        state = nextState;
        renderLiveScores(state.leaderboard);

        if (state.submitted || state.phase !== "question") {
            submitting = false;
        }

        stopTimer();
        answerContainer.replaceChildren();
        feedbackPanel.hidden = true;

        if (state.phase === "finished") {
            questionTypeLabel.hidden = true;
            gameContainer.classList.remove("bonus-mode");
            questionText.textContent = "Quiz Completed! 🎉";
            progress.textContent = "Quiz Finished!";
            progressBar.style.width = "100%";
            document.getElementById("timer").textContent = "0";

            showFeedback(
                "Well Done!",
                "The room has completed the quiz.",
                "correct"
            );
            sessionStorage.setItem(
                "quizLeaderboard",
                JSON.stringify(state.leaderboard || [])
            );
            setTimeout(() => {
                window.location.href = "scoreboard.html";
            }, 1200);
            return;
        }

        const question = state.question;

        questionText.textContent = question.question;
        questionTypeLabel.hidden = !question.isBonus;
        gameContainer.classList.toggle("bonus-mode", question.isBonus);

        progress.textContent = `Question ${state.questionIndex + 1} of ${state.totalQuestions}`;

        progressBar.style.width = `${((state.questionIndex + 1) / state.totalQuestions) * 100}%`;

        question.answers.forEach((answer, index) => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "answer-button";
            button.textContent = answer;

            button.disabled = submitting || state.submitted || state.phase !== "question";

            button.addEventListener("click", () => selectAnswer(index));
            answerContainer.appendChild(button);
        });

        const title = state.isCorrect ? "Correct! 🎉" : "Incorrect!";
        const style = state.isCorrect ? "correct" : "incorrect";

        if (state.phase === "feedback") {
            document.getElementById("timer").textContent = "0";

            showFeedback(
                state.submitted ? title : "Time's up!",
                `Correct answer: ${question.answers[state.correctAnswer]}. Moving to next question`,
                style
            );
            return;
        }

        if (state.submitted) {
            showFeedback(title, "Waiting for other players...", style);
        } else if (submitting) {
            showFeedback("Submitting...", "Waiting for the server.");
        }

        const remaining = Math.max(
            0,
            Math.ceil((state.deadline - state.serverNow) / 1000)
        );

        const timeUp = () => {
            lockAnswers();

            if (!state.submitted) {
                showFeedback(
                    "Time's up!",
                    "Waiting for the server...",
                    "incorrect"
                );
            }

            // No nextQuestion() here. Wait for the server.
        };

        if (remaining > 0) {
            startTimer(remaining, timeUp);
        } else {
            document.getElementById("timer").textContent = "0";
            timeUp();
        }
    }

    function rejoinGame() {
        if (!roomCode || !playerToken) {
            questionText.textContent = "Create or join a room from the home page first.";
            return;
        }

        socket.timeout(10000).emit("join-room", {
            roomCode,
            playerToken,
            ...(hostToken ? { hostToken } : {})
        }, (error, response) => {
            if (error || !response?.ok) {
                showFeedback(
                    "Could not join",
                    response?.message || "Check your connection.",
                    "incorrect"
                );
                return;
            }

            if (response.gameState) {
                displayQuestion(response.gameState);
            } else {
                showFeedback(
                    "Waiting...",
                    "The host has not started the game yet."
                );
            }
        });
    }

    function selectAnswer(answerIndex) {
        if (
            !socket.connected ||
            !state ||
            submitting ||
            state.submitted ||
            state.phase !== "question"
        ) {
            return;
        }

        submitting = true;
        lockAnswers();

        showFeedback(
            "Submitting...",
            "Sending your answer to the server."
        );

        socket.timeout(10000).emit("submit-answer", {
            questionIndex: state.questionIndex,
            answerIndex
        }, (error, response) => {
            if (error || !response?.ok) {
                submitting = false;

                if (socket.connected) {
                    rejoinGame();
                }
            }
        });
    }

    socket.on("game-state", displayQuestion);
    socket.on("connect", rejoinGame);

    socket.on("disconnect", () => {
        submitting = false;
        stopTimer();
        lockAnswers();

        showFeedback(
            "Disconnected",
            "Reconnecting to the game..."
        );
    });

    if (socket.connected) {
        rejoinGame();
    }
})();