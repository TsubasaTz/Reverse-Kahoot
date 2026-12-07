(() => {
    const backendUrl = window.location.hostname.endsWith(".github.io")
    ? "https://cs4440--reverse-kahoot--dkjmpzy2sfbg.code.run"
    : window.location.origin;

    const socket = io(backendUrl);
    window.socket = socket;

    socket.on("connect_error", (error) => {
        console.error("Socket connection failed:", error.message);
    });
})();
