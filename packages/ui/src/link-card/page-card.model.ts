import { formatDate } from "@angular/common";
import { richHtmlToParts } from "../rich-text/rich-html.utils";
import { LinkCard } from "./link-card.model";
import { LinkCardVisual } from "./link-card-visual.model";
import { LocalizedTextDto, PageCardDto } from "./page-card.dto";
import { PageCardLook } from "./page-card-look.model";

/** Card of a page as its microservice describes it, the same one Discord shows. */
export class PageCard {
    private constructor(private readonly dto: PageCardDto) {}

    public static fromDto(dto: PageCardDto): PageCard {
        return new PageCard(dto);
    }

    /** @param locale Language of the reader, e.g. `fr-FR`. */
    public toLinkCard(locale: string, look: PageCardLook = {}): Omit<LinkCard, "type" | "game"> {
        const { title, localizedTitle, suffix, accent, counts = [], facts } = this.dto;
        const language = locale.split("-")[0];
        const read = (text: LocalizedTextDto): string => text[language] ?? text["en"];

        return {
            title: localizedTitle ? read(localizedTitle) : title,
            suffix,
            accent,
            visual: this.visual(look),
            line: this.line(locale, read),
            facts: [
                ...counts.map(({ icon, label, text }) => {
                    const iconUrl = look.icons?.[icon];
                    return iconUrl ? { text, iconUrl, label: read(label) } : `${read(label)} ${text}`;
                }),
                ...facts.map(read),
            ],
        };
    }

    private visual({ shape = "circle" }: PageCardLook): LinkCardVisual {
        const { imageUrl, date } = this.dto;
        return date && !imageUrl
            ? { kind: "date", date: new Date(date.at), color: date.color }
            : { kind: "image", url: imageUrl ?? "", shape };
    }

    private line(locale: string, read: (text: LocalizedTextDto) => string): LinkCard["line"] {
        const { line, lineHtml, date } = this.dto;
        if (date) {
            const day = new Date(date.at);
            const format = day.getFullYear() === new Date().getFullYear() ? "EEEE d MMMM" : "EEEE d MMMM y";
            return `${formatDate(day, format, locale)}, ${formatDate(day, "shortTime", locale)}`;
        }
        return lineHtml ? richHtmlToParts(lineHtml) : line && read(line);
    }
}
