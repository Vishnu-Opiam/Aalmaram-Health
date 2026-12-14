"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";
import { SITE_PACKAGE_TAG } from "@/lib/services/site-package";
import { requireUser } from "@/lib/auth/guards";
import { parseDateInput } from "@/domain/shared/dates";
import { refreshUrl } from "@/lib/refresh-url";
import {
  addFee,
  addFxRate,
  addPackagePrice,
  addTestRule,
  removeTestRule,
  saveWeekTemplate,
  updateHealthDay,
  updatePackageSettings,
  updatePackageTest,
} from "@/lib/services/health-check-package";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import {
  feeSchema,
  fxRateSchema,
  healthDaySchema,
  packagePriceSchema,
  packageSettingsSchema,
  packageTestSchema,
  testRuleSchema,
  weekDaysFromForm,
  weekTemplateSchema,
} from "@/lib/validation/schemas";

const PAGE = "/admin/health-check";

export async function updatePackageSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("package.settings", formData, async () => {
    const user = await requireUser();
    const input = parseForm(packageSettingsSchema, formData);
    await updatePackageSettings(input, user);
    revalidateTag(SITE_PACKAGE_TAG);
    return successState("Package saved.", refreshUrl(PAGE));
  });
}

export async function addPackagePriceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("package.price", formData, async () => {
    const user = await requireUser();
    const input = parseForm(packagePriceSchema, formData);
    await addPackagePrice({ ...input, effectiveFrom: parseDateInput(input.effectiveFrom) }, user);
    revalidateTag(SITE_PACKAGE_TAG);
    return successState("Price added. Earlier prices stay in the history.", refreshUrl(`${PAGE}#prices`));
  });
}

export async function addFeeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("package.fee", formData, async () => {
    const user = await requireUser();
    const input = parseForm(feeSchema, formData);
    await addFee({ ...input, effectiveFrom: parseDateInput(input.effectiveFrom) }, user);
    revalidateTag(SITE_PACKAGE_TAG);
    return successState("Fee added.", refreshUrl(`${PAGE}#prices`));
  });
}

export async function addFxRateAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("package.fx", formData, async () => {
    const user = await requireUser();
    const input = parseForm(fxRateSchema, formData);
    await addFxRate({ ...input, takenAt: parseDateInput(input.takenAt) }, user);
    revalidateTag(SITE_PACKAGE_TAG);
    return successState("Rate added.", refreshUrl(`${PAGE}#prices`));
  });
}

export async function updatePackageTestAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("package.test", formData, async () => {
    const user = await requireUser();
    const input = parseForm(packageTestSchema, formData);
    await updatePackageTest(input, user);
    revalidateTag(SITE_PACKAGE_TAG);
    return successState("Test saved.", refreshUrl(`${PAGE}/tests/${input.testId}`));
  });
}

export async function addTestRuleAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("package.rule_add", formData, async () => {
    const user = await requireUser();
    const input = parseForm(testRuleSchema, formData);
    await addTestRule(input, user);
    revalidateTag(SITE_PACKAGE_TAG);
    return successState("Rule added.", refreshUrl(`${PAGE}/tests/${input.testId}`));
  });
}

const ruleRemoveSchema = z.object({ ruleId: z.string().min(1), testId: z.string().min(1) });

export async function removeTestRuleAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("package.rule_remove", formData, async () => {
    const user = await requireUser();
    const input = parseForm(ruleRemoveSchema, formData);
    await removeTestRule(input.ruleId, user);
    revalidateTag(SITE_PACKAGE_TAG);
    return successState("Rule removed.", refreshUrl(`${PAGE}/tests/${input.testId}`));
  });
}

export async function updateHealthDayAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("package.health_day", formData, async () => {
    const user = await requireUser();
    const input = parseForm(healthDaySchema, formData);
    await updateHealthDay(input, user);
    revalidateTag(SITE_PACKAGE_TAG);
    return successState("Health day saved.", refreshUrl(`${PAGE}#health-days`));
  });
}

export async function saveWeekTemplateAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("package.week", formData, async () => {
    const user = await requireUser();
    const input = parseForm(weekTemplateSchema, formData);
    const days = weekDaysFromForm(formData, input.totalDays);
    const saved = await saveWeekTemplate({ ...input, days }, user);
    revalidateTag(SITE_PACKAGE_TAG);
    return successState("Sample week saved.", refreshUrl(`${PAGE}/weeks/${saved.id}`));
  });
}
