import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, createUser, rows, type Db } from "./db";

/**
 * Release-blocking privacy tests (plan: "Testing and validation").
 * They run the real migrations in an in-process Postgres and act as
 * different signed-in users.
 */
let db: Db;
let owner: string, mc: string, ama: string, kofi: string, hidden: string, outsider: string;
let eventId: string, code: string;

beforeAll(async () => {
  db = await createDb();
  owner = await createUser(db, "Owner");
  mc = await createUser(db, "Mc");
  ama = await createUser(db, "Ama");
  kofi = await createUser(db, "Kofi");
  hidden = await createUser(db, "Hidden");
  outsider = await createUser(db, "Outsider");

  eventId = await as(db, owner, async () => {
    const [r] = await rows<{ id: string }>(db, "select public.create_event('Pilot night', now(), 'Accra') as id");
    return r.id;
  });
  // Publish it and add an MC (as the system, standing in for admin tooling).
  await db.query("update public.events set status = 'live' where id = $1", [eventId]);
  await db.query("insert into public.event_members (event_id, user_id, role, visibility) values ($1, $2, 'mc', 'hidden')", [eventId, mc]);
  [{ code }] = await rows<{ code: string }>(db, "select code from public.events where id = $1", [eventId]);

  await as(db, ama, () => db.query("select public.join_event($1, 'attendees', true)", [code]));
  await as(db, kofi, () => db.query("select public.join_event($1, 'attendees', false)", [code]));
  await as(db, hidden, () => db.query("select public.join_event($1, 'hidden', false)", [code]));
});

describe("event codes and access", () => {
  it("generates 6-character codes without look-alike characters", () => {
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  });

  it("makes the creator the owner", async () => {
    const r = await as(db, owner, () => rows(db, "select public.event_role($1) as role", [eventId]));
    expect(r[0].role).toBe("owner");
  });

  it("lets a visitor preview an event by code but not list events", async () => {
    const preview = await as(db, null, () => rows(db, "select name from public.event_preview($1)", [code.toLowerCase()]));
    expect(preview).toEqual([{ name: "Pilot night" }]);
    const anonListed = await as(db, null, () => rows(db, "select id from public.events"));
    expect(anonListed).toEqual([]);
    const listed = await as(db, outsider, () => rows(db, "select id from public.events"));
    expect(listed).toEqual([]);
  });

  it("does not let an attendee change their own role", async () => {
    await expect(
      as(db, kofi, () => db.query("update public.event_members set role = 'owner' where event_id = $1 and user_id = $2", [eventId, kofi])),
    ).rejects.toThrow();
  });
});

describe("discovery and profiles", () => {
  it("shows discoverable attendees to fellow attendees, never hidden ones", async () => {
    const seen = await as(db, kofi, () =>
      rows<{ user_id: string }>(db, "select user_id from public.event_members where event_id = $1", [eventId]),
    );
    const ids = seen.map((r) => r.user_id);
    expect(ids).toContain(ama);
    expect(ids).toContain(kofi);
    expect(ids).not.toContain(hidden);
    expect(ids).not.toContain(owner);
  });

  it("hides profiles from people outside the event", async () => {
    const r = await as(db, outsider, () => rows(db, "select id from public.profiles where id = $1", [ama]));
    expect(r).toEqual([]);
  });

  it("lets organisers see hidden attendees for check-in", async () => {
    const r = await as(db, owner, () => rows(db, "select id from public.profiles where id = $1", [hidden]));
    expect(r).toHaveLength(1);
  });

  it("keeps contact details private until a connection is accepted", async () => {
    await as(db, ama, () => db.query("update public.profile_contacts set phone = '+233200000000' where user_id = $1", [ama]));
    const before = await as(db, kofi, () => rows(db, "select phone from public.profile_contacts where user_id = $1", [ama]));
    expect(before).toEqual([]);

    const [{ id }] = await as(db, kofi, () =>
      rows<{ id: string }>(db, "select public.request_connection($1, $2, 'Hi Ama') as id", [ama, eventId]),
    );
    const pending = await as(db, kofi, () => rows(db, "select phone from public.profile_contacts where user_id = $1", [ama]));
    expect(pending).toEqual([]);

    await as(db, ama, () => db.query("select public.respond_connection($1, true)", [id]));
    const after = await as(db, kofi, () => rows(db, "select phone from public.profile_contacts where user_id = $1", [ama]));
    expect(after).toEqual([{ phone: "+233200000000" }]);
  });

  it("does not allow connection requests to hidden attendees", async () => {
    await expect(
      as(db, kofi, () => db.query("select public.request_connection($1, $2, '')", [hidden, eventId])),
    ).rejects.toThrow(/not_allowed/);
  });

  it("hides people from each other after a block", async () => {
    await as(db, kofi, () => db.query("insert into public.blocks (blocker_id, blocked_id) values ($1, $2)", [kofi, ama]));
    const kofiSees = await as(db, kofi, () => rows(db, "select id from public.profiles where id = $1", [ama]));
    const amaSees = await as(db, ama, () => rows(db, "select id from public.profiles where id = $1", [kofi]));
    expect(kofiSees).toEqual([]);
    expect(amaSees).toEqual([]);
    await as(db, kofi, () => db.query("delete from public.blocks where blocker_id = $1", [kofi]));
  });
});

