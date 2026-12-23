/** Runs in the page. For every game tile on show: is each line of its name on one line and wholly inside the tile? */
export function tileFit(selector = '.game-tile') {
  const nodes = typeof selector === 'string' ? [...document.querySelectorAll(selector)] : selector;
  return nodes.map(tile => ({ tile, box: tile.getBoundingClientRect() })).filter(({ box }) => box.width > 0).map(({ tile, box }) => {
    const art = tile.querySelector('.tile-art');
    const lines = [...art.querySelectorAll('.tile-wordmark > span, .tile-players, .tile-release-status')].filter(line => line.getClientRects().length);
    const parts = lines.map(line => {
      const range = document.createRange();
      range.selectNodeContents(line);
      return [...range.getClientRects()].filter(part => part.width > 0);
    });
    const inside = part => part.left >= box.left + 2 && part.right <= box.right - 2 && part.top >= box.top && part.bottom <= box.bottom;
    const name = art.querySelector('.tile-wordmark > span');
    const style = getComputedStyle(name);
    return {
      mode: art.dataset.show, width: Math.round(box.width), font: parseFloat(style.fontSize), lines: lines.length,
      // A lock beside "Coming Soon" is a second box on the same line; the words themselves never take two.
      wrapped: parts.some(boxes => boxes.length && Math.max(...boxes.map(b => b.top)) > Math.min(...boxes.map(b => b.bottom))),
      cut: !parts.length || parts.some(boxes => !boxes.length || !boxes.every(inside)),
      family: style.fontFamily, symbol: getComputedStyle(art, '::before').backgroundImage,
    };
  });
}
