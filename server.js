
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

mongoose.connect("mongodb://127.0.0.1:27017/onlinePoll")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log("MongoDB Error:", err.message));


const Poll = require("./models/Poll");

// Add a new poll
app.post("/api/polls", async (req, res) => {
  try {
    const { question, options } = req.body;

    if (
      !question ||
      !question.trim() ||
      !Array.isArray(options) ||
      options.filter(o => typeof o === "string" && o.trim()).length < 2
    ) {
      return res.status(400).json({
        error: "Enter a question and at least two options"
      });
    }

    const poll = await Poll.create({
      question: question.trim(),
      options: options
        .filter(o => typeof o === "string" && o.trim())
        .map(text => ({ text: text.trim(), votes: 0 }))
    });

    res.status(201).json(poll);
  } catch (error) {
    console.error("Add poll error:", error);
    res.status(500).json({ error: error.message });
  }
});

// View all polls
app.get("/api/polls", async (req, res) => {
  try {
    const polls = await Poll.find();
    res.json(polls);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/polls/:id/vote", async (req, res) => {
  try {
    const { optionIndex } = req.body;
    const poll = await Poll.findById(req.params.id);

    if (!poll) {
      return res.status(404).json({ error: "Poll not found" });
    }

    if (
      !Number.isInteger(optionIndex) ||
      optionIndex < 0 ||
      optionIndex >= poll.options.length
    ) {
      return res.status(400).json({ error: "Invalid option" });
    }

   poll.options[optionIndex].votes =
  (poll.options[optionIndex].votes || 0) + 1;

poll.markModified("options");
await poll.save();

console.log("Vote saved:", poll.options[optionIndex].text,
            poll.options[optionIndex].votes);

    res.json(poll);
  } catch (error) {
    console.error("Vote error:", error);
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/polls/:id", async (req, res) => {
  try {
    const { question, options } = req.body;

    const poll = await Poll.findById(req.params.id);

    if (!poll) {
      return res.status(404).json({ error: "Poll not found" });
    }

    poll.question = question.trim();

    poll.options = options.map(text => ({
      text: text.trim(),
      votes: 0
    }));

    await poll.save();

    res.json(poll);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/polls/:id", async (req, res) => {
  try {
    const poll = await Poll.findByIdAndDelete(req.params.id);

    if (!poll) {
      return res.status(404).json({
        error: "Poll not found"
      });
    }

    res.json({
      message: "Poll deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});
app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});