describe("reports", () => {
  it("lets attendees report, and only the reporter and event admins read it", async () => {
    await as(db, kofi, () =>
      db.query("insert into public.reports (reporter_id, event_id, target_user_id, reason) values ($1, $2, $3, 'spam')", [kofi, eventId, ama]),
    );
    expect(await as(db, kofi, () => rows(db, "select id from public.reports"))).toHaveLength(1);
    expect(await as(db, owner, () => rows(db, "select id from public.reports"))).toHaveLength(1);
    expect(await as(db, ama, () => rows(db, "select id from public.reports"))).toHaveLength(0);
    expect(await as(db, mc, () => rows(db, "select id from public.reports"))).toHaveLength(0);
  });

  it("does not let anyone file a report in someone else's name", async () => {
    await expect(
      as(db, kofi, () =>
        db.query("insert into public.reports (reporter_id, event_id, target_user_id, reason) values ($1, $2, $3, 'spam')", [ama, eventId, hidden]),
      ),
    ).rejects.toThrow();
  });
});

describe("polls", () => {
  let pollId: string, yes: string, no: string;

  beforeAll(async () => {
    [{ id: pollId }] = await as(db, mc, () =>
      rows<{ id: string }>(db, "insert into public.polls (event_id, question, kind) values ($1, 'Ready?', 'quiz') returning id", [eventId]),
    );
    [{ id: yes }] = await as(db, mc, () => rows<{ id: string }>(db, "insert into public.poll_options (poll_id, label, position) values ($1, 'Yes', 0) returning id", [pollId]));
    [{ id: no }] = await as(db, mc, () => rows<{ id: string }>(db, "insert into public.poll_options (poll_id, label, position) values ($1, 'No', 1) returning id", [pollId]));
    await as(db, mc, () => db.query("update public.polls set correct_option_id = $2 where id = $1", [pollId, yes]));
  });

  it("rejects votes on a poll that is not open", async () => {
    await expect(as(db, ama, () => db.query("select public.cast_vote($1, $2)", [pollId, yes]))).rejects.toThrow(/poll_closed/);
  });

  it("counts one vote per person and never exposes the quiz answer while open", async () => {
    await as(db, mc, () => db.query("update public.polls set status = 'open' where id = $1", [pollId]));
    await as(db, ama, () => db.query("select public.cast_vote($1, $2)", [pollId, no]));
    await as(db, ama, () => db.query("select public.cast_vote($1, $2)", [pollId, yes]));
    await as(db, kofi, () => db.query("select public.cast_vote($1, $2)", [pollId, yes]));

    await expect(
      as(db, kofi, () => rows(db, "select correct_option_id from public.polls where id = $1", [pollId])),
    ).rejects.toThrow();

    const open = await as(db, kofi, () => rows<{ label: string; votes: string; is_correct: boolean | null }>(db, "select label, votes, is_correct from public.poll_results($1)", [pollId]));
    expect(open.map((r) => [r.label, Number(r.votes), r.is_correct])).toEqual([
      ["Yes", 2, null],
      ["No", 0, null],
    ]);

    await as(db, mc, () => db.query("update public.polls set status = 'closed' where id = $1", [pollId]));
    const closed = await as(db, kofi, () => rows<{ is_correct: boolean }>(db, "select is_correct from public.poll_results($1)", [pollId]));
    expect(closed.map((r) => r.is_correct)).toEqual([true, false]);
  });

  it("does not let outsiders vote", async () => {
    await as(db, mc, () => db.query("update public.polls set status = 'open' where id = $1", [pollId]));
    await expect(as(db, outsider, () => db.query("select public.cast_vote($1, $2)", [pollId, yes]))).rejects.toThrow(/not_allowed/);
  });
});

