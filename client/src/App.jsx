
import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000/api/matches";

function getMatchStatus(match) {
  const status = String(
    match.matchStatus || match.status || match.statusText || ""
  ).toLowerCase();

  // Check completed first so a result is never shown as live.
  if (
    ["completed", "finished", "ended", "result", "abandoned"].some((s) =>
      status.includes(s)
    )
  ) {
    return "completed";
  }

  if (
    match.isLive === true ||
    ["live", "in progress", "inprogress", "1st innings", "2nd innings"].some(
      (s) => status.includes(s)
    )
  ) {
    return "live";
  }

  if (
    match.isUpcoming === true ||
    ["upcoming", "scheduled", "not started", "fixture", "yet to start"].some(
      (s) => status.includes(s)
    )
  ) {
    return "upcoming";
  }

  // Use the date only when the provider has not supplied a clear status.
  const matchDate = new Date(match.date);
  if (!Number.isNaN(matchDate.getTime()) && matchDate.getTime() > Date.now()) {
    return "upcoming";
  }

  return "unknown";
}

function formatDate(dateValue) {
  if (!dateValue) return "Date not available";

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return dateValue;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function TeamRow({ name, logo, score }) {
  return (
    <div className="team-row">
      <div className="team-info">
        {logo ? (
          <img
            className="team-logo"
            src={logo}
            alt={`${name || "Team"} logo`}
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="team-logo-placeholder">🏏</div>
        )}
        <span className="team-name">{name || "Team not available"}</span>
      </div>
      <strong className="team-score">{score || "—"}</strong>
    </div>
  );
}

function MatchCard({ match, onOpen }) {
  const status = getMatchStatus(match);

  return (
    <article className="match-card">
      <div className="match-card-top">
        <span className="match-type">{match.matchType || match.format || "CRICKET"}</span>
        <span className={`status-badge ${status}`}>
          {status === "unknown" ? "STATUS N/A" : status.toUpperCase()}
        </span>
      </div>

      <h3 className="match-title">
        {match.homeTeam || "Team 1"} vs {match.awayTeam || "Team 2"}
      </h3>

      <p className="match-tournament">
        {match.tournament || match.competition || "Cricket Match"}
      </p>

      <p className="match-date">{formatDate(match.date)}</p>

      <div className="match-teams">
        <TeamRow
          name={match.homeTeam}
          logo={match.homeLogo}
          score={match.homeScore}
        />
        <TeamRow
          name={match.awayTeam}
          logo={match.awayLogo}
          score={match.awayScore}
        />
      </div>

      {match.venue && (
        <p className="match-venue">📍 {match.venue}</p>
      )}

      {match.result && <p className="match-result">{match.result}</p>}

      <button className="match-details-link" onClick={() => onOpen(match)}>
        View Match Summary →
      </button>
    </article>
  );
}

function MatchSummary({ match, onClose }) {
  if (!match) return null;

  const homeInnings = Array.isArray(match.homeInnings)
    ? match.homeInnings
    : [];
  const awayInnings = Array.isArray(match.awayInnings)
    ? match.awayInnings
    : [];

  const innings = [
    ...homeInnings.map((item) => ({
      ...item,
      team: match.homeTeam || "Home team",
    })),
    ...awayInnings.map((item) => ({
      ...item,
      team: match.awayTeam || "Away team",
    })),
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <section
        className="match-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Match summary"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <p className="modal-eyebrow">KRIKBUZZ LIVE</p>
        <h2>Match Summary</h2>
        <p className="modal-match-name">
          {match.homeTeam || "Team 1"} vs {match.awayTeam || "Team 2"}
        </p>

        <div className={`modal-status ${getMatchStatus(match)}`}>
          {getMatchStatus(match).toUpperCase()}
        </div>

        <h3>Match Details</h3>
        <div className="detail-row">
          <span>Tournament</span>
          <strong>{match.tournament || match.competition || "Not available"}</strong>
        </div>
        <div className="detail-row">
          <span>Date and time</span>
          <strong>{formatDate(match.date)}</strong>
        </div>
        <div className="detail-row">
          <span>Venue</span>
          <strong>{match.venue || "Not available"}</strong>
        </div>
        <div className="detail-row">
          <span>Match status</span>
          <strong>{match.result || match.statusText || "Not available"}</strong>
        </div>

        <h3>Team Scores</h3>
        <div className="detail-row">
          <span>{match.homeTeam || "Home team"}</span>
          <strong>{match.homeScore || "Score not available"}</strong>
        </div>
        <div className="detail-row">
          <span>{match.awayTeam || "Away team"}</span>
          <strong>{match.awayScore || "Score not available"}</strong>
        </div>

        <h3>Innings Summary</h3>
        {innings.length > 0 ? (
          innings.map((item, index) => (
            <div className="innings-row" key={index}>
              <strong>{item.team}</strong>
              <span>
                {item.runs ?? "—"}/{item.wickets ?? "—"} (
                {item.overs ?? "—"} overs)
              </span>
            </div>
          ))
        ) : (
          <p className="no-innings">
            Innings details are not available for this match.
          </p>
        )}

        {/* {Array.isArray(match.commentary) && match.commentary.length > 0 && (
          <>
            <h3>Recent Commentary</h3>
            {match.commentary.slice(0, 10).map((item, index) => (
              <p className="commentary-row" key={index}>
                {item.text || item.commentary || JSON.stringify(item)}
              </p>
            ))}
          </>
        )}

        <p className="provider-note">
          Ball-by-ball commentary and detailed scorecards are displayed only
          when supplied by the cricket data provider.
        </p> */}

        <button className="close-summary-btn" onClick={onClose}>
          Close Match Summary
        </button>
      </section>
    </div>
  );
}

export default function App() {
  const [matches, setMatches] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchMatches = useCallback(async () => {
    try {
      setError("");
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.matches)) {
        throw new Error("The API response does not contain a matches array.");
      }

      setMatches(data.matches);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        "Unable to load matches. Check that your backend is running on port 5000."
      );
      console.error("Fetching matches failed:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatches();
    const interval = setInterval(fetchMatches, 60000);
    return () => clearInterval(interval);
  }, [fetchMatches]);

  const counts = useMemo(() => {
    return matches.reduce(
      (result, match) => {
        const status = getMatchStatus(match);
        result.total += 1;
        if (status === "live") result.live += 1;
        if (status === "upcoming") result.upcoming += 1;
        if (status === "completed") result.completed += 1;
        return result;
      },
      { total: 0, live: 0, upcoming: 0, completed: 0 }
    );
  }, [matches]);

  const filteredMatches = useMemo(() => {
    const term = search.trim().toLowerCase();

    return matches.filter((match) => {
      const status = getMatchStatus(match);

      const matchesFilter =
        activeFilter === "all" ||
        status === activeFilter;

      const searchableText = [
        match.homeTeam,
        match.awayTeam,
        match.tournament,
        match.competition,
        match.venue,
        match.matchType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchableText.includes(term);
    });
  }, [matches, activeFilter, search]);

  const filters = [
    { id: "all", label: "All Matches" },
    { id: "live", label: "Live" },
    { id: "upcoming", label: "Upcoming" },
    { id: "completed", label: "Completed" },
  ];

  return (
    <>
      <header className="navbar">
        <a className="brand" href="#home">
          <span className="brand-icon">K</span>
          <span>KRIKBUZZ <b>LIVE</b></span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#scores">Live Scores</a>
          <a href="#about">About</a>
        </nav>

        <button className="refresh-btn" onClick={fetchMatches}>
          ↻ Refresh
        </button>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="eyebrow">YOUR CRICKET DESTINATION</p>
            <h1>
              Every Match.
              <br />
              <span>Every Moment.</span>
            </h1>
            <p>
              Follow cricket scores, upcoming fixtures and completed match
              results. Stay connected with the game you love.
            </p>
            <a className="explore-btn" href="#scores">
              Explore Matches →
            </a>
          </div>

          <div className="hero-side">
            <div className="hero-ball">🏏</div>
            <h3>LIVE THE GAME</h3>
            <p>Scores • Fixtures • Results</p>
          </div>
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <span className="stat-icon">🏏</span>
            <div><strong>{counts.total}</strong><p>Total Matches</p></div>
            <small>Matches returned by the API</small>
          </div>
          <div className="stat-card">
            <span className="stat-icon">🔴</span>
            <div><strong>{counts.live}</strong><p>Live Matches</p></div>
            <small>Matches currently in progress</small>
          </div>
          <div className="stat-card">
            <span className="stat-icon">🗓️</span>
            <div><strong>{counts.upcoming}</strong><p>Upcoming Matches</p></div>
            <small>Matches not yet started</small>
          </div>
          <div className="stat-card">
            <span className="stat-icon">🏆</span>
            <div><strong>{counts.completed}</strong><p>Completed Matches</p></div>
            <small>Matches with a result</small>
          </div>
        </section>

        <section className="match-centre" id="scores">
          <div className="section-heading">
            <div>
              <p className="eyebrow">CRICKET ACTION</p>
              <h2>Match <span>Centre</span></h2>
              <p>All available cricket match information in one place.</p>
            </div>
            <button className="refresh-btn" onClick={fetchMatches}>
              ↻ Refresh Scores
            </button>
          </div>

          <div className="provider-info">
            <strong>About these scores:</strong>
            <p>
              Match information is provided by the cricket data provider.
              Data availability and update speed depend on the provider.
            </p>
          </div>

          <div className="filter-search-row">
            <div className="filter-buttons">
              {filters.map((filter) => (
                <button
                  key={filter.id}
                  className={activeFilter === filter.id ? "active" : ""}
                  onClick={() => setActiveFilter(filter.id)}
                >
                  {filter.label}
                  {filter.id === "live" && ` (${counts.live})`}
                  {filter.id === "upcoming" && ` (${counts.upcoming})`}
                  {filter.id === "completed" && ` (${counts.completed})`}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search team, match or tournament..."
              aria-label="Search matches"
            />
          </div>

          {lastUpdated && (
            <p className="last-updated">
              Last updated: {lastUpdated.toLocaleTimeString("en-IN")}
            </p>
          )}

          {loading && <p className="loading-message">Loading cricket matches...</p>}

          {!loading && error && (
            <div className="error-message">
              <p>{error}</p>
              <button onClick={fetchMatches}>Try Again</button>
            </div>
          )}

          {!loading && !error && filteredMatches.length === 0 && (
            <div className="empty-state">
              <span>🏏</span>
              <h3>No {activeFilter === "all" ? "" : activeFilter} matches found</h3>
              <p>
                {activeFilter === "upcoming"
                  ? "The provider has not returned any upcoming fixtures. Try refreshing later."
                  : "Try another filter or search term."}
              </p>
              {activeFilter !== "all" && (
                <button onClick={() => setActiveFilter("all")}>
                  Show All Matches
                </button>
              )}
            </div>
          )}

          <div className="matches-grid">
            {filteredMatches.map((match, index) => (
              <MatchCard
                key={match.id || match.matchUrl || index}
                match={match}
                onOpen={setSelectedMatch}
              />
            ))}
          </div>
        </section>

        <section className="about-section" id="about">
          <p className="eyebrow">ABOUT KRIKBUZZ LIVE</p>
          <h2>Stay connected with cricket.</h2>
          <p>
            Follow live matches, upcoming fixtures and completed results in
            one place.
          </p>
        </section>
      </main>

      <footer className="footer">
        © {new Date().getFullYear()} Krikbuzz Live. Cricket, every moment.
      </footer>

      {selectedMatch && (
        <MatchSummary
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
        />
      )}
    </>
  );
}
