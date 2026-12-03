(() => {
    const socket = io("http://localhost:3000");
    window.socket = socket;

    socket.on("connect_error", (error) => {
        console.error("Socket connection failed:", error.message);
    });
})();
