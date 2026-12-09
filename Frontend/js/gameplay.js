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
    const activateButton = document.getElementById("powerup-activate");
    const targetSelect = document.getElementById("powerup-target");
    const targetLabel = document.getElementById("powerup-target-label");
    const effectsLabel = document.getElementById("powerup-effects");
    const powerupStatus = document.getElementById("powerup-status");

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
        // Server owns items and active effects; never award them in the browser.
        window.bonusPowerups.syncInventory(state.powerUp?.inventory ?? null);
        renderPowerupControls();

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

    function renderPowerupControls() {
        const powerUp = state?.powerUp;
        const type = powerUp?.inventory;
        activateButton.hidden = !type;
        activateButton.disabled = !powerUp?.canActivate || !socket.connected;

        const showTargets = type === "BLUE_SHELL";
        targetSelect.hidden = !showTargets;
        targetLabel.hidden = !showTargets;
        const oldTarget = targetSelect.value;
        targetSelect.replaceChildren();
        (powerUp?.targets || []).forEach(target => {
            const option = document.createElement("option");
            option.value = target.id;
            option.textContent = target.name;
            targetSelect.append(option);
        });
        if ([...targetSelect.options].some(option => option.value === oldTarget)) {
            targetSelect.value = oldTarget;
        }
        if (showTargets && targetSelect.options.length === 0) {
            activateButton.disabled = true;
        }

        const effects = [];
        if (powerUp?.multiplierQueued) {
            effects.push(`${powerUp.nextMultiplier}× next regular question`);
        }
        if (powerUp?.shieldRoundsLeft > 0) {
            effects.push(`Shield: ${powerUp.shieldRoundsLeft} regular question(s) left`);
        }
        if (powerUp?.debuffNextQuestion) {
            effects.push("Blue Shell debuff: 0.5× next regular question");
        }
        effectsLabel.textContent = effects.length
            ? `Active effects: ${effects.join(" • ")}`
            : "No active effects";
    }

    activateButton.addEventListener("click", () => {
        if (!state?.powerUp?.canActivate || !socket.connected) return;
        const targetId = state.powerUp.inventory === "BLUE_SHELL"
            ? targetSelect.value
            : null;
        activateButton.disabled = true;
        powerupStatus.textContent = "Activating...";
        socket.timeout(10000).emit("activate-powerup", { targetId }, (error, response) => {
            if (error || !response?.ok) {
                powerupStatus.textContent = response?.message || "Activation failed. Try again.";
                renderPowerupControls();
                return;
            }
            const result = response.outcome;
            if (result.type === "MULTIPLIER") {
                powerupStatus.textContent = `Multiplier ready: ${result.multiplier}×`;
            } else if (result.type === "SHIELD") {
                powerupStatus.textContent = "Shield activated for two regular questions!";
            } else {
                powerupStatus.textContent = result.blocked
                    ? "Blue Shell hit a shield and was blocked!"
                    : "Blue Shell applied to your target!";
            }
        });
    });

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