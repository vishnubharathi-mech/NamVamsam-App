import {
  FamilyDataV2,
  Person,
  getParentIds,
  getSpouseIds,
} from "./genealogyEngineV2";

export interface FamilyNodeV2 {
  person: Person;
  /** all spouses of this person (shown next to them) */
  spouses: Person[];
  children: FamilyNodeV2[];
  /** true when some children are already drawn under another branch */
  childrenShownElsewhere: boolean;
}

/**
 * Turns the family data into a list of trees ("forest").
 *
 * Rules:
 *  - Every person is drawn as the MAIN card at most once.
 *  - A person who married into the tree (and has no parents recorded) is
 *    NOT a separate tree; they appear next to their spouse.
 *  - Children of a person AND of all that person's spouses are drawn
 *    under that couple.
 *  - Nobody can be lost: anyone not reached is added as an extra tree.
 */
export function buildForest(data: FamilyDataV2): FamilyNodeV2[] {
  const { persons, parentLinks, spouseLinks } = data;
  const byId = new Map(persons.map((p) => [p.id, p]));

  const placed = new Set<string>(); // drawn as a main card
  const shown = new Set<string>(); //  drawn as a spouse chip

  const hasParents = (id: string) => getParentIds(id, parentLinks).length > 0;

  const dobOf = (id: string) => byId.get(id)?.dob || "";
  const orderIndex = new Map(persons.map((p, i) => [p.id, i]));
  const byBirth = (a: string, b: string) => {
    const da = dobOf(a);
    const db = dobOf(b);
    if (da && db && da !== db) return da < db ? -1 : 1;
    if (da && !db) return -1;
    if (!da && db) return 1;
    return (orderIndex.get(a) ?? 0) - (orderIndex.get(b) ?? 0);
  };

  function build(personId: string): FamilyNodeV2 {
    placed.add(personId);
    const person = byId.get(personId) as Person;

    const spouseIds = getSpouseIds(personId, spouseLinks).filter((id) =>
      byId.has(id)
    );
    spouseIds.forEach((id) => shown.add(id));

    const unit = [personId, ...spouseIds];
    const childIds = Array.from(
      new Set(
        parentLinks.filter((l) => unit.includes(l.parentId)).map((l) => l.childId)
      )
    )
      .filter((id) => byId.has(id))
      .sort(byBirth);

    let shownElsewhere = false;
    const children: FamilyNodeV2[] = [];
    childIds.forEach((cid) => {
      if (placed.has(cid)) {
        shownElsewhere = true;
        return;
      }
      children.push(build(cid));
    });

    return {
      person,
      spouses: spouseIds.map((id) => byId.get(id) as Person),
      children,
      childrenShownElsewhere: shownElsewhere,
    };
  }

  // 1. decide the top-level people
  const roots: string[] = [];
  const claimed = new Set<string>();
  persons.forEach((p) => {
    if (hasParents(p.id) || claimed.has(p.id)) return;
    const spouseIds = getSpouseIds(p.id, spouseLinks);
    if (spouseIds.some((sid) => hasParents(sid))) {
      claimed.add(p.id); // married into a family: shown beside their spouse
      return;
    }
    roots.push(p.id);
    claimed.add(p.id);
    spouseIds.forEach((sid) => claimed.add(sid));
  });

  const forest: FamilyNodeV2[] = [];
  roots.forEach((id) => {
    if (!placed.has(id)) forest.push(build(id));
  });

  // 2. safety net: never lose anybody
  persons.forEach((p) => {
    if (!placed.has(p.id) && !shown.has(p.id)) forest.push(build(p.id));
  });

  return forest;
}
