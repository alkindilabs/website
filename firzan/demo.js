// The board in the hero: one blunder, what it allowed, and the better move.
// The line is 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxe5 Qg5 5.Nxf7. Stockfish 19 at depth 22 scores
// 5.Nxf7 about 7 pawns down for White, and gives 5.O-O as best, about half a pawn down.
{
  const START = "r1b1kbnr/pppp1ppp/8/4N1q1/2BnP3/8/PPPP1PPP/RNBQK2R";
  const STEPS = [
    { say: "You are White. The pawn on f7 looks free, and taking it attacks the queen and a rook.", next: "Play the move" },
    { move: ["e5f7"], mark: "blunder", say: "Knight takes f7 is a blunder. The queen simply leaves, and your king is in trouble.", next: "See what it allowed" },
    { move: ["g5g2"], say: "The queen takes on g2 and attacks your rook.", next: "Next move" },
    { move: ["h1f1"], say: "The rook steps aside.", next: "Next move" },
    { move: ["g2e4"], say: "The queen takes on e4 with check.", next: "Next move" },
    { move: ["c4e2"], say: "The bishop blocks. It is the last mistake.", next: "Next move" },
    { move: ["d4f3"], say: "Knight to f3 is mate. Your own pieces hold the king in.", next: "Next move" },
  ];
  const RETRY = { move: ["e1g1", "h1f1"], say: "Castling is Stockfish’s choice here. Black can take the knight, but your king is safe and you are only about half a pawn worse." };
  const FRAME = 100 * 9 / 378, SIDE = 100 * 45 / 378;
  const $ = (id) => document.getElementById(id);
  const at = (square) => [FRAME + SIDE * (square.charCodeAt(0) - 97), FRAME + SIDE * (8 - square[1])];
  const put = (el, square, dx = 0, dy = 0) => {
    const [x, y] = at(square);
    el.style.left = `${x + dx}%`;
    el.style.top = `${y + dy}%`;
  };
  const men = [];
  START.split("/").forEach((row, r) => {
    let file = 0;
    for (const c of row) {
      if (c >= "1" && c <= "8") { file += +c; continue; }
      const el = new Image();
      el.src = `pieces/${c.toLowerCase()}${c < "a" ? "l" : "d"}.svg`;
      el.alt = "";
      men.push({ el, home: "abcdefgh"[file] + (8 - r) });
      file += 1;
    }
  });
  const tints = [document.createElement("i"), document.createElement("i")];
  const mark = new Image();
  mark.className = "mark";
  mark.alt = "";
  $("board").append(...tints, ...men.map((man) => man.el), mark);

  let step = 0, retrying = false;
  function show() {
    const moves = retrying ? [RETRY] : STEPS.slice(1, step + 1);
    const place = new Map(men.map((man) => [man.home, man]));
    for (const { move } of moves) for (const m of move) {
      const man = place.get(m.slice(0, 2));
      place.delete(m.slice(0, 2));
      place.set(m.slice(2), man);
    }
    const standing = new Set(place.values());
    for (const man of men) man.el.hidden = !standing.has(man);
    for (const [square, man] of place) put(man.el, square);
    const now = moves.at(-1);
    const last = now?.move[0];
    tints.forEach((tint, i) => { tint.hidden = !last; if (last) put(tint, last.slice(2 * i, 2 * i + 2)); });
    mark.hidden = !now?.mark;
    if (now?.mark) { mark.src = `marks/${now.mark}.svg`; put(mark, last.slice(2), 7.6, -1.2); }
    const text = retrying ? RETRY.say : STEPS[step].say;
    $("say").textContent = text;
    $("board").setAttribute("aria-label", `Chessboard. ${text}`);
    $("back").disabled = !retrying && step === 0;
    $("next").disabled = !retrying && step === STEPS.length - 1;
    $("next").textContent = retrying ? "Play the blunder" : STEPS[step].next;
    $("retry").disabled = retrying;
  }
  $("next").addEventListener("click", () => { if (retrying) { retrying = false; step = 1; } else step += 1; show(); });
  $("back").addEventListener("click", () => { if (retrying) { retrying = false; step = 0; } else step -= 1; show(); });
  $("retry").addEventListener("click", () => { retrying = true; step = 0; show(); });
  show();
}
