import { preloadFileTree } from "@pierre/trees/ssr";
import { CollectionTree } from "@/components/collection-tree";
import { IdentityCard } from "@/components/identity-card";
import { List, Row, RowLabel } from "@/components/ui/list";
import { EmptyState } from "@/components/ui/message";
import { SectionTitle } from "@/components/ui/section-title";
import { collectionTreeOptions } from "@/lib/atproto/nsid-tree";
import { partitionCollections } from "@/lib/atproto/repo";
import type { Identity } from "@/lib/atproto/resolve";
import { collectionHref } from "@/lib/links";
import styles from "./repo-view.module.css";

/** A repo's identity, then its FOLK collections and everything else. */
export function RepoView({
  actor,
  identity,
  collections,
}: {
  /** As the URL names it; collection links keep it. */
  actor: string;
  identity: Identity;
  collections: string[];
}) {
  const { folk, other } = partitionCollections(collections);

  return (
    <div className={styles.repo}>
      <div className={styles.columns}>
        <div className={styles.column}>
          <IdentityCard identity={identity} />

          <SectionTitle count={folk.length}>folk collections</SectionTitle>
          {folk.length > 0 ? (
            <List>
              {folk.map((nsid) => (
                <Row key={nsid} href={collectionHref(actor, nsid)}>
                  <RowLabel>{nsid}</RowLabel>
                </Row>
              ))}
            </List>
          ) : (
            <EmptyState>Nothing from the FOLK lexicons in this repo yet.</EmptyState>
          )}
        </div>
        <div className={styles.column}>
          <SectionTitle count={other.length}>everything else</SectionTitle>
          <CollectionTree
            actor={actor}
            collections={other}
            preloadedData={preloadFileTree(collectionTreeOptions(other))}
          />
        </div>
      </div>
    </div>
  );
}
