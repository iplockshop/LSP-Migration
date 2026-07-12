const express = require("express");
const { execFile } = require("child_process");

const app = express();
const PORT = 45821;

const KEY_DECODER_PATH =
  "C:\\Users\\Sam's Locksmith\\OneDrive\\Desktop\\Key Decoder-App\\dist\\KeyDecoder.exe";

app.get("/launch-key-decoder", (req, res) => {
  execFile(KEY_DECODER_PATH, (error) => {
    if (error) {
      console.error("Failed to launch Key Decoder:", error);
      return res.status(500).json({ success: false });
    }
    res.json({ success: true });
  });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Locksmith-Pro helper running on http://localhost:${PORT}`);
});
