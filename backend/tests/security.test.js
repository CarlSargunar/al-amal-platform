import assert from "node:assert/strict";
import { after, afterEach, beforeEach, describe, mock, test } from "node:test";
import {
  api, baseUrl, close, createCampaign, createDonor, createOrg, createPatient,
  createUser, patientFields, prisma, storedFiles, unique,
} from "./helpers.js";

// Loaded after helpers.js has pointed the app at the test database.
const { transporter } = await import("../src/config/mailer.js");
const { limits } = await import("../src/middlewares/rateLimit.js");
const { setApproval } = await import("../src/scripts/organizations.js");

process.env.FRONTEND_BASE_URL = "http://frontend.test";
process.env.PROXY_SECRET = "proxy-secret";

// Replaces the call to Gmail.
let mails = [];
let mailError = null;
mock.method(transporter, "sendMail", (mail, done) => {
  mails.push(mail);
  done(mailError, {});
});

let logs = [];
for (const level of ["log", "error", "warn", "debug", "info"]) {
  mock.method(console, level, (...args) => logs.push(args.map(String).join(" ")));
}

beforeEach(async () => {
  mails = [];
  logs = [];
  mailError = null;
  await prisma.rateLimit.deleteMany();
});
after(close);

const newEmail = () => `${unique("login")}@example.com`;
const requestCode = async (username, options) => {
  const res = await api("POST", "/otp/request", { body: { username }, ...options });
  const text = mails.at(-1)?.text ?? "";
  return { ...res, code: text.match(/code is : (\d{6})/)?.[1], token: text.match(/token=(\w+)/)?.[1] };
};
const verify = (username, code) => api("POST", "/otp/verify", { body: { username, code } });
const wrong = (code) => (code === "000000" ? "000001" : "000000");

describe("organization approval", () => {
  test("a new organization is pending and can't see patients until approved", async () => {
    const { patient, request } = await createPatient();
    const user = await createUser("ORGANIZATION");
    const { status, body: org } = await api("POST", "/organizations", {
      as: user,
      body: { name: "New", type: "x", phone: "0591234567", address: {}, approval: "APPROVED" },
    });
    assert.equal(status, 201);
    assert.equal(org.approval, "PENDING");

    const search = `/requests/recent?search=${patient.name}`;
    const blocked = [
      ["GET", search],
      ["GET", `/requests/${org.id}/recent`],
      ["PUT", `/requests/${request.id}/status`, { status: "INPROGRESS" }],
      ["GET", `/prosthetics/${org.id}/recent/inventory`],
      ["GET", `/prosthetics/organization/${org.id}/granted`],
      ["POST", "/prosthetics/create", { name: "LEFT_LEG" }],
      ["GET", `/campaigns/${org.id}`],
      ["POST", "/campaigns", { title: "x" }],
    ];
    for (const approval of ["PENDING", "REJECTED"]) {
      await prisma.organization.update({ where: { id: org.id }, data: { approval } });
      for (const [method, path, body] of blocked) {
        const res = await api(method, path, { as: user, body });
        assert.equal(res.status, 403, `${approval} ${method} ${path}`);
        assert.equal(res.body.code, "ORGANIZATION_NOT_APPROVED");
        assert.ok(!JSON.stringify(res.body).includes(patient.name));
      }
    }

    // It can still read its own profile, to show that it is waiting.
    assert.equal((await api("GET", `/organizations/${org.id}`, { as: user })).body.approval, "REJECTED");

    await setApproval(org.id, "APPROVED");
    assert.equal((await api("GET", search, { as: user })).body[0].patient.name, patient.name);
  });

  test("withdrawing approval returns unfinished patients to the waiting list", async () => {
    const { user, org } = await createOrg();
    const { request } = await createPatient();
    await api("PUT", `/requests/${request.id}/status`, { as: user, body: { status: "INPROGRESS" } });
    await setApproval(org.id, "REJECTED");
    const saved = await prisma.request.findUnique({ where: { id: request.id } });
    assert.deepEqual([saved.status, saved.organization_id], ["PENDING", null]);
  });

  test("donors can't see or fund a pending organization's campaign", async () => {
    const { org } = await createOrg("PENDING");
    const campaign = await createCampaign(org);
    const { user } = await createDonor();
    const list = await api("GET", "/donor/dashboard", { as: user });
    assert.ok(!list.body.some((c) => c.id === campaign.id));
    const pay = { campaigns_id: campaign.id, amount: 5 };
    assert.equal((await api("POST", "/donor/create-payment", { as: user, body: pay })).status, 404);
  });
});