describe("Spotlight consent", () => {
  it("only invites attendees who opted in, and only runners can invite", async () => {
    await expect(as(db, kofi, () => db.query("select public.invite_random_spotlight($1)", [eventId]))).rejects.toThrow(/not_allowed/);
    const [{ id }] = await as(db, mc, () => rows<{ id: string }>(db, "select public.invite_random_spotlight($1) as id", [eventId]));
    const [inv] = await rows<{ user_id: string }>(db, "select user_id from public.spotlight_invitations where id = $1", [id]);
    expect(inv.user_id).toBe(ama); // the only attendee with open_to_spotlight
  });

  it("shows nothing publicly until the invitee accepts, then only chosen fields", async () => {
    const [{ id }] = await rows<{ id: string }>(db, "select id from public.spotlight_invitations where user_id = $1", [ama]);
    const before = await as(db, mc, () => rows<{ card: unknown }>(db, "select public.spotlight_public_card($1) as card", [id]));
    expect(before[0].card).toBeNull();

    await expect(as(db, kofi, () => db.query("select public.respond_spotlight($1, true)", [id]))).rejects.toThrow(/invitation_unavailable/);

    await as(db, ama, () => db.query("update public.profiles set headline = 'Designer' where id = $1", [ama]));
    await as(db, ama, () => db.query("select public.respond_spotlight($1, true, array['name'])", [id]));
    const after = await as(db, mc, () => rows<{ card: Record<string, unknown> }>(db, "select public.spotlight_public_card($1) as card", [id]));
    expect(after[0].card).toEqual({ invitation_id: id, name: "Ama" });
  });

  it("lets the attendee end their own Spotlight", async () => {
    const [{ id }] = await rows<{ id: string }>(db, "select id from public.spotlight_invitations where user_id = $1", [ama]);
    await as(db, ama, () => db.query("select public.end_spotlight($1)", [id]));
    const card = await as(db, mc, () => rows<{ card: unknown }>(db, "select public.spotlight_public_card($1) as card", [id]));
    expect(card[0].card).toBeNull();
  });

  it("never asks the same person twice, and fails cleanly when nobody is eligible", async () => {
    await expect(as(db, mc, () => db.query("select public.invite_random_spotlight($1)", [eventId]))).rejects.toThrow(/no_eligible_attendee/);
  });
});

describe("realtime channels", () => {
  it("lets members listen to their event and their own user channel only", async () => {
    const check = (user: string, topic: string) =>
      as(db, user, async () => (await rows<{ ok: boolean }>(db, "select public.can_listen($1) as ok", [topic]))[0].ok);
    expect(await check(kofi, `event:${eventId}`)).toBe(true);
    expect(await check(outsider, `event:${eventId}`)).toBe(false);
    expect(await check(kofi, `user:${kofi}`)).toBe(true);
    expect(await check(kofi, `user:${ama}`)).toBe(false);
    expect(await check(kofi, "event:not-a-uuid")).toBe(false);
  });
});
