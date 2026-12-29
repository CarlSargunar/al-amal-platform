import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import {
  api,
  close,
  createCampaign,
  createDonor,
  createOrg,
  createPatient,
  createUser,
  deletedFiles,
  patientFields,
  prisma,
  tokenFor,
} from "./helpers.js";

let a, b, patient, donor;

before(async () => {
  [a, b, patient, donor] = await Promise.all([
    createOrg(),
    createOrg(),
    createPatient(),
    createDonor(),
  ]);
});
after(close);

// Every route that needs a login, called as organization A's own resources.
const protectedRoutes = () => [
  ["GET", "/requests/recent"],
  ["GET", `/requests/${a.org.id}/recent`],
  ["PUT", `/requests/${patient.request.id}/status`],
  ["POST", "/campaigns/upload-url"],
  ["GET", `/campaigns/${a.org.id}`],
  ["GET", `/campaigns/${a.org.id}/recent/campaigns`],
  ["GET", `/campaigns/${a.org.id}/active/campaigns`],
  ["POST", "/campaigns"],
  ["PUT", "/campaigns/1"],
  ["DELETE", "/campaigns/1"],
  ["POST", "/prosthetics/create"],
  ["POST", "/prosthetics/delete"],
  ["POST", "/prosthetics/update"],
  ["GET", `/prosthetics/organization/${a.org.id}/granted`],
  ["GET", `/prosthetics/${a.org.id}/recent/inventory`],
  ["POST", "/organizations/upload-url"],
  ["POST", "/organizations"],
  ["GET", `/organizations/by-user/${a.user.id}`],
  ["GET", `/organizations/${a.org.id}`],
  ["GET", `/organizations/${a.org.id}/documents`],
  ["POST", "/patient/upload-patient-files"],
  ["POST", "/patient/register"],
  ["GET", "/patient/requestDetails"],
  ["PUT", "/patient/requestDetails"],
  ["POST", "/donor/form"],
  ["GET", "/donor/dashboard"],
  ["GET", "/donor/my-donations"],
  ["POST", "/donor/create-payment"],
  ["GET", `/donor/by-user/${donor.user.id}`],
  ["POST", "/roles/assign-role"],
];

describe("login", () => {
  test("protected routes return 401 without a login", async () => {
    for (const [method, path] of protectedRoutes()) {
      const { status } = await api(method, path);
      assert.equal(status, 401, `${method} ${path}`);
    }
  });

  test("an invalid token or deleted user returns 401", async () => {
    const path = "/requests/recent";
    assert.equal((await api("GET", path, { token: "nonsense" })).status, 401);
    assert.equal((await api("GET", path, { token: tokenFor({ id: 2147483647 }) })).status, 401);
  });

  test("a suspended user returns 403", async () => {
    const user = await createUser("ORGANIZATION", { status: "SUSPENDED" });
    assert.equal((await api("GET", "/requests/recent", { as: user })).status, 403);
  });

  test("public routes stay public", async () => {
    assert.equal((await api("GET", "/health")).status, 200);
    assert.equal((await api("GET", "/patient/prosthetic")).status, 200);
  });
});

describe("roles", () => {
  test("the role comes from the database, not the token", async () => {
    const stale = tokenFor(a.user, { role: null });
    assert.equal((await api("GET", "/requests/recent", { token: stale })).status, 200);
    const forged = tokenFor(donor.user, { role: "ORGANIZATION" });
    assert.equal((await api("GET", "/requests/recent", { token: forged })).status, 403);
  });

  test("patients and donors can't use organization routes", async () => {
    const routes = protectedRoutes().filter(([, path]) =>
      /^\/(requests|campaigns|prosthetics|organizations)/.test(path)
    );
    for (const { user } of [patient, donor]) {
      for (const [method, path] of routes) {
        const { status } = await api(method, path, { as: user });
        assert.equal(status, 403, `${user.role} ${method} ${path}`);
      }
    }
  });

  test("a role can be changed until there is a profile, then not", async () => {
    const user = await createUser();
    const assign = (as, role) => api("POST", "/roles/assign-role", { as, body: { role } });
    assert.equal((await assign(user, "DONOR")).status, 200);
    assert.equal((await assign(user, "PATIENT")).status, 200);
    assert.equal((await assign(user, "ADMIN")).status, 400);
    assert.equal((await assign(donor.user, "ORGANIZATION")).status, 409);
    assert.equal((await api("GET", "/requests/recent", { as: donor.user })).status, 403);
  });
});

