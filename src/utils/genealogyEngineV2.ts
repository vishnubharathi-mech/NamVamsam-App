// =====================================================================
// NamVamsam family engine  (version 3)
//
// Only TWO kinds of links are ever stored:
//   1. ParentLink  (child -> parent)
//   2. SpouseLink  (couple: married / partner / divorced / ...)
// Everything else (siblings, grandparents, uncles, cousins ...) is
// calculated from those two links, so it can never get out of sync.
//
// IMPORTANT RULES
//  - Two people who share a child are NOT assumed to be married.
//    A marriage exists only if someone recorded it (SpouseLink).
//  - "Unknown" parents are placeholder people. They never get a
//    marriage; they only stand in for a real person to be named later.
//  - Nothing is copied to other people automatically. Whenever a link
//    could affect somebody else, the caller must say so explicitly.
//  - Every write function is PURE: it returns NEW data and never
//    changes the data you pass in. A failed action returns the data
//    untouched with ok=false.
// =====================================================================

export type Gender = "Male" | "Female" | "Other";

export type SpouseStatus =
  | "married"
  | "partner"
  | "divorced"
  | "separated"
  | "widowed";

export const SPOUSE_STATUSES: SpouseStatus[] = [
  "married",
  "partner",
  "divorced",
  "separated",
  "widowed",
];

export interface Person {
  id: string;
  name: string;
  gender: Gender;
  dob: string;
  /** true = "Father (unknown)" style stand-in the user can name later */
  placeholder?: boolean;
}

export interface ParentLink {
  childId: string;
  parentId: string;
  type: "biological" | "adopted" | "step" | "foster";
}

export interface SpouseLink {
  person1Id: string;
  person2Id: string;
  status: SpouseStatus;
}

export interface FamilyDataV2 {
  persons: Person[];
  parentLinks: ParentLink[];
  spouseLinks: SpouseLink[];
}

export type RelativeKind =
  | "Father"
  | "Mother"
  | "Spouse"
  | "Child"
  | "Brother"
  | "Sister";

export type SiblingType = "full" | "fatherOnly" | "motherOnly";
export type SiblingKind = "full" | "half" | "unconfirmed";

export interface PersonInput {
  name: string;
  gender: Gender;
  dob: string;
}

export interface ActionResult {
  data: FamilyDataV2;
  ok: boolean;
  message: string;
  personId?: string;
}

export interface AddRelativeOptions {
  /** Child: the other parent. undefined / null = "not recorded". */
  otherParentId?: string | null;
  /** Brother/Sister: full (default) or half through father / mother. */
  siblingType?: SiblingType;
  /** Father/Mother: brothers/sisters who should ALSO get this parent. */
  alsoParentOfIds?: string[];
  /** Father/Mother: relationship between the new parent and the other
   *  parent already recorded. Default "none" = do not record any. */
  parentsPartnership?: SpouseStatus | "none";
  /** Spouse: married (default) or unmarried partner ... */
  spouseStatus?: SpouseStatus;
}

// ---------------------------------------------------------------------
// Basics
// ---------------------------------------------------------------------

export function createEmptyFamilyData(): FamilyDataV2 {
  return { persons: [], parentLinks: [], spouseLinks: [] };
}

let idCounter = 0;
export function newId(): string {
  idCounter += 1;
  return (
    "p_" +
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2, 8) +
    "_" +
    idCounter.toString(36)
  );
}

export function findPerson(id: string, persons: Person[]): Person | undefined {
  return persons.find((p) => p.id === id);
}

export function uniquePersons(people: Person[]): Person[] {
  return Array.from(new Map(people.map((p) => [p.id, p])).values());
}

function uniqueIds(ids: string[]): string[] {
  return Array.from(new Set(ids));
}

function sameSet(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x));
}

function fail(data: FamilyDataV2, message: string): ActionResult {
  return { data, ok: false, message };
}

function idsToPersons(ids: string[], persons: Person[]): Person[] {
  return ids
    .map((id) => persons.find((p) => p.id === id))
    .filter((p): p is Person => p !== undefined);
}

// ---------------------------------------------------------------------
// ID helpers
// ---------------------------------------------------------------------

export function getParentIds(
  personId: string,
  parentLinks: ParentLink[]
): string[] {
  return uniqueIds(
    parentLinks.filter((l) => l.childId === personId).map((l) => l.parentId)
  );
}

export function getChildIds(
  personId: string,
  parentLinks: ParentLink[]
): string[] {
  return uniqueIds(
    parentLinks.filter((l) => l.parentId === personId).map((l) => l.childId)
  );
}

export function getSpouseIds(
  personId: string,
  spouseLinks: SpouseLink[]
): string[] {
  return uniqueIds(
    spouseLinks
      .filter((s) => s.person1Id === personId || s.person2Id === personId)
      .map((s) => (s.person1Id === personId ? s.person2Id : s.person1Id))
  );
}

export function getSpouseStatus(
  aId: string,
  bId: string,
  spouseLinks: SpouseLink[]
): SpouseStatus | null {
  const link = spouseLinks.find(
    (s) =>
      (s.person1Id === aId && s.person2Id === bId) ||
      (s.person1Id === bId && s.person2Id === aId)
  );
  return link ? link.status : null;
}

