
const express = require("express");
const cors = require("cors");

const app = express();
// const PORT = 5000;
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Replace this with your actual cricket API URL.
const API_URL = "https://sportscore.com/api/v1/fixtures/?sport=cricket";

app.get("/", (req, res) => {
  res.send("Krikbuzz Live Backend is running!");
});

app.get("/api/matches", async (req, res) => {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(`Cricket API error: ${response.status}`);
    }

    const data = await response.json();

    // Support common API response formats.
    const rawMatches = Array.isArray(data)
      ? data
      : Array.isArray(data.matches)
      ? data.matches
      : Array.isArray(data.data)
      ? data.data
      : Array.isArray(data.fixtures)
      ? data.fixtures
      : [];

    const matches = rawMatches.map((match, index) => {
      const rawStatus = String(
        match.matchStatus ||
        match.status ||
        match.statusText ||
        ""
      ).toLowerCase();

      const isLive =
        rawStatus.includes("live") ||
        rawStatus.includes("in progress") ||
        rawStatus.includes("inprogress") ||
        rawStatus.includes("innings");

      const isCompleted =
        rawStatus.includes("finished") ||
        rawStatus.includes("completed") ||
        rawStatus.includes("ended") ||
        rawStatus.includes("result") ||
        rawStatus.includes("abandoned");

      const matchDate = new Date(match.date || match.time);
      const hasValidDate = !Number.isNaN(matchDate.getTime());

      const isUpcoming =
        !isLive &&
        !isCompleted &&
        hasValidDate &&
        matchDate.getTime() > Date.now();

      return {
        id: match.id || match.matchUrl || String(index),
        homeTeam: match.homeTeam || match.home || "",
        awayTeam: match.awayTeam || match.away || "",
        homeLogo: match.homeLogo || match.home_logo || "",
        awayLogo: match.awayLogo || match.away_logo || "",
        homeScore: match.homeScore || match.home_score_text || "",
        awayScore: match.awayScore || match.away_score_text || "",
        status: isLive
          ? "live"
          : isCompleted
          ? "completed"
          : isUpcoming
          ? "upcoming"
          : "unknown",
        matchStatus: rawStatus,
        statusText: match.statusText || "",
        isLive,
        isCompleted,
        isUpcoming,
        date: match.date || match.time || "",
        tournament: match.tournament || match.competition || "",
        venue: match.venue || "",
        result: match.result || match.result_text || "",
        matchUrl: match.matchUrl || match.url || "",
        homeInnings: match.homeInnings || match.home_innings || [],
        awayInnings: match.awayInnings || match.away_innings || []
      };
    });

    res.json({
      success: true,
      total: matches.length,
      matches
    });

  } catch (error) {
    console.error("Error fetching matches:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch cricket matches.",
      error: error.message
    });
  }
});

// app.listen(PORT, () => {
//   console.log(`Krikbuzz Live backend running at http://localhost:${PORT}`);
// });
app.listen(PORT, () => {
  console.log(`Krikbuzz Live backend running on port ${PORT}`);
});
