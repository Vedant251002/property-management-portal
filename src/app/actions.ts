"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireManager, requireTenant, signIn, signOut } from "@/lib/auth";

export async function loginAction(_prev: string | null, form: FormData): Promise<string | null> {
  const ok = await signIn(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
  if (!ok) return "That email and password don't match.";
  redirect("/");
}

export async function logoutAction() {
  signOut();
  redirect("/login");
}

// ── Manager ────────────────────────────────────────────────────────────────
export async function markPaid(form: FormData) {
  await requireManager();
  const id = Number(form.get("chargeId"));
  const method = z.enum(["UPI", "Bank transfer", "Cash", "Cheque"]).parse(form.get("method") ?? "UPI");
  const charge = await prisma.rentCharge.findUniqueOrThrow({ where: { id } });
  await prisma.rentCharge.update({
    where: { id },
    data: { paidAt: new Date(), method: charge.method ?? method, reference: charge.reference ?? (String(form.get("reference") ?? "") || null) },
  });
  revalidatePath("/", "layout");
}

const RequestUpdate = z.object({
  id: z.coerce.number(),
  status: z.enum(["Open", "Scheduled", "In progress", "Resolved"]),
  assignedTo: z.string().trim().max(80).optional(),
  note: z.string().trim().max(500).optional(),
});

export async function updateRequest(form: FormData) {
  const user = await requireManager();
  const data = RequestUpdate.parse(Object.fromEntries(form));
  await prisma.maintenanceRequest.update({
    where: { id: data.id },
    data: { status: data.status, assignedTo: data.assignedTo || null },
  });
  if (data.note) await prisma.requestUpdate.create({ data: { requestId: data.id, author: user.name, note: data.note } });
  revalidatePath("/", "layout");
}

// ── Tenant ─────────────────────────────────────────────────────────────────
const NewRequest = z.object({
  title: z.string().trim().min(3).max(100),
  details: z.string().trim().min(3).max(1000),
  category: z.enum(["Plumbing", "Electrical", "Appliance", "Carpentry", "Other"]),
  priority: z.enum(["Low", "Normal", "Urgent"]),
});

export async function createRequest(form: FormData) {
  const user = await requireTenant();
  const data = NewRequest.parse(Object.fromEntries(form));
  const lease = await prisma.lease.findFirstOrThrow({ where: { tenantId: user.tenantId, active: true } });
  await prisma.maintenanceRequest.create({ data: { ...data, unitId: lease.unitId, tenantId: user.tenantId } });
  revalidatePath("/", "layout");
}

export async function reportPayment(form: FormData) {
  const user = await requireTenant();
  const id = Number(form.get("chargeId"));
  const reference = z.string().trim().min(4).max(40).parse(form.get("reference"));
  const charge = await prisma.rentCharge.findUniqueOrThrow({ where: { id }, include: { lease: true } });
  if (charge.lease.tenantId !== user.tenantId) throw new Error("Not your rent");
  await prisma.rentCharge.update({ where: { id }, data: { reportedAt: new Date(), reference, method: "UPI" } });
  revalidatePath("/", "layout");
}
