import { formatDate, Location, NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, inject, input, LOCALE_ID, output, signal } from "@angular/core";
import { Router } from "@angular/router";
import { SkeletonComponent } from "../skeleton/skeleton.component";
import { LINK_CARD_ICONS } from "./link-card-icons";
import { LinkCardFact } from "./link-card-fact.model";
import { LinkCardLayer } from "./link-card-layer.model";
import { LinkCardText } from "./link-card-text.model";
import { LinkCard } from "./link-card.model";

/**
 * Card of a page of the site. Its height never changes, loading included, so that a chat does not jump when
 * the data arrives.
 */
@Component({
    selector: "gc-link-card",
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet, SkeletonComponent],
    templateUrl: "./link-card.component.html",
    styleUrl: "./link-card.component.scss",
})
export class LinkCardComponent {
    /** Undefined while loading. */
    public readonly card = input<LinkCard | undefined>();

    /** Page opened by a click. Without it, the card is only a preview. */
    public readonly path = input<string | null>(null);

    /** The visitor left for the page in this tab. */
    public readonly opened = output<void>();

    protected readonly icons = LINK_CARD_ICONS;

    protected readonly href = computed(() => {
        const path = this.path();
        return path !== null && this.card() && this.card()?.state !== "missing"
            ? this.location.prepareExternalUrl(path)
            : null;
    });

    protected readonly day = computed(() => {
        const visual = this.card()?.visual;
        return visual?.kind === "date"
            ? {
                  month: formatDate(visual.date, "MMM", this.locale),
                  number: formatDate(visual.date, "d", this.locale),
                  color: visual.color ?? null,
              }
            : null;
    });

    protected readonly line = computed((): LinkCardText[] => {
        const line = this.card()?.line ?? [];
        return typeof line === "string" ? [{ text: line }] : line;
    });

    protected readonly facts = computed((): (Pick<LinkCardFact, "text"> & Partial<LinkCardFact>)[] =>
        (this.card()?.facts ?? []).map((fact) => (typeof fact === "string" ? { text: fact } : fact)),
    );

    /** Picture that could not be read; the initial of the title stands in for it. */
    protected readonly broken = signal<string | null>(null);

    private readonly router = inject(Router);
    private readonly location = inject(Location);
    private readonly locale = inject(LOCALE_ID);

    protected open(event: MouseEvent): void {
        // A chat bubble has a click of its own.
        event.stopPropagation();
        const path = this.path();
        if (path === null || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
        }
        event.preventDefault();
        void this.router.navigateByUrl(path);
        this.opened.emit();
    }

    protected layerArt(layer: LinkCardLayer): string {
        return `url("${layer.url}")`;
    }
}
