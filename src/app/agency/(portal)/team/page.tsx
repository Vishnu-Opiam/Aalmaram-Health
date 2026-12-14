import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Badge, Card, CardHeader, Field, Input, PageHeader, Table, Td, Th, Tr } from "@/components/ui/primitives";
import { formatRelative } from "@/domain/shared/dates";
import { requireAgencyPage } from "@/lib/auth/guards";
import { agencyScope } from "@/lib/services/agency-scope";
import { inviteAgentAction, setAgentStatusAction } from "../../actions";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await requireAgencyPage();
  const team = await agencyScope(user).team();
  const owner = user.role === "OWNER";
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={user.agency.name} title="Team" description="Everyone here sees all of your agency's travellers and trips." />
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Role</Th>
              <Th>Status</Th>
              <Th>Last signed in</Th>
              {owner ? <Th className="text-right">Change</Th> : null}
            </tr>
          </thead>
          <tbody>
            {team.map((m) => (
              <Tr key={m.id}>
                <Td>
                  <p className="font-medium text-ink-900">{m.name}</p>
                  <p className="text-xs text-ink-500">{m.email}</p>
                </Td>
                <Td>{m.role === "OWNER" ? "Owner" : "Agent"}</Td>
                <Td>
                  {m.status !== "ACTIVE" ? (
                    <Badge>Deactivated</Badge>
                  ) : m.passwordSetAt ? (
                    <Badge tone="success">Active</Badge>
                  ) : (
                    <Badge tone="warning">Invited</Badge>
                  )}
                </Td>
                <Td className="text-ink-600">{m.lastLoginAt ? formatRelative(m.lastLoginAt) : "Never"}</Td>
                {owner ? (
                  <Td className="text-right">
                    {m.id === user.id || m.role === "OWNER" ? null : (
                      <ActionButton
                        action={setAgentStatusAction}
                        fields={{ agencyUserId: m.id, active: m.status === "ACTIVE" ? "false" : "true" }}
                        variant={m.status === "ACTIVE" ? "ghost" : "secondary"}
                        confirm={m.status === "ACTIVE" ? `Deactivate ${m.name}? They are signed out at once.` : undefined}
                      >
                        {m.status === "ACTIVE" ? "Deactivate" : "Reactivate"}
                      </ActionButton>
                    )}
                  </Td>
                ) : null}
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
      {owner ? (
        <Card>
          <CardHeader title="Invite an agent" description="They get an email with a link to choose a password. The link works once, for 72 hours." />
          <ActionForm action={inviteAgentAction} submitLabel="Send invitation" className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" required>
              <Input id="name" name="name" required maxLength={120} />
            </Field>
            <Field label="Email" htmlFor="email" required>
              <Input id="email" name="email" type="email" required />
            </Field>
          </ActionForm>
        </Card>
      ) : null}
    </div>
  );
}
