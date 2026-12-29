import { formatDate } from "@angular/common";
import { LinkCard } from "./link-card.model";
import { LINK_CARD_ICONS } from "./link-card-icons";
import { LinkCardLayer } from "./link-card-layer.model";
import { LinkCardText } from "./link-card-text.model";

const WIDTH = 416;
const HEIGHT = 108;
/** Sharp once pasted on a dense screen. */
const SCALE = 3;
const PADDING = 14;
const VISUAL = 48;
const TEXT_X = PADDING + VISUAL + 12;
const TEXT_WIDTH = WIDTH - TEXT_X - PADDING;
const TEXT = "#f4f7ff";
const LINE = "rgba(214, 222, 245, 0.9)";
const MUTED = "rgba(190, 200, 230, 0.8)";

type Box = [x: number, y: number, width: number, height: number];

/** Draws the card as a PNG with transparent corners, same look as `gc-link-card`. */
export async function drawLinkCard(card: LinkCard, locale: string): Promise<Blob> {
    const display = cssFont("--gc-font-display");
    const body = cssFont("--gc-font-body");
    const line = typeof card.line === "string" ? [{ text: card.line }] : (card.line ?? []);
    const facts = (card.facts ?? []).map((fact) => (typeof fact === "string" ? { text: fact, iconUrl: null } : fact));
    const [gameIcon, factIcons] = await Promise.all([
        card.game ? loadImage(card.game.iconUrl) : null,
        Promise.all(facts.map((fact) => (fact.iconUrl ? loadImage(fact.iconUrl) : null))),
        document.fonts.load(`700 15px ${display}`).catch(() => null),
    ]);

    const canvas = newCanvas(WIDTH * SCALE, HEIGHT * SCALE);
    const context = canvas.getContext("2d")!;
    context.scale(SCALE, SCALE);
    context.textBaseline = "middle";

    context.beginPath();
    context.roundRect(0.5, 0.5, WIDTH - 1, HEIGHT - 1, 12);
    context.fillStyle = "#162033";
    context.fill();
    context.strokeStyle = "#34405c";
    context.stroke();

    await drawVisual(context, card, [PADDING, (HEIGHT - VISUAL) / 2, VISUAL, VISUAL], body, locale);

    const rows = 17 + 21 + (line.length > 0 ? 19 : 0) + (facts.length > 0 ? 25 : 0);
    let y = (HEIGHT - rows) / 2;

    let x = TEXT_X;
    if (gameIcon) {
        context.save();
        context.beginPath();
        context.roundRect(x, y + 1.5, 14, 14, 3);
        context.clip();
        context.drawImage(gameIcon, x, y + 1.5, 14, 14);
        context.restore();
        x += 20;
    }
    context.font = `400 11.5px ${body}`;
    context.fillStyle = MUTED;
    const kicker = card.game ? `${card.type} · ${card.game.title}` : card.type;
    context.fillText(cut(context, kicker, TEXT_X + TEXT_WIDTH - x), x, y + 8.5);
    y += 17;

    context.font = `400 12px ${body}`;
    const suffixWidth = card.suffix ? context.measureText(card.suffix).width + 5 : 0;
    context.font = `700 15px ${display}`;
    context.fillStyle = card.accent ?? TEXT;
    const title = cut(context, card.title, TEXT_WIDTH - suffixWidth);
    context.fillText(title, TEXT_X, y + 10.5);
    if (card.suffix) {
        const titleWidth = context.measureText(title).width;
        context.font = `400 12px ${body}`;
        context.fillStyle = "rgba(190, 200, 230, 0.65)";
        context.fillText(card.suffix, TEXT_X + titleWidth + 5, y + 11.5);
    }
    y += 21;

    if (line.length > 0) {
        drawLine(context, line, body, TEXT_X, y + 9.5);
        y += 19;
    }

    context.font = `400 11.5px ${body}`;
    x = TEXT_X;
    for (const [index, fact] of facts.entries()) {
        const icon = factIcons[index];
        const start = icon ? 26 : 8;
        const text = cut(context, fact.text, TEXT_WIDTH - start - 8);
        const width = context.measureText(text).width + start + 8;
        if (x + width > TEXT_X + TEXT_WIDTH) {
            break;
        }
        context.beginPath();
        context.roundRect(x, y + 3, width, 21, 10.5);
        context.fillStyle = "rgba(255, 255, 255, 0.09)";
        context.fill();
        context.fillStyle = TEXT;
        if (icon) {
            context.drawImage(icon, x + 8, y + 6.5, 14, 14);
        }
        context.fillText(text, x + start, y + 14);
        x += width + 5.6;
    }

    return new Promise((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The card could not be drawn"))), "image/png"),
    );
}

/** One line of parts, each in its own style, cut where the card ends. */
function drawLine(context: CanvasRenderingContext2D, parts: LinkCardText[], font: string, x: number, y: number): void {
    const end = x + TEXT_WIDTH;
    for (const part of parts) {
        context.font = `${part.italic ? "italic " : ""}${part.bold ? 700 : 400} 13px ${font}`;
        context.fillStyle = part.color ?? LINE;
        const text = cut(context, part.text, end - x);
        const width = context.measureText(text).width;
        context.fillText(text, x, y);
        if (part.underline) {
            context.fillRect(x, y + 6, width, 1);
        }
        if (part.strike) {
            context.fillRect(x, y, width, 1);
        }
        x += width;
        if (text !== part.text) {
            return;
        }
    }
}

async function drawVisual(
    context: CanvasRenderingContext2D,
    card: LinkCard,
    [x, y, width, height]: Box,
    font: string,
    locale: string,
): Promise<void> {
    const visual = card.visual;
    context.save();

    if (visual.kind === "layers") {
        const images = await Promise.all(visual.layers.map((layer) => loadImage(layer.url)));
        images.forEach((image, index) => {
            if (image) {
                drawLayer(context, visual.layers[index], image, [x, y, width, height]);
            }
        });
    } else if (visual.kind === "image") {
        const image = visual.url ? await loadImage(visual.url) : null;
        if (!image) {
            context.beginPath();
            context.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2);
            context.fillStyle = "#2a3654";
            context.fill();
            drawCentered(
                context,
                card.title.charAt(0).toUpperCase(),
                `700 20px ${font}`,
                x + width / 2,
                y + height / 2,
            );
        } else if (visual.shape === "plain") {
            const ratio = Math.min(width / image.naturalWidth, height / image.naturalHeight);
            const shown = [image.naturalWidth * ratio, image.naturalHeight * ratio];
            context.drawImage(image, x + (width - shown[0]) / 2, y + (height - shown[1]) / 2, shown[0], shown[1]);
        } else {
            context.beginPath();
            context.roundRect(x, y, width, height, visual.shape === "circle" ? width / 2 : 9.6);
            context.clip();
            const ratio = Math.max(width / image.naturalWidth, height / image.naturalHeight);
            const shown = [image.naturalWidth * ratio, image.naturalHeight * ratio];
            context.drawImage(image, x + (width - shown[0]) / 2, y + (height - shown[1]) / 2, shown[0], shown[1]);
        }
    } else if (visual.kind === "date") {
        context.beginPath();
        context.roundRect(x, y, width, height, 9.6);
        context.clip();
        context.fillStyle = "#0e1524";
        context.fillRect(x, y, width, height);
        context.fillStyle = visual.color ?? "#3366ff";
        context.fillRect(x, y, width, 17);
        const month = formatDate(visual.date, "MMM", locale).toUpperCase();
        drawCentered(context, month, `700 10.5px ${font}`, x + width / 2, y + 9);
        drawCentered(context, formatDate(visual.date, "d", locale), `700 21px ${font}`, x + width / 2, y + 33);
    } else {
        context.translate(x + 8, y + 8);
        context.scale(32 / 24, 32 / 24);
        context.lineWidth = 1.6;
        context.lineCap = "round";
        context.lineJoin = "round";
        context.strokeStyle = MUTED;
        context.stroke(new Path2D(LINK_CARD_ICONS[visual.icon]));
    }

    context.restore();
}

