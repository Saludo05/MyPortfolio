(function () {
  const PARAGRAPHS = {
    easy: [
      "Learning to type quickly takes daily practice and calm focus. Keep your eyes on the screen and let your fingers find each key naturally. Speed grows when accuracy comes first.",
      "A good keyboard habit helps students finish school projects faster. Sit up straight, relax your shoulders, and press each letter cleanly. Every word brings your race car closer to the finish line.",
      "Coding is like solving a fun puzzle with logic and creativity. Start with small steps, test your ideas often, and never be afraid of making mistakes along the way."
    ],
    medium: [
      "Technology connects classrooms around the world and turns curious learners into builders. Whether you are designing a game, writing a science report, or debugging JavaScript, strong typing skills save valuable time every single day.",
      "Great programmers do not just write code fast; they think clearly about how each piece fits together. Practicing with full paragraphs trains both your rhythm and your concentration under pressure.",
      "When a browser loads a web page, HTML builds the structure, CSS adds colors and layout, and JavaScript brings everything to life. Together they power millions of interactive apps across the internet."
    ],
    hard: [
      "Real-time multiplayer games rely on rapid communication between clients and servers over persistent connections. Every keystroke, progress update, and leaderboard change must stay synchronized smoothly so players across different devices experience the exact same race.",
      "Mastering touch typing requires discipline, steady pacing, and resistance to rushing through difficult punctuation or unfamiliar vocabulary. Champions maintain high accuracy first, allowing muscle memory to unlock effortless speed over longer passages.",
      "Modern software engineering blends thoughtful architecture with clean, readable code. Organizing files into clear modules makes projects easier to test, maintain, and scale as new features are introduced."
    ],
    code: [
      "const players = rooms.filter((room) => room.status === 'racing'); function getSpeed(chars, sec) { return Math.round((chars / 5) / (sec / 60)); }",
      "async function joinLobby(code, name) { const res = await fetch('/health'); if (!res.ok) throw new Error('Offline'); return { code, name, ready: true }; }",
      "document.querySelectorAll('.lane-car').forEach((car, index) => { car.style.left = `${index * 15}%`; car.classList.add('boosting'); });"
    ]
  };

  function getRandomParagraph(difficulty = "medium", previousText = "") {
    const pool = PARAGRAPHS[difficulty] || PARAGRAPHS.medium;
    if (pool.length === 1) return pool[0];

    let candidate = pool[Math.floor(Math.random() * pool.length)];
    while (candidate === previousText) {
      candidate = pool[Math.floor(Math.random() * pool.length)];
    }
    return candidate;
  }

  window.TypingRacerParagraphs = {
    PARAGRAPHS,
    getRandomParagraph
  };
})();