/** People who share at least one child with this person. */
export function getCoParentIds(
  personId: string,
  parentLinks: ParentLink[]
): string[] {
  const result: string[] = [];
  getChildIds(personId, parentLinks).forEach((cid) => {
    getParentIds(cid, parentLinks).forEach((pid) => {
      if (pid !== personId) result.push(pid);
    });
  });
  return uniqueIds(result);
}

/** Spouses/partners AND people who simply share a child. */
export function getPartnerIds(
  personId: string,
  parentLinks: ParentLink[],
  spouseLinks: SpouseLink[]
): string[] {
  return uniqueIds([
    ...getSpouseIds(personId, spouseLinks),
    ...getCoParentIds(personId, parentLinks),
  ]);
}

// ---------------------------------------------------------------------
// Readers (calculated relationships)
// ---------------------------------------------------------------------

export function getParents(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {
  return idsToPersons(getParentIds(personId, parentLinks), persons);
}

export function getChildren(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {
  return idsToPersons(getChildIds(personId, parentLinks), persons);
}

export function getSpouses(
  personId: string,
  spouseLinks: SpouseLink[],
  persons: Person[]
): Person[] {
  return idsToPersons(getSpouseIds(personId, spouseLinks), persons);
}

/** Everyone who shares at least one parent (full, half or unconfirmed). */
export function getSiblingIds(
  personId: string,
  parentLinks: ParentLink[]
): string[] {
  const parentIds = getParentIds(personId, parentLinks);
  return uniqueIds(
    parentLinks
      .filter((l) => parentIds.includes(l.parentId) && l.childId !== personId)
      .map((l) => l.childId)
  );
}

export function getSiblings(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {
  return idsToPersons(getSiblingIds(personId, parentLinks), persons);
}

/**
 * How are two people related as brothers/sisters?
 *   "full"        both have the same two (or more) parents recorded
 *   "half"        they share a parent AND each has a parent the other lacks
 *   "unconfirmed" they share a parent but one of them has no second
 *                 parent recorded, so we cannot tell full from half
 *   null          not siblings
 */
export function getSiblingKind(
  aId: string,
  bId: string,
  parentLinks: ParentLink[]
): SiblingKind | null {
  if (aId === bId) return null;
  const a = getParentIds(aId, parentLinks);
  const b = getParentIds(bId, parentLinks);
  const shared = a.filter((x) => b.includes(x));
  if (shared.length === 0) return null;
  if (a.length >= 2 && sameSet(a, b)) return "full";
  const aOnly = a.filter((x) => !b.includes(x));
  const bOnly = b.filter((x) => !a.includes(x));
  if (aOnly.length > 0 && bOnly.length > 0) return "half";
  return "unconfirmed";
}

/** Siblings that are CONFIRMED full siblings. */
export function getFullSiblingIds(
  personId: string,
  parentLinks: ParentLink[]
): string[] {
  return getSiblingIds(personId, parentLinks).filter(
    (sid) => getSiblingKind(personId, sid, parentLinks) === "full"
  );
}

export function areSiblings(
  aId: string,
  bId: string,
  parentLinks: ParentLink[]
): boolean {
  return getSiblingKind(aId, bId, parentLinks) !== null;
}

export function getGrandParents(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {
  const result: Person[] = [];
  getParents(personId, parentLinks, persons).forEach((parent) => {
    result.push(...getParents(parent.id, parentLinks, persons));
  });
  return uniquePersons(result);
}

export function getGrandChildren(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {
  const result: Person[] = [];
  getChildren(personId, parentLinks, persons).forEach((child) => {
    result.push(...getChildren(child.id, parentLinks, persons));
  });
  return uniquePersons(result);
}

/** Blood brothers and sisters of the person's parents. */
export function getParentsSiblings(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {
  const parentIds = getParentIds(personId, parentLinks);
  const result: Person[] = [];
  parentIds.forEach((pid) => {
    result.push(...getSiblings(pid, parentLinks, persons));
  });
  return uniquePersons(result).filter((p) => !parentIds.includes(p.id));
}

/** Parents' brothers/sisters PLUS their spouses (uncle/aunt by marriage). */
function getAuntUncleCircle(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[],
  spouseLinks: SpouseLink[]
): Person[] {
  const parentIds = getParentIds(personId, parentLinks);
  const blood = getParentsSiblings(personId, parentLinks, persons);
  const married: Person[] = [];
  blood.forEach((b) => {
    married.push(...getSpouses(b.id, spouseLinks, persons));
  });
  return uniquePersons([...blood, ...married]).filter(
    (p) => !parentIds.includes(p.id) && p.id !== personId
  );
}

export function getUncles(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[],
  spouseLinks: SpouseLink[]
): Person[] {
  return getAuntUncleCircle(personId, parentLinks, persons, spouseLinks).filter(
    (p) => p.gender === "Male"
  );
}

export function getAunts(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[],
  spouseLinks: SpouseLink[]
): Person[] {
  return getAuntUncleCircle(personId, parentLinks, persons, spouseLinks).filter(
    (p) => p.gender === "Female"
  );
}

export function getCousins(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[],
  spouseLinks: SpouseLink[]
): Person[] {
  const siblingIds = getSiblingIds(personId, parentLinks);
  const result: Person[] = [];
  getAuntUncleCircle(personId, parentLinks, persons, spouseLinks).forEach(
    (relative) => {
      result.push(...getChildren(relative.id, parentLinks, persons));
    }
  );
  return uniquePersons(result).filter(
    (p) => p.id !== personId && !siblingIds.includes(p.id)
  );
}

export function getAncestors(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {
  const seen = new Set<string>([personId]);
  const out: Person[] = [];
  const walk = (id: string) => {
    getParents(id, parentLinks, persons).forEach((p) => {
      if (seen.has(p.id)) return;
      seen.add(p.id);
      out.push(p);
      walk(p.id);
    });
  };
  walk(personId);
  return out;
}

export function getDescendants(
  personId: string,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {
  const seen = new Set<string>([personId]);
  const out: Person[] = [];
  const walk = (id: string) => {
    getChildren(id, parentLinks, persons).forEach((c) => {
      if (seen.has(c.id)) return;
      seen.add(c.id);
      out.push(c);
      walk(c.id);
    });
  };
  walk(personId);
  return out;
}

// ---------------------------------------------------------------------
// Link rules (cycles, limits) and low-level writers
// ---------------------------------------------------------------------

/** Is `candidateId` somewhere below `ancestorId` in the tree? */
export function isDescendantOf(
  candidateId: string,
  ancestorId: string,
  parentLinks: ParentLink[]
): boolean {
  const seen = new Set<string>();
  const stack = [ancestorId];
  while (stack.length > 0) {
    const current = stack.pop() as string;
    for (const cid of getChildIds(current, parentLinks)) {
      if (cid === candidateId) return true;
      if (!seen.has(cid)) {
        seen.add(cid);
        stack.push(cid);
      }
    }
  }
  return false;
}

export function canAddParentLink(
  parentLinks: ParentLink[],
  childId: string,
  parentId: string,
  type: ParentLink["type"] = "biological"
): { ok: boolean; reason?: string } {
  if (childId === parentId) {
    return { ok: false, reason: "a person cannot be their own parent" };
  }
  if (isDescendantOf(parentId, childId, parentLinks)) {
    return {
      ok: false,
      reason: "this would make a person their own ancestor (a loop)",
    };
  }
  const exists = parentLinks.some(
    (l) => l.childId === childId && l.parentId === parentId
  );
  if (!exists && type === "biological") {
    const bio = parentLinks.filter(
      (l) => l.childId === childId && l.type === "biological"
    ).length;
    if (bio >= 2) {
      return { ok: false, reason: "a person can have at most 2 birth parents" };
    }
  }
  return { ok: true };
}

/**
 * Adds a parent link. If the link is not allowed (loop, too many
 * parents ...) the links are returned unchanged. Use canAddParentLink
 * first when you need to show the reason.
 */
export function addParentLink(
  childId: string,
  parentId: string,
  parentLinks: ParentLink[],
  type: ParentLink["type"] = "biological"
): ParentLink[] {
  const exists = parentLinks.some(
    (l) => l.childId === childId && l.parentId === parentId
  );
  if (exists) return parentLinks;
  if (!canAddParentLink(parentLinks, childId, parentId, type).ok) {
    return parentLinks;
  }
  return [...parentLinks, { childId, parentId, type }];
}

export function addChildLink(
  parentId: string,
  childId: string,
  parentLinks: ParentLink[]
): ParentLink[] {
  return addParentLink(childId, parentId, parentLinks);
}

export function canAddSpouseLink(
  parentLinks: ParentLink[],
  aId: string,
  bId: string
): { ok: boolean; reason?: string } {
  if (aId === bId) {
    return { ok: false, reason: "a person cannot be their own spouse" };
  }
  if (
    getParentIds(aId, parentLinks).includes(bId) ||
    getParentIds(bId, parentLinks).includes(aId)
  ) {
    return { ok: false, reason: "a parent and child cannot be spouses" };
  }
  return { ok: true };
}

/** Adds a couple, or changes the status if they are already linked. */
export function addSpouseLink(
  person1Id: string,
  person2Id: string,
  spouseLinks: SpouseLink[],
  status: SpouseStatus = "married"
): SpouseLink[] {
  if (person1Id === person2Id) return spouseLinks;
  const exists = spouseLinks.some(
    (s) =>
      (s.person1Id === person1Id && s.person2Id === person2Id) ||
      (s.person1Id === person2Id && s.person2Id === person1Id)
  );
  if (exists) {
    return spouseLinks.map((s) =>
      (s.person1Id === person1Id && s.person2Id === person2Id) ||
      (s.person1Id === person2Id && s.person2Id === person1Id)
        ? { ...s, status }
        : s
    );
  }
  return [...spouseLinks, { person1Id, person2Id, status }];
}

// ---------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------

export interface DataIssue {
  severity: "error" | "warning";
  message: string;
}

/** Returns the ids of one parent loop (A -> B -> A), or null. */
export function findParentCycle(
  persons: Person[],
  parentLinks: ParentLink[]
): string[] | null {
  const state = new Map<string, 1 | 2>(); // 1 = in progress, 2 = done
  const path: string[] = [];
  let found: string[] | null = null;

  const visit = (id: string): void => {
    if (found) return;
    state.set(id, 1);
    path.push(id);
    for (const pid of getParentIds(id, parentLinks)) {
      if (found) break;
      const s = state.get(pid);
      if (s === 1) {
        found = [...path.slice(path.indexOf(pid)), pid];
      } else if (s === undefined) {
        visit(pid);
      }
    }
    path.pop();
    state.set(id, 2);
  };

  for (const p of persons) {
    if (found) break;
    if (!state.has(p.id)) visit(p.id);
  }
  return found;
}

export function validateData(data: FamilyDataV2): DataIssue[] {
  const issues: DataIssue[] = [];
  const err = (message: string) => issues.push({ severity: "error", message });
  const nameOf = (id: string) =>
    data.persons.find((p) => p.id === id)?.name ?? "(missing person)";

  const ids = new Set<string>();
  data.persons.forEach((p) => {
    if (ids.has(p.id)) err(`Two people share the same id (${p.name}).`);
    ids.add(p.id);
    if (!p.name.trim()) err("A person has no name.");
  });

  const pairs = new Set<string>();
  data.parentLinks.forEach((l) => {
    if (!ids.has(l.childId) || !ids.has(l.parentId)) {
      err("A parent link points to a person who does not exist.");
      return;
    }
    if (l.childId === l.parentId) {
      err(`${nameOf(l.childId)} is linked as their own parent.`);
    }
    const key = `${l.childId}>${l.parentId}`;
    if (pairs.has(key)) {
      err(`${nameOf(l.childId)} has the same parent recorded twice.`);
    }
    pairs.add(key);
  });

  data.persons.forEach((p) => {
    const bio = data.parentLinks.filter(
      (l) => l.childId === p.id && l.type === "biological"
    ).length;
    if (bio > 2) err(`${p.name} has more than 2 birth parents.`);
  });

  const cycle = findParentCycle(data.persons, data.parentLinks);
  if (cycle) {
    err(
      `Parent loop found: ${cycle.map((id) => nameOf(id)).join(" -> ")}.`
    );
  }

  const couples = new Set<string>();
  data.spouseLinks.forEach((s) => {
    if (!ids.has(s.person1Id) || !ids.has(s.person2Id)) {
      err("A spouse link points to a person who does not exist.");
      return;
    }
    if (s.person1Id === s.person2Id) {
      err(`${nameOf(s.person1Id)} is linked as their own spouse.`);
      return;
    }
    const key = [s.person1Id, s.person2Id].sort().join("&");
    if (couples.has(key)) {
      err(`${nameOf(s.person1Id)} and ${nameOf(s.person2Id)} are linked twice.`);
    }
    couples.add(key);
    if (!canAddSpouseLink(data.parentLinks, s.person1Id, s.person2Id).ok) {
      err(
        `${nameOf(s.person1Id)} and ${nameOf(s.person2Id)} are parent and child but linked as a couple.`
      );
    }
  });

  return issues;
}

// ---------------------------------------------------------------------
// High-level actions used by the screens (pure, validated)
// ---------------------------------------------------------------------

function makePerson(input: PersonInput, placeholder = false): Person {
  const person: Person = {
    id: newId(),
    name: input.name.trim(),
    gender: input.gender,
    dob: input.dob || "",
  };
  if (placeholder) person.placeholder = true;
  return person;
}

/** Add a stand-alone person (used for the very first member). */
export function addPerson(
  data: FamilyDataV2,
  input: PersonInput
): ActionResult {
  if (!input.name.trim()) return fail(data, "Please enter a name.");
  const person = makePerson(input);
  return {
    data: { ...data, persons: [...data.persons, person] },
    ok: true,
    message: `${person.name} added.`,
    personId: person.id,
  };
}

export function updatePerson(
  data: FamilyDataV2,
  id: string,
  fields: Partial<PersonInput>
): ActionResult {
  const existing = findPerson(id, data.persons);
  if (!existing) return fail(data, "Person not found.");
  if (fields.name !== undefined && !fields.name.trim()) {
    return fail(data, "Name cannot be empty.");
  }
  const updated: Person = {
    ...existing,
    name: fields.name !== undefined ? fields.name.trim() : existing.name,
    gender: fields.gender ?? existing.gender,
    dob: fields.dob ?? existing.dob,
  };
  if (existing.placeholder && fields.name !== undefined) {
    delete updated.placeholder; // once a real name is given it is a real person
  }
  // editing never touches links, so no relationship can be lost here
  return {
    data: {
      ...data,
      persons: data.persons.map((p) => (p.id === id ? updated : p)),
    },
    ok: true,
    message: `${updated.name} updated.`,
    personId: id,
  };
}

// ---- cleaning up ------------------------------------------------------

/** Removes "unknown" stand-ins that no longer have any child. */
function removeChildlessPlaceholders(data: FamilyDataV2): FamilyDataV2 {
  let { persons, parentLinks, spouseLinks } = data;
  let changed = true;
  while (changed) {
    changed = false;
    const orphanIds = persons
      .filter(
        (p) => p.placeholder && !parentLinks.some((l) => l.parentId === p.id)
      )
      .map((p) => p.id);
    if (orphanIds.length > 0) {
      changed = true;
      persons = persons.filter((p) => !orphanIds.includes(p.id));
      parentLinks = parentLinks.filter(
        (l) => !orphanIds.includes(l.childId) && !orphanIds.includes(l.parentId)
      );
      spouseLinks = spouseLinks.filter(
        (s) =>
          !orphanIds.includes(s.person1Id) && !orphanIds.includes(s.person2Id)
      );
    }
  }
  return { persons, parentLinks, spouseLinks };
}

// ---- deleting -----------------------------------------------------------

export interface DeletionImpact {
  person: Person;
  children: Person[];
  spouses: Person[];
  /** brothers/sisters who would stop being connected to each other */
  disconnectedSiblings: Person[];
}

export function getDeletionImpact(
  data: FamilyDataV2,
  id: string
): DeletionImpact | null {
  const person = findPerson(id, data.persons);
  if (!person) return null;

  const kidIds = getChildIds(id, data.parentLinks);
  const linksAfter = data.parentLinks.filter(
    (l) => l.parentId !== id && l.childId !== id
  );
  const lost = new Set<string>();
  for (let i = 0; i < kidIds.length; i++) {
    for (let j = i + 1; j < kidIds.length; j++) {
      if (
        areSiblings(kidIds[i], kidIds[j], data.parentLinks) &&
        !areSiblings(kidIds[i], kidIds[j], linksAfter)
      ) {
        lost.add(kidIds[i]);
        lost.add(kidIds[j]);
      }
    }
  }

  return {
    person,
    children: idsToPersons(kidIds, data.persons),
    spouses: getSpouses(id, data.spouseLinks, data.persons),
    disconnectedSiblings: idsToPersons(Array.from(lost), data.persons),
  };
}

export interface DeleteOptions {
  /**
   * When the person has children: keep them as an "unknown" stand-in so
   * every child, brother/sister and marriage stays connected.
   */
  keepAsUnknown?: boolean;
}

export function deletePerson(
  data: FamilyDataV2,
  id: string,
  options: DeleteOptions = {}
): ActionResult {
  const existing = findPerson(id, data.persons);
  if (!existing) return fail(data, "Person not found.");

  const hasChildren = getChildIds(id, data.parentLinks).length > 0;

  if (options.keepAsUnknown && hasChildren) {
    const role =
      existing.gender === "Male"
        ? "Father"
        : existing.gender === "Female"
          ? "Mother"
          : "Parent";
    const firstChild = getChildren(id, data.parentLinks, data.persons)[0];
    const standIn: Person = {
      id: existing.id,
      name: `${role} of ${firstChild.name} (unknown)`,
      gender: existing.gender,
      dob: "",
      placeholder: true,
    };
    return {
      data: {
        ...data,
        persons: data.persons.map((p) => (p.id === id ? standIn : p)),
      },
      ok: true,
      message: `${existing.name} removed. An unknown ${role.toLowerCase()} was kept so the family stays connected.`,
      personId: id,
    };
  }

  const reduced: FamilyDataV2 = {
    persons: data.persons.filter((p) => p.id !== id),
    parentLinks: data.parentLinks.filter(
      (l) => l.childId !== id && l.parentId !== id
    ),
    spouseLinks: data.spouseLinks.filter(
      (s) => s.person1Id !== id && s.person2Id !== id
    ),
  };

  return {
    data: removeChildlessPlaceholders(reduced),
    ok: true,
    message: `${existing.name} deleted.`,
  };
}

/** Removes ONE parent link (e.g. a wrong father), nothing else. */
export function removeParentLink(
  data: FamilyDataV2,
  childId: string,
  parentId: string
): ActionResult {
  const child = findPerson(childId, data.persons);
  const parent = findPerson(parentId, data.persons);
  if (!child || !parent) return fail(data, "Person not found.");
  if (
    !data.parentLinks.some(
      (l) => l.childId === childId && l.parentId === parentId
    )
  ) {
    return fail(data, `${parent.name} is not a parent of ${child.name}.`);
  }
  const reduced: FamilyDataV2 = {
    ...data,
    parentLinks: data.parentLinks.filter(
      (l) => !(l.childId === childId && l.parentId === parentId)
    ),
  };
  return {
    data: removeChildlessPlaceholders(reduced),
    ok: true,
    message: `${parent.name} is no longer recorded as a parent of ${child.name}.`,
  };
}

/** Sets, changes (status) or removes (status = null) a couple link. */
export function setPartnership(
  data: FamilyDataV2,
  aId: string,
  bId: string,
  status: SpouseStatus | null
): ActionResult {
  const a = findPerson(aId, data.persons);
  const b = findPerson(bId, data.persons);
  if (!a || !b) return fail(data, "Person not found.");

  if (status === null) {
    return {
      data: {
        ...data,
        spouseLinks: data.spouseLinks.filter(
          (s) =>
            !(
              (s.person1Id === aId && s.person2Id === bId) ||
              (s.person1Id === bId && s.person2Id === aId)
            )
        ),
      },
      ok: true,
      message: `The couple link between ${a.name} and ${b.name} was removed.`,
    };
  }

  const check = canAddSpouseLink(data.parentLinks, aId, bId);
  if (!check.ok) return fail(data, `Not allowed: ${check.reason}.`);

  return {
    data: {
      ...data,
      spouseLinks: addSpouseLink(aId, bId, data.spouseLinks, status),
    },
    ok: true,
    message: `${a.name} and ${b.name}: ${status}.`,
  };
}

// ---- adding relatives ---------------------------------------------------

export function addRelative(
  data: FamilyDataV2,
  selectedId: string,
  kind: RelativeKind,
  input: PersonInput,
  options: AddRelativeOptions = {}
): ActionResult {
  const selected = findPerson(selectedId, data.persons);
  if (!selected) return fail(data, "Please select a person first.");
  if (!input.name.trim()) return fail(data, "Please enter a name.");

  switch (kind) {
    case "Father":
    case "Mother":
      return addParentOf(data, selected, kind, input, options);
    case "Spouse":
      return addSpouseOf(data, selected, input, options);
    case "Child":
      return addChildOf(data, selected, input, options);
    case "Brother":
    case "Sister":
      return addSiblingOf(data, selected, kind, input, options);
    default:
      return fail(data, "Unknown relationship.");
  }
}

// ---- Father / Mother -------------------------------------------------

function addParentOf(
  data: FamilyDataV2,
  selected: Person,
  kind: "Father" | "Mother",
  input: PersonInput,
  options: AddRelativeOptions
): ActionResult {
  const role: Gender = kind === "Father" ? "Male" : "Female";
  const currentParents = getParents(selected.id, data.parentLinks, data.persons);
  const sameRole = currentParents.find((p) => p.gender === role);

  let persons = data.persons;
  let parentLinks = data.parentLinks;
  let target: Person;

  if (sameRole) {
    if (!sameRole.placeholder) {
      return fail(
        data,
        `${selected.name} already has a ${kind.toLowerCase()} (${sameRole.name}). Select ${sameRole.name} and use Edit instead.`
      );
    }
    // fill in the "unknown" stand-in instead of creating a duplicate
    target = {
      ...sameRole,
      name: input.name.trim(),
      dob: input.dob || sameRole.dob,
    };
    delete target.placeholder;
    persons = persons.map((p) => (p.id === sameRole.id ? target : p));
  } else {
    target = makePerson({ ...input, gender: role });
    const check = canAddParentLink(parentLinks, selected.id, target.id);
    if (!check.ok) {
      return fail(data, `${selected.name} cannot get another parent: ${check.reason}.`);
    }
    persons = [...persons, target];
    parentLinks = addParentLink(selected.id, target.id, parentLinks);
  }

  // brothers/sisters who should ALSO get this parent (explicit only)
  const siblingIds = getSiblingIds(selected.id, data.parentLinks);
  const also = (options.alsoParentOfIds ?? []).filter(
    (sid) => sid !== selected.id
  );
  for (const sid of also) {
    const sib = findPerson(sid, persons);
    if (!sib || !siblingIds.includes(sid)) {
      return fail(data, "You can only share a parent with a brother or sister.");
    }
    const hasRole = getParents(sid, parentLinks, persons).some(
      (p) => p.gender === role && p.id !== target.id
    );
    if (hasRole) {
      return fail(
        data,
        `${sib.name} already has a ${kind.toLowerCase()}, so ${target.name} cannot be added there.`
      );
    }
    const check = canAddParentLink(parentLinks, sid, target.id);
    if (!check.ok) {
      return fail(data, `${sib.name} cannot get another parent: ${check.reason}.`);
    }
    parentLinks = addParentLink(sid, target.id, parentLinks);
  }

  // relationship between the new parent and the other parent: only if asked
  let spouseLinks = data.spouseLinks;
  const partnership = options.parentsPartnership ?? "none";
  if (partnership !== "none") {
    currentParents
      .filter((p) => p.id !== target.id)
      .forEach((other) => {
        spouseLinks = addSpouseLink(other.id, target.id, spouseLinks, partnership);
      });
  }

  const extra = also.length > 0 ? ` Also recorded for ${also.length} brother(s)/sister(s).` : "";
  return {
    data: { persons, parentLinks, spouseLinks },
    ok: true,
    message: sameRole
      ? `${kind} saved as ${target.name}.${extra}`
      : `${kind} ${target.name} added.${extra}`,
    personId: target.id,
  };
}

// ---- Spouse ----------------------------------------------------------

function addSpouseOf(
  data: FamilyDataV2,
  selected: Person,
  input: PersonInput,
  options: AddRelativeOptions
): ActionResult {
  const spouse = makePerson(input);
  const status = options.spouseStatus ?? "married";
  return {
    data: {
      ...data,
      persons: [...data.persons, spouse],
      spouseLinks: addSpouseLink(selected.id, spouse.id, data.spouseLinks, status),
    },
    ok: true,
    message:
      status === "married"
        ? `${spouse.name} added as spouse of ${selected.name}.`
        : `${spouse.name} added as ${status} of ${selected.name}.`,
    personId: spouse.id,
  };
}

// ---- Child -----------------------------------------------------------

function addChildOf(
  data: FamilyDataV2,
  selected: Person,
  input: PersonInput,
  options: AddRelativeOptions
): ActionResult {
  const child = makePerson(input);
  let parentLinks = addParentLink(child.id, selected.id, data.parentLinks);

  // the other parent is NEVER guessed: it is only set when chosen
  if (typeof options.otherParentId === "string") {
    const other = findPerson(options.otherParentId, data.persons);
    if (!other) return fail(data, "The other parent was not found.");
    if (other.id === selected.id) {
      return fail(data, "The other parent must be a different person.");
    }
    parentLinks = addParentLink(child.id, other.id, parentLinks);
  }

  return {
    data: { ...data, persons: [...data.persons, child], parentLinks },
    ok: true,
    message: `${child.name} added as child of ${selected.name}.`,
    personId: child.id,
  };
}

// ---- Brother / Sister --------------------------------------------------

function addSiblingOf(
  data: FamilyDataV2,
  selected: Person,
  kind: "Brother" | "Sister",
  input: PersonInput,
  options: AddRelativeOptions
): ActionResult {
  const siblingType = options.siblingType ?? "full";
  const gender: Gender = kind === "Brother" ? "Male" : "Female";
  const sibling = makePerson({ ...input, gender });

  const persons = [...data.persons];
  let parentLinks = data.parentLinks;
  const createdFor: string[] = [];

  // Make sure the selected person has a father AND a mother entry.
  // Missing ones become "unknown" stand-ins (never married to anyone).
  const parents = getParents(selected.id, parentLinks, persons);
  let father = parents.find((p) => p.gender === "Male");
  let mother = parents.find((p) => p.gender === "Female");
  let count = parents.length;

  if (!father && count < 2) {
    father = makePerson(
      { name: `Father of ${selected.name} (unknown)`, gender: "Male", dob: "" },
      true
    );
    persons.push(father);
    parentLinks = addParentLink(selected.id, father.id, parentLinks);
    count += 1;
    createdFor.push("father");
  }
  if (!mother && count < 2) {
    mother = makePerson(
      { name: `Mother of ${selected.name} (unknown)`, gender: "Female", dob: "" },
      true
    );
    persons.push(mother);
    parentLinks = addParentLink(selected.id, mother.id, parentLinks);
    count += 1;
    createdFor.push("mother");
  }

  let shared: Person[];
  if (siblingType === "full") {
    shared = getParents(selected.id, parentLinks, persons);
  } else if (siblingType === "fatherOnly") {
    if (!father) {
      return fail(data, `${selected.name} has no father recorded to share.`);
    }
    shared = [father];
  } else {
    if (!mother) {
      return fail(data, `${selected.name} has no mother recorded to share.`);
    }
    shared = [mother];
  }

  persons.push(sibling);
  shared.forEach((p) => {
    parentLinks = addParentLink(sibling.id, p.id, parentLinks);
  });

  // half sibling: the OTHER side is a different, unknown person
  if (siblingType !== "full") {
    const otherRole: Gender = siblingType === "fatherOnly" ? "Female" : "Male";
    const otherParent = makePerson(
      {
        name: `${otherRole === "Female" ? "Mother" : "Father"} of ${sibling.name} (unknown)`,
        gender: otherRole,
        dob: "",
      },
      true
    );
    persons.push(otherParent);
    parentLinks = addParentLink(sibling.id, otherParent.id, parentLinks);
  }

  const half =
    siblingType === "full"
      ? ""
      : ` (half ${kind.toLowerCase()}, same ${siblingType === "fatherOnly" ? "father" : "mother"})`;
  const note =
    createdFor.length > 0
      ? ` ${selected.name}'s ${createdFor.join(" and ")} ${createdFor.length > 1 ? "were" : "was"} not recorded yet, so "unknown" stand-in${createdFor.length > 1 ? "s were" : " was"} created - you can name ${createdFor.length > 1 ? "them" : "it"} later.`
      : "";

  return {
    data: { persons, parentLinks, spouseLinks: data.spouseLinks },
    ok: true,
    message: `${kind} ${sibling.name} added${half}.${note}`,
    personId: sibling.id,
  };
}

// ---------------------------------------------------------------------
// Who can be the other parent of a new child?
// ---------------------------------------------------------------------

export interface PartnerCandidate {
  person: Person;
  label: string;
}

export function getPartnerCandidates(
  data: FamilyDataV2,
  personId: string
): PartnerCandidate[] {
  const out: PartnerCandidate[] = [];
  getSpouseIds(personId, data.spouseLinks).forEach((id) => {
    const person = findPerson(id, data.persons);
    const status = getSpouseStatus(personId, id, data.spouseLinks);
    if (person) out.push({ person, label: `${person.name} (${status})` });
  });
  getCoParentIds(personId, data.parentLinks).forEach((id) => {
    if (out.some((c) => c.person.id === id)) return;
    const person = findPerson(id, data.persons);
    if (person) out.push({ person, label: `${person.name} (shares a child)` });
  });
  return out;
}

// ---------------------------------------------------------------------
// Loading and restoring data safely
// ---------------------------------------------------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

const LINK_TYPES = ["biological", "adopted", "step", "foster"] as const;

/**
 * Turns anything read from storage / a backup file into valid data.
 * Anything invalid is dropped and listed in `issues`.
 */
export function sanitizeData(raw: unknown): {
  data: FamilyDataV2;
  issues: string[];
} {
  const issues: string[] = [];
  if (!isRecord(raw)) {
    return { data: createEmptyFamilyData(), issues };
  }

  const persons: Person[] = [];
  const seen = new Set<string>();
  (Array.isArray(raw.persons) ? raw.persons : []).forEach((r) => {
    if (!isRecord(r)) return;
    const id = r.id === undefined || r.id === null ? "" : String(r.id);
    if (!id || seen.has(id)) {
      issues.push("A person without a unique id was skipped.");
      return;
    }
    seen.add(id);
    const gender: Gender =
      r.gender === "Male" || r.gender === "Female" ? r.gender : "Other";
    const person: Person = {
      id,
      name: typeof r.name === "string" && r.name.trim() ? r.name : "Unknown",
      gender,
      dob: typeof r.dob === "string" ? r.dob : "",
    };
    if (r.placeholder === true) person.placeholder = true;
    persons.push(person);
  });

  const nameOf = (id: string) => persons.find((p) => p.id === id)?.name ?? id;

  let parentLinks: ParentLink[] = [];
  (Array.isArray(raw.parentLinks) ? raw.parentLinks : []).forEach((r) => {
    if (!isRecord(r)) return;
    const childId = String(r.childId);
    const parentId = String(r.parentId);
    if (!seen.has(childId) || !seen.has(parentId)) {
      issues.push("A parent link to a missing person was removed.");
      return;
    }
    const type = LINK_TYPES.find((t) => t === r.type) ?? "biological";
    const exists = parentLinks.some(
      (l) => l.childId === childId && l.parentId === parentId
    );
    if (exists) return;
    const check = canAddParentLink(parentLinks, childId, parentId, type);
    if (!check.ok) {
      issues.push(
        `Removed ${nameOf(parentId)} as parent of ${nameOf(childId)}: ${check.reason}.`
      );
      return;
    }
    parentLinks = [...parentLinks, { childId, parentId, type }];
  });

  let spouseLinks: SpouseLink[] = [];
  (Array.isArray(raw.spouseLinks) ? raw.spouseLinks : []).forEach((r) => {
    if (!isRecord(r)) return;
    const a = String(r.person1Id);
    const b = String(r.person2Id);
    if (!seen.has(a) || !seen.has(b)) {
      issues.push("A couple link to a missing person was removed.");
      return;
    }
    const check = canAddSpouseLink(parentLinks, a, b);
    if (!check.ok) {
      issues.push(
        `Removed couple ${nameOf(a)} & ${nameOf(b)}: ${check.reason}.`
      );
      return;
    }
    const status = SPOUSE_STATUSES.find((s) => s === r.status) ?? "married";
    spouseLinks = addSpouseLink(a, b, spouseLinks, status);
  });

  return { data: { persons, parentLinks, spouseLinks }, issues };
}

export function normalizeData(raw: unknown): FamilyDataV2 {
  return sanitizeData(raw).data;
}

/**
 * One-time conversion of the OLD storage format
 * (members + relationships linked by NAME) into the new format.
 * Old data never recorded who was married to whom among parents, and
 * neither does the conversion.
 */
export function migrateLegacy(
  oldMembers: unknown,
  oldRelationships: unknown
): FamilyDataV2 {
  if (!Array.isArray(oldMembers)) return createEmptyFamilyData();

  const persons: Person[] = [];
  oldMembers.forEach((m) => {
    if (!isRecord(m) || typeof m.name !== "string") return;
    persons.push({
      id: m.id === undefined ? newId() : String(m.id),
      name: m.name,
      gender:
        m.gender === "Female" ? "Female" : m.gender === "Male" ? "Male" : "Other",
      dob: typeof m.dob === "string" ? m.dob : "",
    });
  });

  const byName = (n: unknown) => persons.find((p) => p.name === n);
  const parentLinks: { childId: string; parentId: string }[] = [];
  const spouseLinks: { person1Id: string; person2Id: string }[] = [];

  (Array.isArray(oldRelationships) ? oldRelationships : []).forEach((r) => {
    if (!isRecord(r)) return;
    const from = byName(r.from);
    const to = byName(r.to);
    if (!from || !to) return;
    if (r.relation === "Father Of" || r.relation === "Mother Of") {
      parentLinks.push({ childId: to.id, parentId: from.id });
    } else if (r.relation === "Husband Of" || r.relation === "Wife Of") {
      spouseLinks.push({ person1Id: from.id, person2Id: to.id });
    }
  });

  return sanitizeData({ persons, parentLinks, spouseLinks }).data;
}

// ---------------------------------------------------------------------
// JSON backup and restore
// ---------------------------------------------------------------------

export const BACKUP_APP = "NamVamsam";
export const BACKUP_FORMAT = 2;

export function exportBackup(data: FamilyDataV2): string {
  return JSON.stringify(
    {
      app: BACKUP_APP,
      format: BACKUP_FORMAT,
      exportedAt: new Date().toISOString(),
      members: data.persons.length,
      data,
    },
    null,
    2
  );
}

export type BackupResult =
  | {
      ok: true;
      data: FamilyDataV2;
      issues: string[];
      members: number;
      relations: number;
    }
  | { ok: false; error: string };

/** Reads a backup file's text. Never throws. */
export function parseBackup(text: string): BackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file is not a valid backup (it is not JSON)." };
  }
  if (!isRecord(raw)) {
    return { ok: false, error: "This file is not a valid backup." };
  }

  let candidate: unknown;
  if (isRecord(raw.data) && Array.isArray(raw.data.persons)) {
    candidate = raw.data; // our own backup file
  } else if (Array.isArray(raw.persons)) {
    candidate = raw; // bare data
  } else if (Array.isArray(raw.members)) {
    candidate = migrateLegacy(raw.members, raw.relationships); // very old format
  } else {
    return { ok: false, error: "This file does not contain any family data." };
  }

  const { data, issues } = sanitizeData(candidate);
  if (data.persons.length === 0) {
    return { ok: false, error: "The backup contains no family members." };
  }
  const problems = validateData(data).filter((i) => i.severity === "error");
  if (problems.length > 0) {
    return { ok: false, error: `The backup has a problem: ${problems[0].message}` };
  }
  return {
    ok: true,
    data,
    issues,
    members: data.persons.length,
    relations: data.parentLinks.length + data.spouseLinks.length,
  };
}
