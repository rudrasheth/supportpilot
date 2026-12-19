const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Tiny element builder. Text always goes in through text nodes, never innerHTML, so nothing the
 * model or a visitor writes can become markup on the host page.
 *   h('button', { class: 'send', type: 'submit', onClick: fn }, ['Send'])
 * Attributes: `false`/`null`/`undefined` are skipped, `true` sets a boolean attribute, `on*`
 * functions become event listeners.
 */
export function h(tag, attributes = {}, children = []) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === false || value === null || value === undefined) continue;
    if (name.startsWith('on') && typeof value === 'function') {
      element.addEventListener(name.slice(2).toLowerCase(), value);
    } else {
      element.setAttribute(name, value === true ? '' : String(value));
    }
  }
  append(element, children);
  return element;
}

export function append(parent, children) {
  for (const child of [children].flat()) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return parent;
}

/** A Lucide-style line icon (1.5 stroke) from SVG path data. */
export function icon(paths, label) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  if (label) svg.setAttribute('aria-label', label);
  else svg.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

export const ICONS = {
  close: ['M18 6 6 18', 'm6 6 12 12'],
  send: ['M5 12h14', 'm12 5 7 7-7 7'],
  thumbUp: [
    'M7 10v12',
    'M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z',
  ],
  thumbDown: [
    'M17 14V2',
    'M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z',
  ],
};

const CITATION = /\[(\d+)\]/g;

/**
 * Answer text → nodes, with every [n] turned into a superscript footnote link pointing at
 * `#${idPrefix}-${n}`, like the footnotes of a printed page.
 */
export function renderAnswer(text, idPrefix) {
  const nodes = [];
  let lastIndex = 0;
  for (const match of text.matchAll(CITATION)) {
    if (match.index > lastIndex)
      nodes.push(document.createTextNode(text.slice(lastIndex, match.index)));
    const number = match[1];
    nodes.push(
      h('sup', { class: 'cite' }, [
        h('a', { href: `#${idPrefix}-${number}`, 'aria-label': `Source ${number}` }, [
          `[${number}]`,
        ]),
      ]),
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) nodes.push(document.createTextNode(text.slice(lastIndex)));
  return nodes;
}
