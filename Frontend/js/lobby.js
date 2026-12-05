(() => {
    const socket = window.socket;
    const joinForm = document.getElementById("join-room-form");
    const roomCodeInput = document.getElementById("room-code-input");
    const joinSection = document.getElementById("join-section");
    const lobbySection = document.getElementById("lobby-section");
    const roomCodeDisplay = document.getElementById("room-code");
    const playerCount = document.getElementById("player-count");
    const playerList = document.getElementById("player-list");
    const waitingMessage = document.getElementById("waiting-message");
    const startButton = document.getElementById("start-button");
    const statusMessage = document.getElementById("status-message");

    let currentRoomCode = null;
    let isHost = false;
    let joinPending = false;

    function showPlayers(players) {
        playerCount.textContent = players.length;
        playerList.replaceChildren();

        players.forEach((player) => {
            const item = document.createElement("li");
            item.classList.add("player-card");

            if (player.isHost) {
                item.classList.add("host-card");
            }

            const avatar = document.createElement("span");
            avatar.classList.add("player-avatar");
            avatar.setAttribute("aria-hidden", "true");
            avatar.textContent = player.name.charAt(0);

            const name = document.createElement("span");
            name.textContent = player.name;
            item.append(avatar, name);

            if (player.isHost) {
                const hostLabel = document.createElement("span");
                hostLabel.classList.add("host-label");
                hostLabel.textContent = "Host";
                item.append(hostLabel);
            }

            playerList.append(item);
        });

        waitingMessage.textContent = players.length > 1
            ? "Waiting for the host to start..."
            : "Waiting for players...";
    }

    function enterLobby(response, hostToken) {
        currentRoomCode = response.roomCode;
        isHost = response.isHost;

        sessionStorage.setItem("roomCode", currentRoomCode);
        sessionStorage.setItem("isHost", String(isHost));

        if (isHost && hostToken) {
            sessionStorage.setItem("hostToken", hostToken);
        } else {
            sessionStorage.removeItem("hostToken");
        }

        joinSection.hidden = true;
        lobbySection.hidden = false;
        roomCodeDisplay.textContent = currentRoomCode;
        document.getElementById("selected-quiz").textContent = response.quizTitle ? `Quiz: ${response.quizTitle}` : "";
        startButton.hidden = !isHost;
        statusMessage.textContent = "";
        showPlayers(response.players);
    }

    function sendJoinRequest(roomCode, hostToken) {
        let playerToken = sessionStorage.getItem("playerToken");

        if (!playerToken) {
            playerToken = crypto.randomUUID();
            sessionStorage.setItem("playerToken", playerToken);
        }

        statusMessage.textContent = "Joining room...";
        socket.timeout(10000).emit("join-room", {
            roomCode,
            playerToken,
            ...(hostToken ? { hostToken } : {})
        }, (error, response) => {
            joinPending = false;

            if (error || !response || !response.ok) {
                statusMessage.textContent =
                    response?.message || "Could not join the room. Please try again.";
                return;
            }

            enterLobby(response, hostToken);
        });
    }

    function joinRoom(roomCode, hostToken = null) {
        if (!socket) {
            statusMessage.textContent = "Could not connect to the room server.";
            return;
        }

        if (joinPending) return;

        const normalizedRoomCode = String(roomCode).trim();
        if (!normalizedRoomCode) {
            statusMessage.textContent = "Enter a room code to join.";
            return;
        }

        joinPending = true;
        if (socket.connected) {
            sendJoinRequest(normalizedRoomCode, hostToken);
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
            sendJoinRequest(normalizedRoomCode, hostToken);
        };
        const handleConnectionError = () => {
            cleanup();
            joinPending = false;
            statusMessage.textContent =
                "Could not connect to the room server. Please try again.";
        };

        socket.once("connect", handleConnect);
        socket.once("connect_error", handleConnectionError);
        connectionTimeout = setTimeout(handleConnectionError, 10000);
        socket.connect();
    }

    joinForm.addEventListener("submit", (event) => {
        event.preventDefault();
        sessionStorage.removeItem("roomCode");
        sessionStorage.removeItem("hostToken");
        sessionStorage.removeItem("isHost");
        isHost = false;
        joinRoom(roomCodeInput.value);
    });

    startButton.addEventListener("click", () => {
        if (!isHost || !currentRoomCode) {
            statusMessage.textContent = "Only the host can start the game.";
            return;
        }

        startButton.disabled = true;
        statusMessage.textContent = "Starting game...";

        socket.timeout(10000).emit(
            "start game",
            { roomCode: currentRoomCode },
            (error, response) => {
                if (error || !response || !response.ok) {
                    statusMessage.textContent =
                        response?.message || "Could not start the game. Please try again.";
                    startButton.disabled = false;
                }
            }
        );
    });

    socket?.on("connect", () => {
        const savedRoomCode = sessionStorage.getItem("roomCode");
        const savedHostToken = sessionStorage.getItem("hostToken");

        if (savedRoomCode && !joinPending) {
            joinRoom(savedRoomCode, savedHostToken);
        }
    });

    socket?.on("lobby updated", (data) => {
        if (data.roomCode === currentRoomCode) {
            showPlayers(data.players);
        }
    });

    socket?.on("game-started", () => {
        window.location.href = "gameplay.html";
    });

    if (socket?.connected) {
        const savedRoomCode = sessionStorage.getItem("roomCode");
        const savedHostToken = sessionStorage.getItem("hostToken");

        if (savedRoomCode) {
            joinRoom(savedRoomCode, savedHostToken);
        }
    }
})();
