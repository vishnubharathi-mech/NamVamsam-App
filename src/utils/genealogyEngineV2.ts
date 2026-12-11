// =====================================================================
// NamVamsam family engine
//
// Only TWO kinds of links are ever stored:
//   1. ParentLink  (child -> parent)
//   2. SpouseLink  (person <-> person)
// Everything else (siblings, grandparents, uncles, cousins ...) is
// calculated from those two links, so it can never get out of sync.
//
// All "write" functions are PURE: they take the current data and return
// NEW data (they never change the data you pass in).
// =====================================================================

export type Gender = "Male" | "Female" | "Other";

export interface Person {
  id: string;
  name: string;
  gender: Gender;
  dob: string;
  /** true = "Father (unknown)" style stand-in that the user can name later */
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
  status: "married" | "divorced" | "widowed" | "separated";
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

export function findPerson(
  id: string,
  persons: Person[]
): Person | undefined {
  return persons.find((p) => p.id === id);
}

export function uniquePersons(people: Person[]): Person[] {
  return Array.from(new Map(people.map((p) => [p.id, p])).values());
}

function uniqueIds(ids: string[]): string[] {
  return Array.from(new Set(ids));
}

function fail(data: FamilyDataV2, message: string): ActionResult {
  return { data, ok: false, message };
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

function sameSet(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x));
}

// ---------------------------------------------------------------------
// Readers (calculated relationships)
// ---------------------------------------------------------------------

function idsToPersons(ids: string[], persons: Person[]): Person[] {
  return ids
    .map((id) => persons.find((p) => p.id === id))
    .filter((p): p is Person => p !== undefined);
}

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

/** Everyone who shares at least one parent (full AND half siblings). */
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

/** Siblings with exactly the same set of parents. */
export function getFullSiblingIds(
  personId: string,
  parentLinks: ParentLink[]
): string[] {
  const mine = getParentIds(personId, parentLinks);
  if (mine.length === 0) return [];
  return getSiblingIds(personId, parentLinks).filter((sid) =>
    sameSet(getParentIds(sid, parentLinks), mine)
  );
}

export function isHalfSibling(
  aId: string,
  bId: string,
  parentLinks: ParentLink[]
): boolean {
  const a = getParentIds(aId, parentLinks);
  const b = getParentIds(bId, parentLinks);
  const shared = a.some((x) => b.includes(x));
  return shared && !sameSet(a, b);
}

