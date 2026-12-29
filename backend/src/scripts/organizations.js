// Approves organizations. Run from your own computer with the production
// DATABASE_URL; no API route can do this, so a stolen login can't either.
//
//   npm run org -- list
//   npm run org -- documents <id>
//   npm run org -- approve <id>
//   npm run org -- reject <id>     (also withdraws an earlier approval)
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import prisma from "../config/db.js";

export const setApproval = (id, approval) =>
  prisma.$transaction(async (tx) => {
    const org = await tx.organization.update({ where: { id }, data: { approval } });
    if (approval !== "APPROVED") {
      // Patients it was handling go back to the waiting list for others.
      await tx.request.updateMany({
        where: { organization_id: id, inventory_id: null, status: { in: ["INPROGRESS", "ASSIGNED"] } },
        data: { organization_id: null, status: "PENDING" },
      });
    }
    return org;
  });

const main = async ([command, idArg]) => {
  console.log(`Database: ${new URL(process.env.DATABASE_URL).host}\n`);

  if (command === "list") {
    const orgs = await prisma.organization.findMany({
      orderBy: [{ approval: "asc" }, { id: "asc" }],
      include: { user: { select: { username: true } } },
    });
    console.table(orgs.map((o) => ({
      id: o.id, approval: o.approval, name: o.name, type: o.type, phone: o.phone,
      email: o.user.username, registered: o.created_at.toISOString().slice(0, 10),
    })));
    return;
  }

  const id = Number(idArg);
  if (!["documents", "approve", "reject"].includes(command) || !Number.isInteger(id)) {
    throw new Error("Usage: npm run org -- list | documents <id> | approve <id> | reject <id>");
  }
  const org = await prisma.organization.findUnique({ where: { id } });
  if (!org) throw new Error(`There is no organization ${id}`);

  if (command === "documents") {
    const { getSignedUrlForFile } = await import("../services/s3-service.js");
    for (const field of ["registrationCertificate", "professionalLicense"]) {
      console.log(`${field}: ${(org[field] && (await getSignedUrlForFile(org[field]))) || "missing"}\n`);
    }
    console.log("The links work for 5 minutes.");
    return;
  }

  const input = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await input.question(`${command} "${org.name}" (id ${id}, now ${org.approval})? Type yes: `);
  input.close();
  if (answer.trim() !== "yes") return console.log("Nothing changed.");
  const saved = await setApproval(id, command === "approve" ? "APPROVED" : "REJECTED");
  console.log(`${saved.name}: ${saved.approval}`);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2))
    .catch((err) => { console.error(err.message); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
}