describe("organizations", () => {
  test("can read their own data but not another organization's", async () => {
    const paths = (id) => [
      `/requests/${id}/recent`,
      `/campaigns/${id}`,
      `/campaigns/${id}/recent/campaigns`,
      `/campaigns/${id}/active/campaigns`,
      `/prosthetics/organization/${id}/granted`,
      `/prosthetics/${id}/recent/inventory`,
      `/organizations/${id}`,
      `/organizations/${id}/documents`,
    ];
    for (const path of [...paths(a.org.id), `/organizations/by-user/${a.user.id}`]) {
      assert.equal((await api("GET", path, { as: a.user })).status, 200, path);
    }
    for (const path of [...paths(b.org.id), `/organizations/by-user/${b.user.id}`]) {
      assert.equal((await api("GET", path, { as: a.user })).status, 403, path);
    }
  });

  test("registration uses the session user and only accepts the caller's own files", async () => {
    const user = await createUser("ORGANIZATION");
    const payload = { name: "New org", type: "test", phone: "0591234567", address: {} };
    const register = (body) =>
      api("POST", "/organizations", { as: user, body: { ...payload, ...body } });

    for (const key of [patient.patient.medical_reports_url, `organizations/${a.user.id}/x/f.pdf`]) {
      assert.equal((await register({ registrationCertificate: key })).status, 400);
    }

    const upload = await api("POST", "/organizations/upload-url", {
      as: user,
      body: { filename: "../../licence.pdf", contentType: "application/pdf", size: 1000 },
    });
    assert.match(upload.body.key, new RegExp(`^organizations/${user.id}/[^/]+/licence\\.pdf$`));

    const created = await register({ user_id: a.user.id, registrationCertificate: upload.body.key });
    assert.equal(created.status, 201);
    assert.equal(created.body.user_id, user.id);
    assert.equal((await register({})).status, 409);
  });

  test("documents never link to a patient's report, even on an old row", async () => {
    const { user, org } = await createOrg();
    await prisma.organization.update({
      where: { id: org.id },
      data: {
        registrationCertificate: patient.patient.medical_reports_url,
        professionalLicense: "organizations/1700000000000-old.pdf",
      },
    });
    const { body } = await api("GET", `/organizations/${org.id}/documents`, { as: user });
    assert.equal(body.registrationUrl, null);
    assert.match(body.licenseUrl, /^http/);
  });
});

describe("campaigns", () => {
  test("creating sets the owner from the session and the total to zero", async () => {
    const body = {
      title: "Campaign",
      target_amount: 100,
      start_date: "2027-01-01",
      end_date: "2027-02-01",
      org_id: b.org.id,
      collected_amount: 999,
    };
    const { status, body: created } = await api("POST", "/campaigns", { as: a.user, body });
    assert.equal(status, 201);
    assert.equal(created.org_id, a.org.id);
    assert.equal(created.collected_amount, 0);

    const stolen = { ...body, image: patient.patient.medical_reports_url };
    assert.equal((await api("POST", "/campaigns", { as: a.user, body: stolen })).status, 400);
  });

  test("editing ignores protected fields, including what the edit form sends back", async () => {
    const campaign = await createCampaign(a.org, {
      collected_amount: 50,
      image: "organizations/1700000000000-old.jpg",
    });
    const { status } = await api("PUT", `/campaigns/${campaign.id}`, {
      as: a.user,
      body: {
        ...campaign,
        imageUrl: "http://example.com/signed",
        title: "New title",
        collected_amount: 99999,
        org_id: b.org.id,
      },
    });
    assert.equal(status, 200);
    const saved = await prisma.campaigns.findUnique({ where: { id: campaign.id } });
    assert.deepEqual(saved, { ...campaign, title: "New title" });

    const image = patient.patient.medical_reports_url;
    const res = await api("PUT", `/campaigns/${campaign.id}`, { as: a.user, body: { image } });
    assert.equal(res.status, 400);
  });

  test("another organization's campaign can't be edited or deleted", async () => {
    const campaign = await createCampaign(b.org);
    const path = `/campaigns/${campaign.id}`;
    assert.equal((await api("PUT", path, { as: a.user, body: { title: "x" } })).status, 404);
    assert.equal((await api("DELETE", path, { as: a.user })).status, 404);
    assert.deepEqual(await prisma.campaigns.findUnique({ where: { id: campaign.id } }), campaign);
    assert.equal((await api("DELETE", path, { as: b.user })).status, 200);
  });
});

describe("inventory", () => {
  test("changes only affect the caller's own stock", async () => {
    const item = { name: "LEFT_ARM", details: { size: "M" }, quantity: 3 };
    const mine = await api("POST", "/prosthetics/create", {
      as: a.user,
      body: { ...item, org_id: b.org.id },
    });
    assert.equal(mine.body.org_id, a.org.id);
    const theirs = await prisma.prosthetic_Inventory.create({ data: { ...item, org_id: b.org.id } });

    // An identical item of the caller's own must not change either.
    const twin = (await api("POST", "/prosthetics/create", { as: a.user, body: item })).body;
    const change = (path, body) => api("POST", `/prosthetics/${path}`, { as: a.user, body });

    assert.equal((await change("update", { id: mine.body.id, quantity: 9 })).body.quantity, 9);
    assert.equal((await change("delete", { id: mine.body.id })).status, 200);
    assert.equal((await change("update", { id: theirs.id, quantity: 9 })).status, 404);
    assert.equal((await change("delete", { id: theirs.id })).status, 404);

    const left = await prisma.prosthetic_Inventory.findUnique({ where: { id: twin.id } });
    assert.equal(left.quantity, 3);
    assert.deepEqual(
      await prisma.prosthetic_Inventory.findUnique({ where: { id: theirs.id } }),
      theirs
    );
  });
});