/** Same result as the CSS of the page, without `context.filter`, which Safari lacks. */
function drawLayer(context: CanvasRenderingContext2D, layer: LinkCardLayer, image: HTMLImageElement, box: Box): void {
    const width = Math.ceil(layer.width * box[2] * SCALE);
    const height = Math.ceil(layer.height * box[3] * SCALE);
    const canvas = newCanvas(width, height);
    const art = canvas.getContext("2d")!;

    art.drawImage(image, 0, 0, width, height);
    if (layer.color) {
        art.globalCompositeOperation = "multiply";
        art.fillStyle = layer.color;
        art.fillRect(0, 0, width, height);
    }
    if (layer.brightness && layer.brightness > 1) {
        const copy = newCanvas(width, height);
        copy.getContext("2d")!.drawImage(canvas, 0, 0);
        art.globalCompositeOperation = "lighter";
        art.globalAlpha = Math.min(1, layer.brightness - 1);
        art.drawImage(copy, 0, 0);
        art.globalAlpha = 1;
    }
    art.globalCompositeOperation = "destination-in";
    art.drawImage(image, 0, 0, width, height);

    context.drawImage(
        canvas,
        box[0] + layer.x * box[2],
        box[1] + layer.y * box[3],
        layer.width * box[2],
        layer.height * box[3],
    );
}

/**
 * Reads a picture through `fetch`, so that it does not lock the canvas when it comes from another host. The cache is
 * skipped: it may hold the answer to a plain `<img>`, which lacks the CORS headers. Null when the host refuses.
 */
async function loadImage(url: string): Promise<HTMLImageElement | null> {
    let blobUrl: string | null = null;
    try {
        const response = await fetch(url, { mode: "cors", credentials: "omit", cache: "reload" });
        if (!response.ok) {
            return null;
        }
        blobUrl = URL.createObjectURL(await response.blob());
        const image = new Image();
        image.src = blobUrl;
        await image.decode();
        return image;
    } catch {
        return null;
    } finally {
        if (blobUrl) {
            URL.revokeObjectURL(blobUrl);
        }
    }
}

function drawCentered(context: CanvasRenderingContext2D, text: string, font: string, x: number, y: number): void {
    context.font = font;
    context.fillStyle = TEXT;
    context.textAlign = "center";
    context.fillText(text, x, y);
}

function cut(context: CanvasRenderingContext2D, text: string, width: number): string {
    if (context.measureText(text).width <= width) {
        return text;
    }
    const letters = [...text];
    while (letters.length > 0 && context.measureText(`${letters.join("")}…`).width > width) {
        letters.pop();
    }
    return `${letters.join("").trimEnd()}…`;
}

function cssFont(variable: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || "sans-serif";
}

function newCanvas(width: number, height: number): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
}
