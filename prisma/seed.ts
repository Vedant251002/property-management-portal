// Demo data: two fictional apartment buildings in Ahmedabad with tenants,
// three months of rent history and a few repair requests. Re-running resets all data.
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/db";
import { currentMonth } from "../src/lib/format";
import { dueDateFor, ensureCharges } from "../src/lib/rent";

const monthsAgo = (n: number) => {
  const [y, m] = currentMonth().split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 - n, 1, 6));
};

async function main() {
  await prisma.requestUpdate.deleteMany();
  await prisma.maintenanceRequest.deleteMany();
  await prisma.rentCharge.deleteMany();
  await prisma.lease.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.property.deleteMany();

  const hash = await bcrypt.hash("demo1234", 10);
  await prisma.user.create({ data: { email: "manager@demo.in", name: "Kavita Shah", passwordHash: hash, role: "manager" } });

  const shanti = await prisma.property.create({ data: { name: "Shanti Residency", address: "Satellite Road, Ahmedabad" } });
  const maple = await prisma.property.create({ data: { name: "Maple Heights", address: "Bopal, Ahmedabad" } });

  const units = [
    ...["A-101", "A-102", "A-201", "A-202", "A-301", "A-302", "A-401", "A-402"].map((label, i) => ({
      propertyId: shanti.id, label, bedrooms: i % 2 ? 3 : 2, areaSqft: i % 2 ? 1450 : 1100, rent: i % 2 ? 26000 : 19500,
    })),
    ...["B-11", "B-12", "B-21", "B-22", "B-31", "B-32"].map((label, i) => ({
      propertyId: maple.id, label, bedrooms: i % 3 === 2 ? 1 : 2, areaSqft: i % 3 === 2 ? 650 : 980, rent: i % 3 === 2 ? 12500 : 17000,
    })),
  ];
  const created: Awaited<ReturnType<typeof prisma.unit.create>>[] = [];
  for (const u of units) created.push(await prisma.unit.create({ data: u }));

  const people = [
    ["Rohan Mehta", "9824012345"], ["Sneha Iyer", "9898023456"], ["Farhan Qureshi", "9727034567"], ["Anjali Desai", "9925045678"],
    ["Vikram Rao", "9879056789"], ["Pooja Nair", "9824067890"], ["Harsh Patel", "9898078901"], ["Meghna Joshi", "9727089012"],
    ["Arjun Kapoor", "9925090123"], ["Nidhi Trivedi", "9879001234"], ["Sameer Khan", "9824011223"],
  ];
  // Which unit each person rents (indexes into `created`); 3 units stay vacant.
  const occupied = [5, 0, 1, 2, 3, 6, 8, 9, 10, 12, 13];
  const tenants: Awaited<ReturnType<typeof prisma.tenant.create>>[] = [];
  for (const [i, [name, phone]] of people.entries()) {
    const email = i === 0 ? "tenant@demo.in" : `${name.split(" ")[0].toLowerCase()}@example.com`;
    const tenant = await prisma.tenant.create({ data: { name, phone: `91${phone}`, email } });
    tenants.push(tenant);
    const unit = created[occupied[i]];
    await prisma.lease.create({
      data: {
        unitId: unit.id, tenantId: tenant.id, rent: unit.rent, deposit: unit.rent * 3,
        dueDay: [1, 5, 5, 1, 10, 5, 1, 7, 5, 1, 10][i],
        startDate: monthsAgo(i % 3 === 0 ? 8 : 4), endDate: new Date(monthsAgo(-7).getTime()),
      },
    });
  }
  await prisma.user.create({ data: { email: "tenant@demo.in", name: "Rohan Mehta", passwordHash: hash, role: "tenant", tenantId: tenants[0].id } });

  await ensureCharges();
  // Everything before this month is paid, except two late tenants.
  const thisMonth = currentMonth();
  const charges = await prisma.rentCharge.findMany({ include: { lease: true } });
  const late = new Set([tenants[4].id, tenants[8].id]);
  const methods = ["UPI", "UPI", "Bank transfer", "UPI", "Cheque"];
  for (const c of charges) {
    const isLate = late.has(c.lease.tenantId);
    const paidThisMonth = c.month === thisMonth && !isLate && tenants.findIndex((t) => t.id === c.lease.tenantId) !== 0;
    if ((c.month < thisMonth && !(isLate && c.month >= currentMonth(monthsAgo(1)))) || paidThisMonth) {
      const due = dueDateFor(c.month, c.lease.dueDay);
      await prisma.rentCharge.update({
        where: { id: c.id },
        data: {
          paidAt: new Date(due.getTime() - (c.id % 3) * 86_400_000),
          method: methods[c.id % methods.length],
          reference: `UTR${(4300000 + c.id * 7919).toString()}`,
        },
      });
    }
  }

  const unitOf = (i: number) => created[occupied[i]];
  const requests: { t: number; title: string; details: string; category: string; priority: string; status: string; assignedTo?: string; days: number; updates?: string[] }[] = [
    { t: 0, title: "Kitchen sink is leaking", details: "Water drips from the pipe under the sink when the tap is on.", category: "Plumbing", priority: "Normal", status: "Scheduled", assignedTo: "Ramesh (plumber)", days: 2, updates: ["Plumber visit booked for tomorrow, 11 AM."] },
    { t: 3, title: "No power in the bedroom sockets", details: "Lights work but the sockets in the main bedroom have no power since last night.", category: "Electrical", priority: "Urgent", status: "In progress", assignedTo: "Suresh Electricals", days: 1, updates: ["Electrician on site, checking the circuit breaker."] },
    { t: 5, title: "Wardrobe door hinge broken", details: "Left door of the wardrobe has come off its hinge.", category: "Carpentry", priority: "Low", status: "Open", days: 0 },
    { t: 7, title: "Geyser not heating", details: "Bathroom geyser switches on but the water stays cold.", category: "Appliance", priority: "Normal", status: "Open", days: 1 },
    { t: 2, title: "Bathroom tap replaced", details: "Tap was loose and leaking.", category: "Plumbing", priority: "Normal", status: "Resolved", assignedTo: "Ramesh (plumber)", days: 9, updates: ["Tap replaced. Tenant confirmed it is fixed."] },
    { t: 9, title: "Seepage on the balcony wall", details: "Damp patch spreading on the balcony wall after the rains.", category: "Other", priority: "Normal", status: "Scheduled", assignedTo: "Waterproofing contractor", days: 4, updates: ["Inspection on Monday."] },
  ];
  for (const r of requests) {
    const createdAt = new Date(Date.now() - r.days * 86_400_000 - 3 * 3600_000);
    const req = await prisma.maintenanceRequest.create({
      data: {
        unitId: unitOf(r.t).id, tenantId: tenants[r.t].id, title: r.title, details: r.details, category: r.category,
        priority: r.priority, status: r.status, assignedTo: r.assignedTo, createdAt,
      },
    });
    for (const note of r.updates ?? []) {
      await prisma.requestUpdate.create({ data: { requestId: req.id, author: "Kavita Shah", note, createdAt: new Date(createdAt.getTime() + 5 * 3600_000) } });
    }
  }

  console.log("Demo data ready. Manager: manager@demo.in / demo1234 · Tenant: tenant@demo.in / demo1234");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