describe("sign-in codes", () => {
  test("a code works once, and only a keyed hash is stored", async () => {
    const email = newEmail();
    const { status, code } = await requestCode(email);
    assert.equal(status, 200);
    const row = await prisma.emailVerifications.findFirst({ where: { user: { username: email } } });
    assert.ok(!JSON.stringify(row).includes(code));

    const results = await Promise.all([1, 2, 3].map(() => verify(email, code)));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400, 400]);
  });

  test("a code stops working after 5 wrong tries", async () => {
    const email = newEmail();
    const { code } = await requestCode(email);
    for (let i = 0; i < 5; i++) assert.equal((await verify(email, wrong(code))).status, 400);
    assert.equal((await verify(email, code)).status, 400);
  });

  test("the right code still works on the fifth try", async () => {
    const email = newEmail();
    const { code } = await requestCode(email);
    for (let i = 0; i < 4; i++) await verify(email, wrong(code));
    assert.equal((await verify(email, code)).status, 200);
  });

  test("guesses sent at the same time get no extra tries", async () => {
    const email = newEmail();
    const { code } = await requestCode(email);
    await Promise.all(Array.from({ length: 12 }, () => verify(email, wrong(code))));
    const row = await prisma.emailVerifications.findFirst({ where: { user: { username: email } } });
    assert.equal(row.attempts, 5);
    assert.equal((await verify(email, code)).status, 400);
  });

  test("a new code cancels the old code and link", async () => {
    const email = newEmail();
    const old = await requestCode(email);
    let fresh = await requestCode(email);
    if (fresh.code === old.code) fresh = await requestCode(email);
    assert.equal((await verify(email, old.code)).status, 400);
    assert.equal((await api("POST", "/otp/magic-link", { body: { token: old.token } })).status, 400);
    assert.equal((await verify(email, fresh.code)).status, 200);
  });

  test("a magic link works once, and not after its code was used", async () => {
    const email = newEmail();
    const open = (token) => api("POST", "/otp/magic-link", { body: { token } });
    const first = await requestCode(email);
    const results = await Promise.all([1, 2, 3].map(() => open(first.token)));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400, 400]);
    const second = await requestCode(email);
    await verify(email, second.code);
    assert.equal((await open(second.token)).status, 400);
  });

  test("an expired code fails, and an unknown email gets the same answer", async () => {
    const email = newEmail();
    const { code } = await requestCode(email);
    await prisma.emailVerifications.updateMany({
      where: { user: { username: email } },
      data: { expires_at: new Date(Date.now() - 1000) },
    });
    const expired = await verify(email, code);
    const unknown = await verify(newEmail(), "123456");
    assert.equal(expired.status, 400);
    assert.deepEqual(unknown.body, expired.body);
  });
});

