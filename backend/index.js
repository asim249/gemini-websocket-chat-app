const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const WebSocket = require("ws");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 2000;

app.use(cors());
app.use(express.json());

// Gemini setup
const genAI = new GoogleGenerativeAI(process.env.API_KEY);
const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
});

const server = app.listen(PORT, () => {
  console.log(`HTTP server running on http://localhost:${PORT}`);
});

const wss = new WebSocket.Server({ server });

wss.on("connection", (ws) => {
  console.log("WebSocket client connected");

  ws.on("message", async (message) => {
    const { prompt } = JSON.parse(message.toString());

    try {
      ws.send(JSON.stringify({ type: "start" }));

      const result = await model.generateContentStream(prompt);

      for await (const chunk of result.stream) {
        ws.send(
          JSON.stringify({
            type: "chunk",
            content: chunk.text(),
          })
        );
      }

      ws.send(JSON.stringify({ type: "end" }));
    } catch (err) {
      console.error(err);
      ws.send(
        JSON.stringify({
          type: "error",
          message: "Gemini streaming failed",
        })
      );
    }
  });

  ws.on("close", () => {
    console.log("WebSocket client disconnected");
  });
});
