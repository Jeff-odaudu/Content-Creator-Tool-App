require("dotenv").config({ path: __dirname + "/.env" });

const express = require("express");
const cors = require("cors");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const audioDir = path.join(__dirname, "audio");
app.use("/audio", express.static(audioDir));

if (!fs.existsSync(audioDir)) {
  fs.mkdirSync(audioDir);
}

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const ELEVEN_API_KEY = process.env.ELEVEN_API_KEY;
const VOICE_ID = process.env.VOICE_ID;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

if (!OPENAI_API_KEY) {
  console.error("❌ Missing OPENAI_API_KEY");
  process.exit(1);
}

console.log("✅ Server running with API key loaded");

/* =========================
   GENERATE SCRIPT (NEW OPENAI API)
========================= */
app.post("/generate", async (req, res) => {
  const { topic } = req.body;

  if (!topic) {
    return res.status(400).json({ error: "Topic required" });
  }

  try {
    const response = await axios.post(
      "https://api.openai.com/v1/responses",
      {
        model: "gpt-4.1-mini",
        input: `Write a viral short-form video script about: ${topic}`
      },
      {
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    // Extract text safely from Responses API
    const script =
      response.data.output?.[0]?.content?.[0]?.text;

    if (!script) {
      return res.status(500).json({
        error: "No script returned from OpenAI"
      });
    }

    res.json({ result: script });

  } catch (err) {
    console.error("🔥 OPENAI ERROR:");
    console.error(err.response?.data || err.message);

    return res.status(500).json({
      error:
        err.response?.data?.error?.message ||
        err.message ||
        "OpenAI request failed"
    });
  }
});

/* =========================
   GENERATE AUDIO (UNCHANGED)
========================= */
app.post("/generate-audio", async (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ error: "Text required" });
  }

  try {
    const response = await axios({
      method: "POST",
      url: `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
      headers: {
        "xi-api-key": ELEVEN_API_KEY,
        "Content-Type": "application/json",
        Accept: "audio/mpeg"
      },
      data: {
        text,
        model_id: "eleven_monolingual_v1"
      },
      responseType: "arraybuffer"
    });

    const fileName = `${uuidv4()}.mp3`;
    const filePath = path.join(audioDir, fileName);

    await fs.promises.writeFile(filePath, response.data);

    res.json({
      audioUrl: `${BASE_URL}/audio/${fileName}`
    });

  } catch (err) {
    console.error("🔥 ELEVENLABS ERROR:");
    console.error(err.response?.data || err.message);

    return res.status(500).json({
      error: "Audio generation failed"
    });
  }
});

/* =========================
   START SERVER
========================= */
app.listen(PORT, () => {
  console.log(`🚀 Server running at ${BASE_URL}`);
});