describe("rate limits", () => {
  test("requesting codes is limited per email", async () => {
    const email = newEmail();
    for (let i = 0; i < limits.requestCode.email; i++) {
      assert.equal((await requestCode(email)).status, 200);
    }
    const res = await requestCode(email.toUpperCase());
    assert.equal(res.status, 429);
    assert.ok(Number(res.headers.get("retry-after")) > 0);
    assert.equal(mails.length, limits.requestCode.email);
    assert.equal((await requestCode(newEmail())).status, 200);
  });

  test("checking codes is limited per email, across new codes", async () => {
    const email = newEmail();
    for (let i = 0; i < limits.verifyCode.email; i++) await verify(email, "000000");
    assert.equal((await verify(email, "000000")).status, 429);
  });

  test("requests are limited per visitor address, and the address can't be faked", async () => {
    const from = (ip, secret) => ({ headers: { "x-client-ip": ip, "x-proxy-secret": secret } });
    const original = limits.requestCode.ip;
    limits.requestCode.ip = 2;
    try {
      const real = process.env.PROXY_SECRET;
      for (let i = 0; i < 2; i++) assert.equal((await requestCode(newEmail(), from("1.1.1.1", real))).status, 200);
      assert.equal((await requestCode(newEmail(), from("1.1.1.1", real))).status, 429);
      assert.equal((await requestCode(newEmail(), from("2.2.2.2", real))).status, 200);
      const faked = [];
      for (let i = 0; i < 3; i++) faked.push((await requestCode(newEmail(), from(`3.3.3.${i}`, "guess"))).status);
      assert.deepEqual(faked, [200, 200, 429]);
    } finally {
      limits.requestCode.ip = original;
    }
  });

  test("no email or address is stored in the counters", async () => {
    const email = newEmail();
    await requestCode(email);
    const rows = JSON.stringify(await prisma.rateLimit.findMany());
    assert.ok(!rows.includes(email) && !rows.includes("127.0.0.1"));
  });
});

describe("cookies and CORS", () => {
  afterEach(() => { delete process.env.NODE_ENV; });

  test("the login cookie is HttpOnly, SameSite=Lax, and Secure in production", async () => {
    process.env.NODE_ENV = "production";
    const email = newEmail();
    const { code } = await requestCode(email);
    for (const res of [await verify(email, code), await api("POST", "/logout")]) {
      const cookie = res.headers.get("set-cookie");
      assert.match(cookie, /HttpOnly/);
      assert.match(cookie, /SameSite=Lax/);
      assert.match(cookie, /Secure/);
    }
  });

  test("localhost is allowed only in development", async () => {
    const allowed = async () => {
      const res = await fetch(`${baseUrl}/api/health`, { headers: { Origin: "http://localhost:3000" } });
      return res.headers.get("access-control-allow-origin");
    };
    process.env.NODE_ENV = "production";
    assert.equal(await allowed(), null);
    process.env.NODE_ENV = "development";
    assert.equal(await allowed(), "http://localhost:3000");
  });
});

describe("uploads", () => {
  const ask = (user, body) =>
    api("POST", "/patient/upload-patient-files", {
      as: user,
      body: { filename: "a.pdf", contentType: "application/pdf", size: 1000, ...body },
    });

  test("only PDF, JPEG and PNG up to 10 MB get an upload link", async () => {
    const user = await createUser("PATIENT");
    for (const contentType of ["application/pdf", "image/jpeg", "image/png"]) {
      assert.equal((await ask(user, { contentType })).status, 200, contentType);
    }
    for (const contentType of ["text/html", "image/svg+xml", "application/msword", ""]) {
      assert.equal((await ask(user, { contentType })).status, 400, contentType);
    }
    for (const size of [0, 10 * 1024 * 1024 + 1, undefined]) {
      assert.equal((await ask(user, { size })).status, 400, String(size));
    }
    // Storage itself refuses another type or size, because both are signed.
    const { url } = (await ask(user)).body;
    const signed = new URL(url).searchParams.get("X-Amz-SignedHeaders").split(";");
    assert.ok(signed.includes("content-length") && signed.includes("content-type"), signed.join());
  });

  test("a stored file that isn't what it claims is rejected and deleted", async () => {
    const user = await createUser("PATIENT");
    const register = (key) =>
      api("POST", "/patient/register", { as: user, body: { ...patientFields(), medical_reports_url: key } });
    const { key } = (await ask(user)).body;

    const bad = [
      { body: Buffer.from("<html><script>") },
      { body: Buffer.from("%PDF-1.4"), size: 10 * 1024 * 1024 + 1 },
      null,
    ];
    for (const file of bad) {
      storedFiles.set(`/test/${key}`, file);
      assert.equal((await register(key)).status, 400);
    }
    storedFiles.set(`/test/${key}`, { body: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]) });
    assert.equal((await register(key)).status, 201);
  });
});