export function areSiblings(
  aId: string,
  bId: string,
  parentLinks: ParentLink[]
): boolean {
  return aId !== bId && getSiblingIds(aId, parentLinks).includes(bId);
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
  // a parent's sibling can never be one of the person's own parents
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
// Low-level link writers (pure)
// ---------------------------------------------------------------------

export function addParentLink(
  childId: string,
  parentId: string,
  parentLinks: ParentLink[]
): ParentLink[] {
  if (childId === parentId) return parentLinks;
  const exists = parentLinks.some(
    (l) => l.childId === childId && l.parentId === parentId
  );
  if (exists) return parentLinks;
  return [...parentLinks, { childId, parentId, type: "biological" }];
}

export function addChildLink(
  parentId: string,
  childId: string,
  parentLinks: ParentLink[]
): ParentLink[] {
  return addParentLink(childId, parentId, parentLinks);
}

export function addSpouseLink(
  person1Id: string,
  person2Id: string,
  spouseLinks: SpouseLink[]
): SpouseLink[] {
  if (person1Id === person2Id) return spouseLinks;
  const exists = spouseLinks.some(
    (s) =>
      (s.person1Id === person1Id && s.person2Id === person2Id) ||
      (s.person1Id === person2Id && s.person2Id === person1Id)
  );
  if (exists) return spouseLinks;
  return [...spouseLinks, { person1Id, person2Id, status: "married" }];
}

/** Give `newSiblingId` the same parents as `existingPersonId`. */
export function addSiblingLinks(
  existingPersonId: string,
  newSiblingId: string,
  parentLinks: ParentLink[]
): ParentLink[] {
  let links = parentLinks;
  getParentIds(existingPersonId, parentLinks).forEach((parentId) => {
    links = addParentLink(newSiblingId, parentId, links);
  });
  return links;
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

export function deletePerson(data: FamilyDataV2, id: string): ActionResult {
  const existing = findPerson(id, data.persons);
  if (!existing) return fail(data, "Person not found.");

  let persons = data.persons.filter((p) => p.id !== id);
  let parentLinks = data.parentLinks.filter(
    (l) => l.childId !== id && l.parentId !== id
  );
  let spouseLinks = data.spouseLinks.filter(
    (s) => s.person1Id !== id && s.person2Id !== id
  );

  // clean up "unknown" placeholder parents that no longer have any child
  let changed = true;
  while (changed) {
    changed = false;
    const orphanIds = persons
      .filter(
        (p) =>
          p.placeholder &&
          !parentLinks.some((l) => l.parentId === p.id)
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

  return {
    data: { persons, parentLinks, spouseLinks },
    ok: true,
    message: `${existing.name} deleted.`,
  };
}

export interface AddRelativeOptions {
  /**
   * Only used when adding a Child.
   *   undefined -> choose automatically (the only current spouse, if any)
   *   null      -> no second parent
   *   string    -> id of the other parent (must be a spouse of the person)
   */
  otherParentId?: string | null;
}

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
      return addParentOf(data, selected, kind, input);
    case "Spouse":
      return addSpouseOf(data, selected, input);
    case "Child":
      return addChildOf(data, selected, input, options);
    case "Brother":
    case "Sister":
      return addSiblingOf(data, selected, kind, input);
    default:
      return fail(data, "Unknown relationship.");
  }
}

// ---- Father / Mother -------------------------------------------------

function addParentOf(
  data: FamilyDataV2,
  selected: Person,
  kind: "Father" | "Mother",
  input: PersonInput
): ActionResult {
  const gender: Gender = kind === "Father" ? "Male" : "Female";
  const currentParents = getParents(selected.id, data.parentLinks, data.persons);
  const sameRole = currentParents.find((p) => p.gender === gender);

  if (sameRole) {
    if (sameRole.placeholder) {
      // fill in the "unknown" stand-in instead of creating a duplicate
      const filled: Person = {
        ...sameRole,
        name: input.name.trim(),
        dob: input.dob || sameRole.dob,
      };
      delete filled.placeholder;
      return {
        data: {
          ...data,
          persons: data.persons.map((p) => (p.id === sameRole.id ? filled : p)),
        },
        ok: true,
        message: `${kind} saved as ${filled.name}.`,
        personId: filled.id,
      };
    }
    return fail(
      data,
      `${selected.name} already has a ${kind.toLowerCase()} (${sameRole.name}). Select ${sameRole.name} and use Edit instead.`
    );
  }

  const parent = makePerson({ ...input, gender });

  // the new parent is also the parent of every FULL sibling
  const childIds = [
    selected.id,
    ...getFullSiblingIds(selected.id, data.parentLinks),
  ];
  let parentLinks = data.parentLinks;
  childIds.forEach((cid) => {
    parentLinks = addParentLink(cid, parent.id, parentLinks);
  });

  // ... and is the partner of the parent(s) already recorded
  let spouseLinks = data.spouseLinks;
  currentParents.forEach((existingParent) => {
    spouseLinks = addSpouseLink(existingParent.id, parent.id, spouseLinks);
  });

  return {
    data: {
      persons: [...data.persons, parent],
      parentLinks,
      spouseLinks,
    },
    ok: true,
    message:
      childIds.length > 1
        ? `${kind} ${parent.name} added for ${selected.name} and their ${childIds.length - 1} brother(s)/sister(s).`
        : `${kind} ${parent.name} added.`,
    personId: parent.id,
  };
}

// ---- Spouse ----------------------------------------------------------

function addSpouseOf(
  data: FamilyDataV2,
  selected: Person,
  input: PersonInput
): ActionResult {
  const spouse = makePerson(input);
  return {
    data: {
      ...data,
      persons: [...data.persons, spouse],
      spouseLinks: addSpouseLink(selected.id, spouse.id, data.spouseLinks),
    },
    ok: true,
    message: `${spouse.name} added as spouse of ${selected.name}.`,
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

  let otherParentId: string | null = null;
  if (options.otherParentId === undefined) {
    const current = data.spouseLinks.filter(
      (s) =>
        s.status === "married" &&
        (s.person1Id === selected.id || s.person2Id === selected.id)
    );
    if (current.length === 1) {
      otherParentId =
        current[0].person1Id === selected.id
          ? current[0].person2Id
          : current[0].person1Id;
    }
  } else if (options.otherParentId !== null) {
    if (!getSpouseIds(selected.id, data.spouseLinks).includes(options.otherParentId)) {
      return fail(data, "The other parent must be a spouse of the selected person.");
    }
    otherParentId = options.otherParentId;
  }

  let parentLinks = addParentLink(child.id, selected.id, data.parentLinks);
  if (otherParentId) {
    parentLinks = addParentLink(child.id, otherParentId, parentLinks);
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
  input: PersonInput
): ActionResult {
  const gender: Gender = kind === "Brother" ? "Male" : "Female";
  const sibling = makePerson({ ...input, gender });

  let persons = [...data.persons];
  let parentLinks = data.parentLinks;
  let spouseLinks = data.spouseLinks;
  let createdPlaceholders = false;

  let parentIds = getParentIds(selected.id, parentLinks);

  if (parentIds.length === 0) {
    // Siblings need parents to hang from. Make "unknown" ones.
    const father = makePerson(
      { name: `Father of ${selected.name} (unknown)`, gender: "Male", dob: "" },
      true
    );
    const mother = makePerson(
      { name: `Mother of ${selected.name} (unknown)`, gender: "Female", dob: "" },
      true
    );
    persons = [...persons, father, mother];
    spouseLinks = addSpouseLink(father.id, mother.id, spouseLinks);
    parentLinks = addParentLink(selected.id, father.id, parentLinks);
    parentLinks = addParentLink(selected.id, mother.id, parentLinks);
    parentIds = [father.id, mother.id];
    createdPlaceholders = true;
  }

  persons = [...persons, sibling];
  parentIds.forEach((pid) => {
    parentLinks = addParentLink(sibling.id, pid, parentLinks);
  });

  return {
    data: { persons, parentLinks, spouseLinks },
    ok: true,
    message: createdPlaceholders
      ? `${kind} ${sibling.name} added. ${selected.name}'s parents were not recorded yet, so two "unknown" parents were created - you can name them later.`
      : `${kind} ${sibling.name} added.`,
    personId: sibling.id,
  };
}

// ---------------------------------------------------------------------
// Loading saved data safely
// ---------------------------------------------------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

/** Turns anything read from storage into valid FamilyDataV2. */
export function normalizeData(raw: unknown): FamilyDataV2 {
  if (!isRecord(raw)) return createEmptyFamilyData();

  const rawPersons = Array.isArray(raw.persons) ? raw.persons : [];
  const persons: Person[] = [];
  const seen = new Set<string>();
  rawPersons.forEach((r) => {
    if (!isRecord(r)) return;
    const id = r.id === undefined || r.id === null ? "" : String(r.id);
    if (!id || seen.has(id)) return;
    seen.add(id);
    const gender: Gender =
      r.gender === "Male" || r.gender === "Female" ? r.gender : "Other";
    const person: Person = {
      id,
      name: typeof r.name === "string" && r.name ? r.name : "Unknown",
      gender,
      dob: typeof r.dob === "string" ? r.dob : "",
    };
    if (r.placeholder === true) person.placeholder = true;
    persons.push(person);
  });

  const types = ["biological", "adopted", "step", "foster"] as const;
  const statuses = ["married", "divorced", "widowed", "separated"] as const;

  let parentLinks: ParentLink[] = [];
  (Array.isArray(raw.parentLinks) ? raw.parentLinks : []).forEach((r) => {
    if (!isRecord(r)) return;
    const childId = String(r.childId);
    const parentId = String(r.parentId);
    if (!seen.has(childId) || !seen.has(parentId)) return;
    const type = types.find((t) => t === r.type) ?? "biological";
    parentLinks = addParentLink(childId, parentId, parentLinks);
    parentLinks = parentLinks.map((l) =>
      l.childId === childId && l.parentId === parentId ? { ...l, type } : l
    );
  });

  let spouseLinks: SpouseLink[] = [];
  (Array.isArray(raw.spouseLinks) ? raw.spouseLinks : []).forEach((r) => {
    if (!isRecord(r)) return;
    const a = String(r.person1Id);
    const b = String(r.person2Id);
    if (!seen.has(a) || !seen.has(b)) return;
    const before = spouseLinks.length;
    spouseLinks = addSpouseLink(a, b, spouseLinks);
    if (spouseLinks.length > before) {
      const status = statuses.find((s) => s === r.status) ?? "married";
      spouseLinks[spouseLinks.length - 1] = {
        ...spouseLinks[spouseLinks.length - 1],
        status,
      };
    }
  });

  return { persons, parentLinks, spouseLinks };
}

/**
 * One-time conversion of the OLD storage format
 * (members + relationships linked by NAME) into the new format.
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
      gender: m.gender === "Female" ? "Female" : m.gender === "Male" ? "Male" : "Other",
      dob: typeof m.dob === "string" ? m.dob : "",
    });
  });

  const byName = (n: unknown) => persons.find((p) => p.name === n);
  let parentLinks: ParentLink[] = [];
  let spouseLinks: SpouseLink[] = [];

  (Array.isArray(oldRelationships) ? oldRelationships : []).forEach((r) => {
    if (!isRecord(r)) return;
    const from = byName(r.from);
    const to = byName(r.to);
    if (!from || !to) return;
    if (r.relation === "Father Of" || r.relation === "Mother Of") {
      parentLinks = addParentLink(to.id, from.id, parentLinks);
    } else if (r.relation === "Husband Of" || r.relation === "Wife Of") {
      spouseLinks = addSpouseLink(from.id, to.id, spouseLinks);
    }
  });

  return { persons, parentLinks, spouseLinks };
}
