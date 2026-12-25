// @ts-check
/**
 * Reads the YAML frontmatter of a skill, agent or rule file.
 *
 * It understands the subset those files use: scalars, booleans, lists (block
 * or inline), one level of nested keys, and folded or literal text. Anything
 * else is reported as an error instead of being guessed at.
 */

const FENCE = '---';
const TOP_LEVEL_KEY = /^([A-Za-z0-9_-]+):\s*(.*)$/;
const NESTED_KEY = /^\s+([A-Za-z0-9_-]+):\s*(.*)$/;
const LIST_ITEM = /^\s+-\s+(.*)$/;
const BLOCK_SCALAR = /^[>|][+-]?$/;

/** @typedef {string | boolean | string[] | Record<string, string | boolean | string[]>} FrontmatterValue */
/** @typedef {{ data: Record<string, FrontmatterValue> | null, body: string, error: string | null }} ParsedFile */

/** @param {string} raw @returns {string | boolean | string[]} */
function parseScalar(raw) {
  const value = raw.trim();
  if (value === 'true' || value === 'false') {
    return value === 'true';
  }
  if (value.startsWith('[') && value.endsWith(']')) {
    return value.slice(1, -1).split(',').map((item) => String(parseScalar(item))).filter(Boolean);
  }
  const isQuoted = value.length >= 2 && ['"', "'"].includes(value[0]) && value.endsWith(value[0]);
  return isQuoted ? value.slice(1, -1) : value;
}

/** @param {string} inline value on the key's own line @param {string[]} block indented lines under the key */
function parseValue(inline, block) {
  if (BLOCK_SCALAR.test(inline)) {
    const separator = inline.startsWith('|') ? '\n' : ' ';
    return block.map((line) => line.trim()).join(separator).trim();
  }
  if (inline !== '') {
    const continued = [inline, ...block.map((line) => line.trim())].join(' ');
    return block.length > 0 ? continued : parseScalar(inline);
  }
  if (block.every((line) => LIST_ITEM.test(line))) {
    return block.map((line) => String(parseScalar(line.match(LIST_ITEM)?.[1] ?? '')));
  }
  /** @type {Record<string, string | boolean | string[]>} */
  const nested = {};
  for (const line of block) {
    const match = line.match(NESTED_KEY);
    if (!match) {
      throw new Error(`cannot read frontmatter line: "${line.trim()}"`);
    }
    nested[match[1]] = parseScalar(match[2]);
  }
  return nested;
}

/** @param {string[]} lines the lines between the two fences */
function parseLines(lines) {
  /** @type {Record<string, FrontmatterValue>} */
  const data = {};
  const meaningful = lines.filter((line) => line.trim() !== '' && !line.trim().startsWith('#'));
  for (let index = 0; index < meaningful.length; index += 1) {
    const match = meaningful[index].match(TOP_LEVEL_KEY);
    if (!match) {
      throw new Error(`cannot read frontmatter line: "${meaningful[index].trim()}"`);
    }
    const block = [];
    while (index + 1 < meaningful.length && /^\s/.test(meaningful[index + 1])) {
      index += 1;
      block.push(meaningful[index]);
    }
    data[match[1]] = parseValue(match[2].trim(), block);
  }
  return data;
}

/**
 * @param {string} text the whole file
 * @returns {ParsedFile} `data` is null when the file has no frontmatter; `error` says why it could not be read
 */
export function parseFrontmatter(text) {
  const lines = text.split('\n');
  if (lines[0]?.trim() !== FENCE) {
    return { data: null, body: text, error: null };
  }
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === FENCE);
  if (end === -1) {
    return { data: null, body: text, error: 'frontmatter opens with --- but never closes' };
  }
  const body = lines.slice(end + 1).join('\n');
  try {
    return { data: parseLines(lines.slice(1, end)), body, error: null };
  } catch (error) {
    return { data: null, body, error: error instanceof Error ? error.message : String(error) };
  }
}
