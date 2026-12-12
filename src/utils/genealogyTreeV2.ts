import {
  FamilyDataV2,
  Person,
  SpouseStatus,
  getParentIds,
  getPartnerIds,
  getSpouseIds,
  getSpouseStatus,
} from "./genealogyEngineV2";

/** How a partner is connected to the person whose card we are drawing. */
export type UnitRelation = SpouseStatus | "coparent" | "unknown";

/**
 * One "parental unit": a person + ONE partner + the children of exactly
 * those two. A person with two marriages has two units.
 */
export interface FamilyUnit {
  /** null = the other parent of these children is not recorded */
  partner: Person | null;
  relation: UnitRelation;
  children: FamilyNodeV2[];
  /** true when some of this unit's children are drawn in another branch */
  childrenShownElsewhere: boolean;
}

export interface FamilyNodeV2 {
  person: Person;
  units: FamilyUnit[];
}

/**
 * Turns the family data into a list of trees ("forest").
 *
 * Rules:
 *  - Every person is drawn as a MAIN card at most once.
 *  - A child is drawn under the unit of ITS OWN two parents, never
 *    under another marriage of one of them.
 *  - Parents who share a child but are not recorded as a couple are
 *    shown as "co-parents" (no marriage is invented).
 *  - A person who joined the tree through a partner (and has no
 *    parents recorded) is not a separate tree; they appear beside
 *    their partner.
 *  - Nobody can be lost: anyone not reached becomes an extra tree.
 */
export function buildForest(data: FamilyDataV2): FamilyNodeV2[] {
  const { persons, parentLinks, spouseLinks } = data;
  const byId = new Map(persons.map((p) => [p.id, p]));
  const orderIndex = new Map(persons.map((p, i) => [p.id, i]));

  const placed = new Set<string>(); // drawn as a main card
  const shown = new Set<string>(); //  drawn as a partner chip

  const hasParents = (id: string) =>
    getParentIds(id, parentLinks).some((pid) => byId.has(pid));

  const byBirth = (a: string, b: string) => {
    const da = byId.get(a)?.dob || "";
    const db = byId.get(b)?.dob || "";
    if (da && db && da !== db) return da < db ? -1 : 1;
    if (da && !db) return -1;
    if (!da && db) return 1;
    return (orderIndex.get(a) ?? 0) - (orderIndex.get(b) ?? 0);
  };

  const byOrder = (a: string, b: string) =>
    (orderIndex.get(a) ?? 0) - (orderIndex.get(b) ?? 0);

  function build(personId: string): FamilyNodeV2 {
    placed.add(personId);
    const person = byId.get(personId) as Person;

    // group this person's children by their OTHER parent
    const groups = new Map<string, string[]>(); // otherParentId or "" -> child ids
    const childIds = Array.from(
      new Set(
        parentLinks.filter((l) => l.parentId === personId).map((l) => l.childId)
      )
    )
      .filter((id) => byId.has(id))
      .sort(byBirth);

    childIds.forEach((cid) => {
      const others = getParentIds(cid, parentLinks)
        .filter((pid) => pid !== personId && byId.has(pid))
        .sort(byOrder);
      const key = others.length > 0 ? others[0] : "";
      groups.set(key, [...(groups.get(key) ?? []), cid]);
    });

    // partners: recorded couples first, then people who only share a child
    const spouseIds = getSpouseIds(personId, spouseLinks).filter((id) =>
      byId.has(id)
    );
    const partnerOrder: string[] = [...spouseIds];
    Array.from(groups.keys())
      .filter((k) => k !== "" && !partnerOrder.includes(k))
      .forEach((k) => partnerOrder.push(k));

    const units: FamilyUnit[] = [];

    const makeUnit = (partnerId: string): FamilyUnit => {
      shown.add(partnerId);
      const status = getSpouseStatus(personId, partnerId, spouseLinks);
      let shownElsewhere = false;
      const children: FamilyNodeV2[] = [];
      (groups.get(partnerId) ?? []).forEach((cid) => {
        if (placed.has(cid)) {
          shownElsewhere = true;
          return;
        }
        children.push(build(cid));
      });
      return {
        partner: byId.get(partnerId) as Person,
        relation: status ?? "coparent",
        children,
        childrenShownElsewhere: shownElsewhere,
      };
    };

    partnerOrder.forEach((pid) => units.push(makeUnit(pid)));

    // children whose other parent is not recorded
    const loose = groups.get("");
    if (loose && loose.length > 0) {
      let shownElsewhere = false;
      const children: FamilyNodeV2[] = [];
      loose.forEach((cid) => {
        if (placed.has(cid)) {
          shownElsewhere = true;
          return;
        }
        children.push(build(cid));
      });
      units.push({
        partner: null,
        relation: "unknown",
        children,
        childrenShownElsewhere: shownElsewhere,
      });
    }

    return { person, units };
  }

  // 1. decide the top-level people
  const roots: string[] = [];
  const claimed = new Set<string>();
  persons.forEach((p) => {
    if (hasParents(p.id) || claimed.has(p.id)) return;
    const partnerIds = getPartnerIds(p.id, parentLinks, spouseLinks).filter(
      (id) => byId.has(id)
    );
    if (partnerIds.some((id) => hasParents(id))) {
      claimed.add(p.id); // joined a family: shown beside their partner
      return;
    }
    roots.push(p.id);
    claimed.add(p.id);
    partnerIds.forEach((id) => claimed.add(id));
  });

  const forest: FamilyNodeV2[] = [];
  roots.forEach((id) => {
    if (!placed.has(id)) forest.push(build(id));
  });

  // 2. safety net: never lose anybody (or their children)
  const hasUnplacedChild = (id: string) =>
    parentLinks.some(
      (l) => l.parentId === id && byId.has(l.childId) && !placed.has(l.childId)
    );
  persons.forEach((p) => {
    if (placed.has(p.id)) return;
    if (!shown.has(p.id) || hasUnplacedChild(p.id)) forest.push(build(p.id));
  });

  return forest;
}

/** Short label shown next to a partner. */
export function relationLabel(relation: UnitRelation): string {
  switch (relation) {
    case "married":
      return "❤️ married";
    case "partner":
      return "🤝 partner";
    case "divorced":
      return "💔 divorced";
    case "separated":
      return "↔ separated";
    case "widowed":
      return "🕊 widowed";
    case "coparent":
      return "👪 co-parent";
    default:
      return "other parent not recorded";
  }
}
