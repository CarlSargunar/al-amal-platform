import http from "node:http";
import jwt from "jsonwebtoken";

// The tests write to this database, so it must be named explicitly. They never
// fall back to the DATABASE_URL in .env.
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Set TEST_DATABASE_URL to a disposable Postgres database");

// Stands in for S3 so nothing leaves the machine. Records the deleted paths.
export const deletedFiles = [];
// Any key holds a small PDF, unless a test puts something else (or null) here.
export const storedFiles = new Map();
const pdf = { body: Buffer.from("%PDF-1.4 test") };
const storage = http
  .createServer((req, res) => {
    const path = decodeURIComponent(req.url.split("?")[0]);
    if (req.method === "DELETE") {
      deletedFiles.push(path);
      return res.writeHead(204).end();
    }
    const file = storedFiles.has(path) ? storedFiles.get(path) : pdf;
    if (!file) return res.writeHead(404).end();
    if (req.method === "HEAD") {
      return res.writeHead(200, { "Content-Length": file.size ?? file.body.length }).end();
    }
    res.writeHead(206).end(file.body.subarray(0, 8));
  })
  .listen(0, "127.0.0.1");
await new Promise((resolve) => storage.once("listening", resolve));

Object.assign(process.env, {
  DATABASE_URL: url,
  DIRECT_URL: url,
  JWT_SECRET: "test-secret",
  AWS_REGION: "us-east-1",
  AWS_ACCESS_KEY_ID: "test",
  AWS_SECRET_ACCESS_KEY: "test",
  S3_BUCKET_NAME: "test",
  S3_ENDPOINT: `http://127.0.0.1:${storage.address().port}`,
});

const { default: app } = await import("../src/app.js");
export const { default: prisma } = await import("../src/config/db.js");

const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
export const baseUrl = `http://127.0.0.1:${server.address().port}`;

export const close = async () => {
  server.close();
  storage.close();
  await prisma.$disconnect();
};

let counter = 0;
export const unique = (name) => `${name}-${process.pid}-${Date.now()}-${++counter}`;

export const tokenFor = (user, claims = {}) =>
  jwt.sign({ id: user.id, ...claims }, process.env.JWT_SECRET);

export const api = async (method, path, { as, token, body, headers } = {}) => {
  const cookie = token ?? (as && tokenFor(as));
  const res = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: {
      ...(cookie ? { Cookie: `token=${cookie}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, body: json, headers: res.headers };
};

export const createUser = (role = null, data = {}) =>
  prisma.user.create({
    data: { username: `${unique("user")}@example.com`, role, ...data },
  });

export const createOrg = async (approval = "APPROVED") => {
  const user = await createUser("ORGANIZATION", { status: "ACTIVE" });
  const org = await prisma.organization.create({
    data: {
      name: unique("org"),
      phone: "0591234567",
      type: "test",
      address: {},
      user_id: user.id,
      approval,
    },
  });
  return { user, org };
};

export const patientFields = () => ({
  name: unique("patient"),
  Phone: "0591234567",
  age: 30,
  gender: "MALE",
  city: "Gaza",
  disability_type: "LEFT_LEG",
  disability_percentage: 50,
});

export const createPatient = async () => {
  const user = await createUser("PATIENT", { status: "ACTIVE" });
  const patient = await prisma.patient.create({
    data: {
      ...patientFields(),
      medical_reports_url: `patients/${user.id}/original/report.pdf`,
      user_id: user.id,
      requests: { create: {} },
    },
    include: { requests: true },
  });
  return { user, patient, request: patient.requests[0] };
};

export const createDonor = async () => {
  const user = await createUser("DONOR", { status: "ACTIVE" });
  const donor = await prisma.donor.create({
    data: { user_id: user.id, name: "Test donor", phone: "0591234567", country: "Test" },
  });
  return { user, donor };
};

export const createCampaign = (org, data = {}) =>
  prisma.campaigns.create({
    data: {
      title: unique("campaign"),
      description: "",
      image: "",
      target_amount: 1000,
      collected_amount: 0,
      status: "ACTIVE",
      org_id: org.id,
      ...data,
    },
  });
