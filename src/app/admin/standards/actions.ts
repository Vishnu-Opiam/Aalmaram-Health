"use server";

import type { StandardKey } from "@prisma/client";
import { requireUser } from "@/lib/auth/guards";
import { refreshUrl } from "@/lib/refresh-url";
import { refreshSiteTrust, saveStandard, setStandardPublished } from "@/lib/services/standards";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import { standardPublishSchema, standardSchema } from "@/lib/validation/schemas";

export async function saveStandardAction(key: StandardKey, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("standard.save", formData, async () => {
    const user = await requireUser();
    const input = parseForm(standardSchema, formData);
    await saveStandard(key, input, user);
    refreshSiteTrust();
    return successState("Saved. A published summary shows the new words now.", refreshUrl(`/admin/standards#${key}`));
  });
}

export async function publishStandardAction(key: StandardKey, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("standard.publish", formData, async () => {
    const user = await requireUser();
    const { publish } = parseForm(standardPublishSchema, formData);
    await setStandardPublished(key, publish, user);
    refreshSiteTrust();
    return successState(publish ? "Published on the website and in the agency portal." : "Taken down.", refreshUrl(`/admin/standards#${key}`));
  });
}
