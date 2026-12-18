export function discover(games, now) {
  return games.filter(g => !g.cancel && !g.finished && g.start > now &&
    !g.mine && g.total < 2 * g.size);
}

export function schedule(games, now, due) {
  const group = g => g.id === due ? 0 :
    !g.cancel && !g.finished && g.start > now ? 1 : 2;
  return games.filter(g => g.mine).sort((a,b) =>
    group(a) - group(b) || (group(a) === 1 ? a.start-b.start : b.start-a.start));
}

export function availableFor(game, player, tier) {
  return game.level === tier && game.start + 3600000 <= player?.cnieUntil;
}
