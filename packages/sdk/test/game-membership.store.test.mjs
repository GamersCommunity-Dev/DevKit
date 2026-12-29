import "@angular/compiler";
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import {
    createEnvironmentInjector,
    Injector,
    provideZonelessChangeDetection,
    signal,
    ɵINJECTOR_SCOPE as INJECTOR_SCOPE,
} from "@angular/core";
import { Router } from "@angular/router";
import { build } from "esbuild";
import { defer, of, Subject, throwError } from "rxjs";

const source = (path) => join(import.meta.dirname, "../src", path);

// Bundled first: Node does not resolve the extensionless imports of the sources.
const { outputFiles } = await build({
    stdin: {
        contents: `
            export { GameMembershipStore } from "./membership/game-membership.store";
            export { GAME_MEMBERSHIP_CONFIG, GAME_PLAYER_SHEET_API } from "./membership/tokens";
            export { PlatformSessionService } from "./platform/platform-session.service";
            export { HOST_ACCOUNT } from "@gamerscommunity-dev/gc-ui";
        `,
        resolveDir: source(""),
    },
    alias: { "@gamerscommunity-dev/gc-ui": source("../../ui/src/host-account/host-account.token.ts") },
    external: ["@angular/*", "rxjs"],
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true, useDefineForClassFields: false } },
    bundle: true,
    format: "esm",
    write: false,
    outfile: join(import.meta.dirname, "bundle.mjs"),
});
const imports = (code) =>
    code.replace(/from "((?:@angular|rxjs)[^"]*)"/g, (_, name) => `from "${import.meta.resolve(name)}"`);
const { GameMembershipStore, GAME_MEMBERSHIP_CONFIG, GAME_PLAYER_SHEET_API, PlatformSessionService, HOST_ACCOUNT } =
    await import(`data:text/javascript;base64,${Buffer.from(imports(outputFiles[0].text)).toString("base64")}`);

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

/** A chess game whose API answers for `api.user`, whatever the host says. */
function openGame(hostAccount) {
    const api = { user: null, touches: 0, created: () => of({ publicId: "new-sheet" }) };
    const touch = () =>
        defer(() => {
            api.touches++;
            return api.user ? of({ id: 1, publicId: api.user }) : throwError(() => new Error("401"));
        });
    const resolve = (user) =>
        of(
            user === "newcomer"
                ? { playerPublicId: null, hasSheet: false }
                : { playerPublicId: `${user}-sheet`, hasSheet: true },
        );

    const injector = createEnvironmentInjector(
        [
            { provide: INJECTOR_SCOPE, useValue: "root" },
            provideZonelessChangeDetection(),
            GameMembershipStore,
            { provide: PlatformSessionService, useValue: { touch } },
            { provide: GAME_PLAYER_SHEET_API, useValue: { resolve, load: () => api.created() } },
            { provide: GAME_MEMBERSHIP_CONFIG, useValue: { gameId: "chess", gameUrl: "/chess", apiSegment: "chess" } },
            { provide: Router, useValue: {} },
            ...(hostAccount ? [{ provide: HOST_ACCOUNT, useValue: hostAccount }] : []),
        ],
        Injector.NULL,
    );
    return { api, store: injector.get(GameMembershipStore) };
}

test("A visitor who signs in is known without opening the game again", async () => {
    const account = signal(null);
    const { api, store } = openGame(account);
    await settle();
    assert.equal(store.isAuthenticated(), false);
    assert.equal(store.loading(), false);
    assert.equal(api.touches, 0);

    api.user = "ann";
    account.set("ann");
    await settle();
    assert.equal(store.session().publicId, "ann");
    assert.equal(store.playerPublicId(), "ann-sheet");
});

test("Signing out, then in with another account, keeps nothing of the first one", async () => {
    const account = signal("ann");
    const { api, store } = openGame(account);
    api.user = "ann";
    await settle();
    assert.equal(store.playerPublicId(), "ann-sheet");

    account.set(null);
    await settle();
    assert.equal(store.session(), null);
    assert.equal(store.hasSheet(), false);

    api.user = "bob";
    account.set("bob");
    await settle();
    assert.equal(store.playerPublicId(), "bob-sheet");
});

test("The game waits while the host does not know the account", async () => {
    const account = signal(undefined);
    const { api, store } = openGame(account);
    await settle();
    assert.equal(store.loading(), true);
    assert.equal(api.touches, 0);

    account.set(null);
    await settle();
    assert.equal(store.loading(), false);
});

test("A sheet just created is forgotten with its account", async () => {
    const account = signal("newcomer");
    const { api, store } = openGame(account);
    api.user = "newcomer";
    await settle();
    assert.equal(store.needsSheet(), true);
    assert.equal(await store.createSheet(), "new-sheet");
    assert.equal(store.hasSheet(), true);

    account.set(null);
    await settle();
    assert.equal(store.playerPublicId(), null);
});

test("A sheet created for an account that left meanwhile is not given to the next one", async () => {
    const account = signal("newcomer");
    const { api, store } = openGame(account);
    api.user = "newcomer";
    await settle();
    const late = new Subject();
    api.created = () => late;
    const creation = store.createSheet();

    api.user = "bob";
    account.set("bob");
    await settle();
    late.next({ publicId: "new-sheet" });
    late.complete();
    assert.equal(await creation, null);
    assert.equal(store.playerPublicId(), "bob-sheet");
});

test("A game running alone still asks the API who is visiting", async () => {
    const { api, store } = openGame(null);
    api.user = "ann";
    await settle();
    assert.equal(api.touches, 1);
    assert.equal(store.session().publicId, "ann");
});
