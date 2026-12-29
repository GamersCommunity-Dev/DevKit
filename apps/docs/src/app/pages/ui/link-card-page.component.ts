import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
    LINK_CARD_SOURCE,
    LinkCard,
    LinkCardComponent,
    LinkCardSource,
    LinkComposerComponent,
    LinkedTextComponent,
    ShareButtonComponent,
    richHtmlToParts,
} from "@gamerscommunity-dev/gc-ui";
import { ApiTableComponent } from "../../shared/api-table.component";
import { ApiRow } from "../../shared/api-row.model";
import { CodeBlockComponent } from "../../shared/code-block.component";
import { DemoComponent } from "../../shared/demo.component";
import { PageComponent } from "../../shared/page.component";

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#7a3ff2"/><circle cx="48" cy="38" r="18" fill="#fff"/><path d="M14 96a34 34 0 0 1 68 0" fill="#fff"/></svg>',
)}`;

const CARDS: Record<string, LinkCard> = {
    "/ui/modal": {
        type: "Joueur",
        game: { title: "Chess Arena", iconUrl: PICTURE },
        title: "Nyxara",
        suffix: "#4412",
        accent: "#c69bff",
        visual: { kind: "image", url: PICTURE, shape: "circle" },
        line: richHtmlToParts(
            '<p>Joue <strong>le soir</strong>, <span style="color: #ffaa00">sans pression</span></p>',
        ),
        facts: ["12 parties", "Classement 1840"],
    },
    "/ui/breadcrumb": {
        type: "Événement",
        title: "Tournoi du samedi",
        visual: { kind: "date", date: new Date(2027, 0, 9, 21) },
        line: "samedi 9 janvier, 21:00",
        facts: [{ text: "8 / 16", iconUrl: PICTURE, label: "Joueurs inscrits" }, "Ouvert à tous"],
    },
    "/ui/skeleton": {
        type: "Événement",
        title: "Réservé aux membres",
        visual: { kind: "icon", icon: "lock" },
        state: "locked",
    },
};

const DEMO_SOURCE: LinkCardSource = {
    resolve: (path) => Promise.resolve(CARDS[path] ?? null),
};

@Component({
    selector: "gcd-link-card-page",
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PageComponent,
        DemoComponent,
        ApiTableComponent,
        CodeBlockComponent,
        LinkCardComponent,
        LinkComposerComponent,
        LinkedTextComponent,
        ShareButtonComponent,
    ],
    providers: [{ provide: LINK_CARD_SOURCE, useValue: DEMO_SOURCE }],
    templateUrl: "./link-card-page.component.html",
    styleUrl: "./link-card-page.component.scss",
})
export class LinkCardPageComponent {
    protected readonly cards = [
        ...Object.values(CARDS),
        {
            type: "Lien",
            title: "Cette page n'existe plus",
            visual: { kind: "icon", icon: "missing" },
            state: "missing",
        } satisfies LinkCard,
    ];

    protected readonly messages = signal([
        `Voilà ma fiche ${location.origin}/fr-FR/ui/modal, dites-moi !`,
        `${location.origin}/ui/breadcrumb`,
        `Rien à voir : https://${location.host}.example.org/ui/modal`,
    ]);

    protected readonly chatHtml = `<gc-linked-text [text]="message.body" />

<gc-link-composer #composer>
    <input #input (keydown.enter)="send(composer.take(input.value))" />
</gc-link-composer>`;

    protected readonly shareHtml = `<gc-share-button [path]="'/any-game/guilds/' + guild.publicId" />`;

    protected readonly shellSnippet = `providers: [
    { provide: LINK_CARD_SOURCE, useExisting: LinkCardsService },
    { provide: LINK_LABELS, useFactory: linkLabels },
]`;

    protected readonly gameSnippet = `// federation.config.mjs: exposes: { "./LinkCards": "./src/app/link-cards.ts" }
export const linkCards: GameLinkCards = {
    providers: [GuildsService],
    match: (path) => {
        const id = /^\\/guilds\\/([^/?#]+)/.exec(path)?.[1];
        return id ? { type: "Guild", load: () => guildCard(id) } : null;
    },
};`;

    protected readonly inputs: ApiRow[] = [
        { name: "gc-linked-text [text]", type: "string", description: "Message tel qu'il est enregistré." },
        {
            name: "gc-link-composer [text]",
            type: "string",
            default: "''",
            description: "Texte que le tchat remet lui-même dans le champ, comme un message refusé.",
        },
        { name: "gc-share-button [path]", type: "string", description: "Page partagée, sans la langue." },
        {
            name: "gc-link-card [card]",
            type: "LinkCard | undefined",
            default: "undefined",
            description: "Données de la carte ; un squelette de même hauteur tant qu'elles manquent.",
        },
        { name: "gc-link-card [path]", type: "string | null", default: "null", description: "Page ouverte au clic." },
    ];

    protected send(composer: LinkComposerComponent, field: HTMLInputElement): void {
        const message = composer.take(field.value);
        field.value = "";
        if (message) {
            this.messages.update((messages) => [...messages, message]);
        }
    }
}
