import "./helpers/next-request";

import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";
import { connect } from "../lib/db/connect";
import { Match, MoveError } from "../lib/db/match";
import { DRAW, EMPTY, NEW_GAME, legalMoves, play } from "../lib/game/rules";
import { fromRow, latest, type MatchRow, type MatchState } from "../lib/online/match-state";
import { startDatabase } from "./helpers/database";

const HOST = { id: "00000000-0000-4000-8000-000000000001", name: "Ada" };
const GUEST = { id: "00000000-0000-4000-8000-000000000002", name: "Grace" };
const STRANGER = { id: "00000000-0000-4000-8000-000000000003", name: "Eve" };

const ready = startDatabase().then(async (database) => {
  await database.pg.query("insert into auth.users values ($1), ($2), ($3)", [
    HOST.id, GUEST.id, STRANGER.id,
  ]);
  await connect();
  return database;
});
let db: Awaited<typeof ready>;
let id: string;

const load = () => Match.findOneByOrFail({ id });
const started = async () => {
  await Match.join(id, GUEST);
  return load();
};

beforeEach(async () => {
  db = await ready;
  id = (await Match.host(HOST)).id;
});

after(async () => {
  await (await connect()).destroy();
  await db.stop();
});

describe("joining a match", () => {
  it("starts empty, with the creator as host", async () => {
    assert.deepEqual((await load()).toState(), {
      id, hostId: HOST.id, hostName: "Ada", guestId: null, guestName: null, moves: [],
    });
  });

  it("gives the first visitor the free seat", async () => {
    const match = await Match.join(id, GUEST);
    assert.equal(match?.guestId, GUEST.id);
    assert.equal(match?.guestName, "Grace");
  });

  it("turns away a third player", async () => {
    await Match.join(id, GUEST);
    assert.equal(await Match.join(id, STRANGER), null);
    assert.equal(await Match.findForPlayer(id, STRANGER.id), null);
    assert.equal((await load()).guestId, GUEST.id);
  });

  it("seats only one of two visitors who join together", async () => {
    const seats = await Promise.all([Match.join(id, GUEST), Match.join(id, STRANGER)]);
    assert.equal(seats.filter(Boolean).length, 1);
  });

  it("lets players come back, but never play themselves", async () => {
    assert.equal((await Match.join(id, HOST))?.guestId, null);
    await Match.join(id, GUEST);
    assert.equal((await Match.join(id, { ...GUEST, name: "New" }))?.guestName, "Grace");
  });

  it("returns nothing for a match that doesn't exist", async () => {
    assert.equal(await Match.join("00000000-0000-4000-8000-00000000dead", GUEST), null);
  });
});

describe("playing a match", () => {
  const refuses = (action: Promise<void>, reason: RegExp) =>
    assert.rejects(action, (error) => error instanceof MoveError && reason.test(error.message));

  it("waits for an opponent", async () => {
    await refuses((await load()).play(HOST.id, 40), /hasn't joined/);
  });

  it("alternates, starting with the host", async () => {
    const match = await started();
    await refuses(match.play(GUEST.id, 40), /not your turn/);
    await match.play(HOST.id, 40);
    await refuses(match.play(HOST.id, 36), /not your turn/);
    await match.play(GUEST.id, 36);
    assert.deepEqual((await load()).moves, [40, 36]);
  });

  it("refuses strangers and illegal moves", async () => {
    const match = await started();
    await refuses(match.play(STRANGER.id, 40), /not your turn/);
    for (const move of [-1, 81, 1.5, NaN, "40" as unknown as number]) {
      await refuses(match.play(HOST.id, move), /can't play there/);
    }
    await match.play(HOST.id, 40);
    await refuses(match.play(GUEST.id, 40), /can't play there/);
    await refuses(match.play(GUEST.id, 0), /can't play there/);
    assert.deepEqual((await load()).moves, [40]);
  });

  it("applies only one of two moves sent at once", async () => {
    await started();
    const [a, b] = [await load(), await load()];
    await a.play(HOST.id, 40);
    await refuses(b.play(HOST.id, 41), /moved on/);
    assert.deepEqual((await load()).moves, [40]);
  });

  it("saves the result when the game ends", async () => {
    const match = await started();
    let game = NEW_GAME;
    while (game.outcome === EMPTY) {
      const legal = legalMoves(game);
      const move = legal[(match.moves.length * 7) % legal.length];
      await match.play(match.moves.length % 2 === 0 ? HOST.id : GUEST.id, move);
      game = play(game, move);
    }
    const saved = await load();
    assert.equal(saved.outcome, game.outcome);
    assert.ok([1, -1, DRAW].includes(saved.outcome));
    await refuses(saved.play(HOST.id, 0), /over/);
  });
});

describe("what browsers can reach directly", () => {
  it("lets players read their own match, for Realtime", async () => {
    await started();
    const read = (user: string) =>
      db.asBrowser<MatchRow>(user, "select * from public.matches where id = $1", [id]);
    assert.deepEqual(fromRow((await read(GUEST.id))[0]), (await load()).toState());
    assert.equal((await read(HOST.id)).length, 1);
    assert.deepEqual(await read(STRANGER.id), []);
  });

  it("allows no writes at all, and nothing when signed out", async () => {
    await started();
    for (const sql of [
      "update public.matches set moves = '{40}'",
      "update public.matches set outcome = 1",
      "delete from public.matches",
      `insert into public.matches (host_id, host_name) values ('${HOST.id}', 'x')`,
    ]) {
      await assert.rejects(db.asBrowser(HOST.id, sql), /permission denied/, sql);
    }
    await assert.rejects(db.asBrowser(null, "select * from public.matches"), /permission denied/);
  });
});

describe("live updates", () => {
  const state = (moves: number[], guestId: string | null = GUEST.id): MatchState => ({
    id: "m", hostId: HOST.id, hostName: "Ada", guestId, guestName: guestId && "Grace", moves,
  });

  it("ignore repeated and out-of-order messages", () => {
    const now = state([40, 36]);
    assert.equal(latest(now, state([40])), now);
    assert.equal(latest(now, state([40, 36])), now);
    assert.deepEqual(latest(now, state([40, 36, 0])).moves, [40, 36, 0]);
    assert.equal(latest(state([], null), state([])).guestId, GUEST.id);
  });
});
