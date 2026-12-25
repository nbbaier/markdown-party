import type { Editor } from "@tiptap/react";

/**
 * Tiptap's Markdown serializer writes every `&`, `<` and `>` in plain text as
 * an HTML entity, so "Q&A" is saved as "Q&amp;A". That survives a reload but
 * reads badly in downloaded or copied Markdown.
 *
 * This keeps those characters as typed wherever Markdown would read them back
 * as the same text, and leaves the entity only where the plain character
 * would change meaning: an `&` that starts an entity, a `<` that could start
 * an HTML tag, and a `>` that could start a blockquote.
 *
 * It wraps the serializer's internal `encodeTextForMarkdown`, which has no
 * public option. If a Tiptap upgrade renames that method this does nothing
 * and the entities come back.
 */

const ENCODE_METHOD = "encodeTextForMarkdown";

// Private-use characters stand in for the characters to keep, so the original
// method still does its own code detection and Markdown escaping around them.
const KEEP_AMP = "\uE000";
const KEEP_LT = "\uE001";
const KEEP_GT = "\uE002";

const SPECIAL_RE = /[&<>]/g;
const PLACEHOLDER_RE = /[\uE000-\uE002]/g;
const ENTITY_START_RE = /^&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);/i;
const TAG_START_RE = /^<[a-z/!?]/i;
const QUOTE_PREFIX_RE = /^[\s>]*$/;

const RESTORE: Record<string, string> = {
  [KEEP_AMP]: "&",
  [KEEP_LT]: "<",
  [KEEP_GT]: ">",
};

function markSafeCharacters(text: string): string {
  return text.replace(SPECIAL_RE, (char, offset: number) => {
    const rest = text.slice(offset);

    if (char === "&") {
      return ENTITY_START_RE.test(rest) ? char : KEEP_AMP;
    }

    if (char === "<") {
      return TAG_START_RE.test(rest) ? char : KEEP_LT;
    }

    const lineStart = text.lastIndexOf("\n", offset - 1) + 1;
    const startsQuote = QUOTE_PREFIX_RE.test(text.slice(lineStart, offset));
    return startsQuote ? char : KEEP_GT;
  });
}

export function keepPlainCharactersInMarkdown(editor: Editor): void {
  const manager = editor.markdown;
  if (!manager) {
    return;
  }

  const original: unknown = Reflect.get(manager, ENCODE_METHOD);
  if (typeof original !== "function") {
    return;
  }

  const encode = (text: string, ...context: unknown[]): string => {
    if (PLACEHOLDER_RE.test(text)) {
      PLACEHOLDER_RE.lastIndex = 0;
      return original.call(manager, text, ...context);
    }

    const encoded: string = original.call(
      manager,
      markSafeCharacters(text),
      ...context
    );
    return encoded.replace(PLACEHOLDER_RE, (char) => RESTORE[char] ?? char);
  };

  Reflect.set(manager, ENCODE_METHOD, encode);
}
