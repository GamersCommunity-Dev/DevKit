import { MessagePart } from "./message-part.model";

const LANGUAGE = /^\/[a-z]{2}-[A-Z]{2}(?=[/?#]|$)/;
const CLOSING_PUNCTUATION = /[.,;:!?)\]'"»]+$/;

/**
 * Splits a message around the links to this very site. Those to any other site stay text: a look-alike host must
 * never become clickable.
 */
export function splitMessage(message: string, host = location.host): MessagePart[] {
    const links = new RegExp(`(?<=^|[\\s<("'«])(<?)((?:https?://)?${escape(host)}[^\\s<>]*)(>?)`, "gi");
    const parts: MessagePart[] = [];
    let end = 0;

    for (const match of message.matchAll(links)) {
        const wrapped = match[1] === "<" && match[3] === ">";
        const url = wrapped ? match[2] : match[2].replace(CLOSING_PUNCTUATION, "");
        const path = toAppPath(url, host);
        if (path === null) {
            continue;
        }

        const start = match.index + (wrapped ? 0 : match[1].length);
        if (start > end) {
            parts.push({ text: message.slice(end, start) });
        }
        parts.push(wrapped ? { text: url, path, plain: true } : { text: url, path });
        end = start + url.length + (wrapped ? 2 : 0);
    }

    if (end < message.length) {
        parts.push({ text: message.slice(end) });
    }
    return parts;
}

/** The link shown as a card: only the first one, so that a message never becomes a wall of cards. */
export function cardPart(parts: MessagePart[]): MessagePart | null {
    return parts.find((part) => part.path !== undefined && !part.plain) ?? null;
}

/** Text left once the card has taken the place of its link. */
export function withoutCard(parts: MessagePart[], card: MessagePart): MessagePart[] {
    const index = parts.indexOf(card);
    const before = parts.slice(0, index).map((part) => ({ ...part }));
    const after = parts.slice(index + 1).map((part) => ({ ...part }));

    const previous = before[before.length - 1];
    if (previous && previous.path === undefined) {
        previous.text = previous.text.trimEnd();
        if (after.length > 0 && previous.text && !/^\s*[.,;:!?)\]]/.test(after[0].text)) {
            previous.text += " ";
        }
    }
    if (after[0] && after[0].path === undefined) {
        after[0].text = after[0].text.trimStart();
    }
    return [...before, ...after].filter((part) => part.text !== "");
}

/** Same message, whose links to the site are written `<link>`: every reader gets it without a card. */
export function withPlainLinks(message: string, host = location.host): string {
    return splitMessage(message, host)
        .map((part) => (part.path === undefined ? part.text : `<${part.text}>`))
        .join("");
}

function toAppPath(url: string, host: string): string | null {
    try {
        const parsed = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
        if (parsed.host.toLowerCase() !== host.toLowerCase() || parsed.username || parsed.password) {
            return null;
        }
        const path = `${parsed.pathname}${parsed.search}${parsed.hash}`.replace(LANGUAGE, "");
        return path.startsWith("/") ? path : `/${path}`;
    } catch {
        return null;
    }
}

function escape(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
