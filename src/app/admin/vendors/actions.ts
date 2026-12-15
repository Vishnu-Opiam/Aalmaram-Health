"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/guards";
import { notFound } from "@/lib/errors";
import { vendorListingSchema, vendorSchema, vettingSchema } from "@/lib/validation/schemas";
import { recordVetting, refreshSiteTrust } from "@/lib/services/standards";
import { parseDateInput } from "@/domain/shared/dates";
import {
  parseForm,
  runAction,
  successState,
  type FormState,
} from "@/lib/validation/form";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { refreshUrl } from "@/lib/refresh-url";
import { uniqueSlug } from "@/domain/vendors/slug";

export async function createVendorAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction("vendor.create", formData, async () => {
    const user = await requireUser();
    const input = parseForm(vendorSchema, formData);

    const vendor = await prisma.$transaction(async (tx) => {
      const slug = await uniqueSlug(input.name, async (s) => (await tx.vendor.count({ where: { slug: s } })) > 0);
      const created = await tx.vendor.create({ data: { ...input, slug } });
      await logActivity(
        {
          action: ACTIVITY_ACTIONS.VENDOR_CREATED,
          entityType: "Vendor",
          entityId: created.id,
          actorUserId: user.id,
          actorLabel: user.name,
          metadata: { name: created.name },
        },
        tx,
      );
      return created;
    });

    return successState("Vendor created.", `/admin/vendors/${vendor.id}`);
  });

  return result;
}

export async function updateVendorAction(
  vendorId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  return runAction("vendor.update", formData, async () => {
    const user = await requireUser();
    const input = parseForm(vendorSchema, formData);

    const existing = await prisma.vendor.findUnique({
      where: { id: vendorId },
      select: { id: true, status: true },
    });
    if (!existing) throw notFound("That vendor");

    await prisma.$transaction(async (tx) => {
      await tx.vendor.update({ where: { id: vendorId }, data: input });
      await logActivity(
        {
          action: ACTIVITY_ACTIONS.VENDOR_UPDATED,
          entityType: "Vendor",
          entityId: vendorId,
          actorUserId: user.id,
          actorLabel: user.name,
          metadata: {
            name: input.name,
            statusChanged: existing.status !== input.status,
            status: input.status,
          },
        },
        tx,
      );
    });
    return successState(
      "Vendor updated.",
      refreshUrl(`/admin/vendors/${vendorId}`),
    );
  });
}

/** Quick activate/deactivate from the detail view. */
export async function toggleVendorStatusAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  return runAction("vendor.toggle", formData, async () => {
    const user = await requireUser();
    const vendorId = String(formData.get("vendorId") ?? "");
    const vendor = await prisma.vendor.findUnique({
      where: { id: vendorId },
      select: { id: true, name: true, status: true },
    });
    if (!vendor) throw notFound("That vendor");

    const next = vendor.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    await prisma.$transaction(async (tx) => {
      await tx.vendor.update({
        where: { id: vendorId },
        data: { status: next },
      });
      await logActivity(
        {
          action: ACTIVITY_ACTIONS.VENDOR_UPDATED,
          entityType: "Vendor",
          entityId: vendorId,
          actorUserId: user.id,
          actorLabel: user.name,
          metadata: { name: vendor.name, status: next },
        },
        tx,
      );
    });

    return successState(
      next === "ACTIVE" ? "Vendor activated." : "Vendor deactivated.",
      refreshUrl(`/admin/vendors/${vendorId}`),
    );
  });
}

/**
 * Listing consent (pivot rule 7): a vendor is named to travellers and agencies
 * only once it has agreed. The date of consent is kept; clearing it masks the
 * vendor again everywhere outside admin on the next page load.
 */
export async function setVendorListingAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  return runAction("vendor.listing", formData, async () => {
    const user = await requireUser();
    const input = parseForm(vendorListingSchema, formData);
    const vendor = await prisma.vendor.findUnique({
      where: { id: input.vendorId },
      select: { id: true, listingConsentAt: true },
    });
    if (!vendor) throw notFound("That vendor");
    const listingConsentAt = input.consent ? (vendor.listingConsentAt ?? new Date()) : null;
    await prisma.$transaction(async (tx) => {
      await tx.vendor.update({
        where: { id: vendor.id },
        data: { listingConsentAt, publicName: input.publicName },
      });
      await logActivity(
        {
          action: ACTIVITY_ACTIONS.VENDOR_LISTING_CHANGED,
          entityType: "Vendor",
          entityId: vendor.id,
          actorUserId: user.id,
          actorLabel: user.name,
          metadata: { consent: input.consent },
        },
        tx,
      );
    });
    return successState("Listing saved.", refreshUrl(`/admin/vendors/${vendor.id}`));
  });
}

/** AC9.1: records an in-person visit. The site's "checked in person" line may change with it. */
export async function recordVettingAction(vendorId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("vendor.vetting", formData, async () => {
    const user = await requireUser();
    const input = parseForm(vettingSchema, formData);
    await recordVetting(
      vendorId,
      { ...input, visitedInPersonAt: parseDateInput(input.visitedInPersonAt), nextReviewDue: parseDateInput(input.nextReviewDue) },
      user,
    );
    refreshSiteTrust();
    return successState("Visit recorded.", refreshUrl(`/admin/vendors/${vendorId}#vetting`));
  });
}
