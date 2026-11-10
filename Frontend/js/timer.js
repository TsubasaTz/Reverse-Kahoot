
let timerInterval = null;
let timeLeft = 30;

function startTimer(seconds, onTimeUp) {
    stopTimer();

    timeLeft = seconds;
    updateTimerDisplay();

    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();

        if (timeLeft <= 0) {
            stopTimer();
            onTimeUp();
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function updateTimerDisplay() {
    const timerElement = document.getElementById("timer");

    timerElement.textContent = timeLeft;

    timerElement.classList.remove("warning", "danger");

    if (timeLeft <= 5) {
        timerElement.classList.add("danger");
    } else if (timeLeft <= 10) {
        timerElement.classList.add("warning");
    }
}
