(() => {
    const socket = window.socket;
    const createRoomButton = document.getElementById("create-room-button");
    const statusMessage = document.getElementById("status-message");
    const quizSelect = document.getElementById("quiz-select");
    const refreshButton = document.getElementById("refresh-quizzes");
    const apiUrl = (window.REVERSE_KAHOOT_API_URL ||
        (window.location.hostname.endsWith(".github.io")
            ? "https://cs4440--reverse-kahoot--dkjmpzy2sfbg.code.run"
            : window.location.origin)).replace(/\/$/, "");
    let firstLoad = true;
    let creating = false;

    function updateCreateButton() {
        createRoomButton.disabled = creating || quizSelect.disabled || !quizSelect.value;
    }

    function finishCreating() {
        creating = false;
        quizSelect.disabled = quizSelect.options.length < 2;
        refreshButton.disabled = false;
        updateCreateButton();
    }

    async function loadQuizzes() {
        const selectedId = firstLoad
            ? new URLSearchParams(window.location.search).get("quizId")
            : quizSelect.value;
        quizSelect.disabled = true;
        refreshButton.disabled = true;
        updateCreateButton();
        statusMessage.textContent = "Loading quizzes...";
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);

        try {
            const response = await fetch(`${apiUrl}/api/quizzes`, { signal: controller.signal });
            if (!response.ok) throw new Error("Could not load quizzes. Check the server and click Refresh quizzes.");
            const quizzes = await response.json();
            if (!Array.isArray(quizzes)) throw new Error("Could not load quizzes. Click Refresh quizzes to try again.");
            const playable = quizzes.filter(quiz => Number.isSafeInteger(Number(quiz.id)) && Number(quiz.id) > 0 && Number(quiz.questionCount) > 0);
            const placeholder = document.createElement("option");
            placeholder.value = "";
            placeholder.textContent = playable.length ? "Select a quiz" : "No quizzes available";
            quizSelect.replaceChildren(placeholder);

            for (const quiz of playable) {
                const option = document.createElement("option");
                option.value = String(quiz.id);
                option.textContent = `${quiz.title} (${quiz.questionCount} question${Number(quiz.questionCount) === 1 ? "" : "s"})`;
                quizSelect.appendChild(option);
            }

            if (selectedId && playable.some(quiz => String(quiz.id) === selectedId)) quizSelect.value = selectedId;
            quizSelect.disabled = !playable.length;
            statusMessage.textContent = !playable.length
                ? "Create a quiz with at least one regular question, then refresh this list."
                : selectedId && !quizSelect.value
                    ? "That quiz is unavailable. Choose another quiz."
                    : "";
            firstLoad = false;
        } catch (error) {
            statusMessage.textContent = error.name === "AbortError"
                ? "Loading quizzes timed out. Click Refresh quizzes to try again."
                : "Could not load quizzes. Check the server and click Refresh quizzes.";
        } finally {
            clearTimeout(timeout);
            refreshButton.disabled = false;
            updateCreateButton();
        }
    }

    function createRoom() {
        statusMessage.textContent = "Creating room...";
        console.log("Sending create room event...");

        socket.timeout(10000).emit("create room", { quizId: Number(quizSelect.value) }, (error, response) => {
            if (error) {
                console.error("Create room timed out:", error);
                statusMessage.textContent = "Server did not respond. Please try again.";
                finishCreating();
                return;
            }

            console.log("Create room response:", response);

            if (!response || !response.ok) {
                console.error("Room creation failed:", response);
                statusMessage.textContent =
                    response?.message || "Could not create room. Please try again.";
                finishCreating();
                return;
            }

            console.log("Room created successfully:", response.roomCode);

            sessionStorage.setItem("roomCode", response.roomCode);
            sessionStorage.setItem("hostToken", response.hostToken);
            sessionStorage.setItem("isHost", "true");

            window.location.href = "lobby.html";
        });
    }

    createRoomButton.addEventListener("click", () => {
        if (creating || quizSelect.disabled || !quizSelect.value) return;
        if (!socket) {
            console.error("window.socket is undefined.");
            statusMessage.textContent = "Could not connect to the room server.";
            return;
        }

        creating = true;
        createRoomButton.disabled = true;
        refreshButton.disabled = true;
        const selectedQuizId = quizSelect.value;
        quizSelect.disabled = true;

        if (socket.connected) {
            createRoom();
            return;
        }

        statusMessage.textContent = "Connecting to server...";

        let connectionTimeout;

        const cleanup = () => {
            clearTimeout(connectionTimeout);
            socket.off("connect", handleConnect);
            socket.off("connect_error", handleConnectionError);
        };

        const handleConnect = () => {
            cleanup();
            console.log("Connected. Now creating room...");
            quizSelect.value = selectedQuizId;
            createRoom();
        };

        const handleConnectionError = (error) => {
            cleanup();
            console.error("Socket connection error:", error);

            statusMessage.textContent =
                "Could not connect to the room server. Please try again.";

            finishCreating();
        };

        socket.once("connect", handleConnect);
        socket.once("connect_error", handleConnectionError);

        connectionTimeout = setTimeout(() => {
            handleConnectionError(new Error("Connection timed out"));
        }, 10000);

        socket.connect();
    });

    quizSelect.addEventListener("change", () => {
        statusMessage.textContent = "";
        updateCreateButton();
    });
    refreshButton.addEventListener("click", loadQuizzes);
    loadQuizzes();
})();
