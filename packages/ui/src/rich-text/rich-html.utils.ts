import { Config } from "dompurify";
import { LinkCardText } from "../link-card/link-card-text.model";

const TAG_RE = /<[^>]+>/g;

/** True when the string is empty or only blank rich-text markup (e.g. `<p></p>`). */
export function isRichHtmlBlank(html: string | null | undefined): boolean {
    if (!html?.trim()) {
        return true;
    }
    const text = stripRichHtmlPlainText(html);
    return text.length === 0;
}

/** Plain text for previews, search, and character limits. */
export function stripRichHtmlPlainText(html: string | null | undefined): string {
    if (!html?.trim()) {
        return "";
    }
    return html.replace(TAG_RE, " ").replace(/\s+/g, " ").trim();
}

/** Rich content on a single line, entities decoded, for a place that shows text only. */
export function richHtmlToLine(html: string | null | undefined): string {
    // Parsed apart from the page: nothing runs and nothing is loaded.
    const parsed = new DOMParser().parseFromString(stripRichHtmlPlainText(html), "text/html");
    return (parsed.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

/**
 * Rich content on a single line that keeps the bold, italic, underlined, struck and colored parts. Nothing else of the
 * markup goes through, so the result needs no sanitizing.
 */
export function richHtmlToParts(html: string | null | undefined): LinkCardText[] {
    const parts: LinkCardText[] = [];
    if (html?.trim()) {
        // Parsed apart from the page: nothing runs and nothing is loaded.
        collectParts(new DOMParser().parseFromString(html, "text/html").body, {}, parts);
    }

    const last = parts[parts.length - 1];
    if (last) {
        last.text = last.text.trimEnd();
    }
    return last?.text === "" ? parts.slice(0, -1) : parts;
}

const BLOCK_TAGS = new Set(["P", "H2", "H3", "UL", "OL", "LI", "BR"]);

const TAG_STYLES: Record<string, Omit<LinkCardText, "text">> = {
    STRONG: { bold: true },
    B: { bold: true },
    H2: { bold: true },
    H3: { bold: true },
    EM: { italic: true },
    I: { italic: true },
    U: { underline: true },
    A: { underline: true },
    S: { strike: true },
};

function collectParts(node: Node, style: Omit<LinkCardText, "text">, parts: LinkCardText[]): void {
    for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
            addPart(child.textContent ?? "", style, parts);
        } else if (child instanceof HTMLElement) {
            const color = child.style.color;
            collectParts(child, { ...style, ...TAG_STYLES[child.tagName], ...(color ? { color } : {}) }, parts);
            if (BLOCK_TAGS.has(child.tagName)) {
                addPart(" ", style, parts);
            }
        }
    }
}

/** Spaces are merged across the parts, as they are on a page. */
function addPart(raw: string, style: Omit<LinkCardText, "text">, parts: LinkCardText[]): void {
    const last = parts[parts.length - 1];
    const text = raw.replace(/\s+/g, " ").slice(/^\s/.test(raw) && (!last || last.text.endsWith(" ")) ? 1 : 0);
    if (text) {
        parts.push({ text, ...style });
    }
}

export const RICH_HTML_PURIFY_CONFIG: Config = {
    ALLOWED_TAGS: ["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "span", "a", "h2", "h3"],
    ALLOWED_ATTR: ["style", "href", "target", "rel", "class"],
    ALLOW_DATA_ATTR: false,
};