describe("patient requests", () => {
  const setStatus = (as, id, body) => api("PUT", `/requests/${id}/status`, { as, body });

  test("lists contain only the fields the screens show", async () => {
    const p = await createPatient();
    const expected = ["age", "city", "disability_percentage", "disability_type", "name"];
    const pending = await api("GET", `/requests/recent?search=${p.patient.name}`, { as: a.user });
    assert.equal(pending.body.length, 1);
    assert.deepEqual(Object.keys(pending.body[0].patient).sort(), expected);

    await setStatus(a.user, p.request.id, { status: "INPROGRESS" });
    const own = await api("GET", `/requests/${a.org.id}/recent`, { as: a.user });
    assert.deepEqual(Object.keys(own.body[0].patient).sort(), expected);
  });

  test("claim, grant and release only work for the organization that owns the request", async () => {
    const { request } = await createPatient();
    const stock = (org) =>
      prisma.prosthetic_Inventory.create({ data: { name: "LEFT_LEG", org_id: org.id } });
    const [stockA, stockB] = await Promise.all([stock(a.org), stock(b.org)]);

    // Unclaimed requests can only be claimed.
    assert.equal((await setStatus(a.user, request.id, { status: "COMPLETED" })).status, 404);

    // Two organizations claiming at once: exactly one wins.
    const claims = await Promise.all(
      [a, b].map(({ user }) => setStatus(user, request.id, { status: "INPROGRESS" }))
    );
    assert.deepEqual(claims.map((c) => c.status).sort(), [200, 404]);
    const [owner, other, ownStock, otherStock] =
      claims[0].status === 200 ? [a, b, stockA, stockB] : [b, a, stockB, stockA];

    assert.equal((await setStatus(other.user, request.id, { status: "PENDING" })).status, 404);

    // Granting another organization's stock changes nothing.
    const wrongStock = { status: "COMPLETED", inventory_id: otherStock.id };
    assert.equal((await setStatus(owner.user, request.id, wrongStock)).status, 404);
    const current = () => prisma.request.findUnique({ where: { id: request.id } });
    assert.equal((await current()).status, "INPROGRESS");

    assert.equal((await setStatus(owner.user, request.id, { status: "PENDING" })).status, 200);
    assert.equal((await current()).organization_id, null);

    await setStatus(owner.user, request.id, { status: "INPROGRESS" });
    const grant = { status: "COMPLETED", inventory_id: ownStock.id };
    assert.equal((await setStatus(owner.user, request.id, grant)).status, 200);
    assert.equal((await current()).inventory_id, ownStock.id);

    const granted = await api("GET", `/prosthetics/organization/${owner.org.id}/granted`, {
      as: owner.user,
    });
    const item = granted.body.find((i) => i.id === ownStock.id);
    assert.deepEqual(Object.keys(item.requests[0].patient), ["name"]);
  });
});

describe("patients", () => {
  test("registration uses the session user and only accepts the caller's own report", async () => {
    const user = await createUser("PATIENT");
    const register = (body) =>
      api("POST", "/patient/register", { as: user, body: { ...patientFields(), ...body } });

    const stolen = patient.patient.medical_reports_url;
    assert.equal((await register({ medical_reports_url: stolen })).status, 400);

    const upload = await api("POST", "/patient/upload-patient-files", {
      as: user,
      body: { filename: "report.pdf", contentType: "application/pdf", size: 1000 },
    });
    assert.equal(upload.status, 200);
    const created = await register({
      user_id: patient.user.id,
      medical_reports_url: upload.body.key,
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.user_id, user.id);
  });

  test("editing can't change ownership, and only deletes the replaced report", async () => {
    const p = await createPatient();
    const edit = (body) =>
      api("PUT", "/patient/requestDetails", { as: p.user, body: { ...patientFields(), ...body } });
    const saved = () => prisma.patient.findUnique({ where: { id: p.patient.id } });

    assert.equal((await edit({ user_id: donor.user.id, id: 1, city: "Rafah" })).status, 201);
    assert.equal((await saved()).user_id, p.user.id);
    assert.equal((await saved()).city, "Rafah");
    assert.equal(deletedFiles.length, 0);

    const others = patient.patient.medical_reports_url;
    assert.equal((await edit({ medical_reports_url: others })).status, 400);

    const key = `patients/${p.user.id}/new/report.pdf`;
    assert.equal((await edit({ medical_reports_url: key })).status, 201);
    assert.equal((await saved()).medical_reports_url, key);
    assert.deepEqual(deletedFiles, [`/test/${p.patient.medical_reports_url}`]);
  });
});

test("a donor can only look up their own donor id", async () => {
  const other = await createDonor();
  const get = (id) => api("GET", `/donor/by-user/${id}`, { as: donor.user });
  assert.equal((await get(donor.user.id)).body.donorId, donor.donor.id);
  assert.equal((await get(other.user.id)).status, 403);
});