describe("stock", () => {
  const claim = async (user) => {
    const { request } = await createPatient();
    await api("PUT", `/requests/${request.id}/status`, { as: user, body: { status: "INPROGRESS" } });
    return request.id;
  };
  const grant = (user, id, inventory_id) =>
    api("PUT", `/requests/${id}/status`, { as: user, body: { status: "COMPLETED", inventory_id } });
  const item = (org, quantity) =>
    prisma.prosthetic_Inventory.create({ data: { name: "LEFT_LEG", org_id: org.id, quantity } });
  const quantity = async (id) => (await prisma.prosthetic_Inventory.findUnique({ where: { id } })).quantity;

  test("stock can't go below zero when the last item is given twice at once", async () => {
    const { user, org } = await createOrg();
    const { id } = await item(org, 1);
    const requests = [await claim(user), await claim(user), await claim(user)];
    const results = await Promise.all(requests.map((r) => grant(user, r, id)));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
    assert.equal(await quantity(id), 0);
    // The requests that got nothing are unchanged.
    const saved = await prisma.request.findMany({ where: { id: { in: requests } } });
    assert.equal(saved.filter((r) => r.status === "INPROGRESS" && r.inventory_id === null).length, 2);
  });

  test("a request gets one item, even if the button is pressed again", async () => {
    const { user, org } = await createOrg();
    const { id } = await item(org, 5);
    const request = await claim(user);
    const results = await Promise.all([1, 2, 3].map(() => grant(user, request, id)));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 404, 404]);
    assert.equal(await quantity(id), 4);
    const release = await api("PUT", `/requests/${request}/status`, { as: user, body: { status: "PENDING" } });
    assert.equal(release.status, 404);
  });

  test("negative stock is refused by the API and by the database", async () => {
    const { user, org } = await createOrg();
    const { id } = await item(org, 1);
    const res = await api("POST", "/prosthetics/update", { as: user, body: { id, quantity: -5 } });
    assert.equal(res.status, 400);
    await assert.rejects(prisma.prosthetic_Inventory.update({ where: { id }, data: { quantity: -1 } }));
    assert.equal(await quantity(id), 1);
  });
});

describe("errors and logs", () => {
  test("internal errors stay out of the answer, and private data out of the logs", async () => {
    const email = newEmail();
    mailError = new Error(`550 mailbox ${email} at smtp.internal rejected`);
    const { status, body } = await requestCode(email);
    assert.equal(status, 500);
    assert.ok(!/smtp|550|otp/i.test(JSON.stringify(body)));
    mailError = null;

    const { code, token } = await requestCode(email);
    await verify(email, wrong(code));
    const { user, patient } = await createPatient();
    await api("GET", "/patient/requestDetails", { as: user });
    await api("PUT", "/patient/requestDetails", { as: user, body: { name: patient.name } });

    const output = logs.join("\n");
    assert.ok(output.includes("POST /api/otp/request"), "the failure is still logged");
    for (const secret of [email, code, token, patient.name]) assert.ok(!output.includes(secret));
  });

  test("a body that isn't JSON is a 400 without details", async () => {
    const res = await fetch(`${baseUrl}/api/otp/request`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{private",
    });
    assert.equal(res.status, 400);
    assert.ok(!(await res.text()).includes("private"));
  });
});
