import type { Identity } from "@/lib/atproto/resolve";
import styles from "./identity-card.module.css";
import { Card } from "./ui/card";
import { Field, Fields } from "./ui/field";
import { Pill } from "./ui/pill";
import { TextLink } from "./ui/text-link";

export function IdentityCard({ identity }: { identity: Identity }) {
  const { handle, handleVerified, did, pds } = identity;

  return (
    <Card>
      <Fields>
        <Field label="handle">
          <span className={styles.handle}>
            {handle ?? <span className={styles.none}>none declared</span>}
          </span>{" "}
          <Pill tone={handleVerified ? "ok" : "neutral"}>
            {handleVerified ? "verified" : "unverified"}
          </Pill>
        </Field>
        <Field label="did">{did}</Field>
        <Field label="hosting">
          <TextLink href={pds} target="_blank" rel="noreferrer">
            {new URL(pds).host}
          </TextLink>
        </Field>
      </Fields>
    </Card>
  );
}
