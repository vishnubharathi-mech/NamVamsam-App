// ========================================
// PERSON
// ========================================

export interface Person {
  id: number;
  name: string;
  gender: "Male" | "Female" | "Other";
  dob: string;
}

// ========================================
// PARENT LINK
// ========================================

export interface ParentLink {
  childId: number;
  parentId: number;
  type:
  | "biological"
  | "adopted"
  | "step"
  | "foster";
}

// ========================================
// SPOUSE LINK
// ========================================

export interface SpouseLink {
  person1Id: number;
  person2Id: number;
  status:
  | "married"
  | "divorced"
  | "widowed"
  | "separated";
}

// ========================================
// UTILITIES
// ==================*=====================


export function findPerson(
  id: number,
  persons: Person[]
): Person | undefined {
  return persons.find(
    p => p.id === id
  );
}


export function uniquePersons(
  people: Person[]
): Person[] {

  return Array.from(
    new Map(
      people.map(
        p => [p.id, p]
      )
    ).values()
  );

}

export function createEmptyFamilyData():

  FamilyDataV2 {

  return {

    persons: [],
    parentLinks: [],
    spouseLinks: [],

  };

}

// =============*==========================
// ID H*LPERS
// =========================*==============

export function getParentIds(
  personId: number,
  parentLinks: ParentLink[]
): number[] {

  return parentLinks
    .filter(
      p => p.childId === personId
    )
    .map(
      p => p.parentId
    );

}
export function getChildIds(
  personId: number,
  parentLinks: ParentLink[]
): number[] {

  return parentLinks
    .filter(
      p => p.parentId === personId
    )
    .map(
      p => p.childId
    );

}



// ====*==================================*
// RELATIONSHIP CHECKS
// =======*================================
export function getSiblingIds(
  personId: number,
  parentLinks: ParentLink[]
): number[] {

  const parentIds =
    getParentIds(
      personId,
      parentLinks
    );

  return parentLinks
    .filter(
      p =>
        parentIds.includes(
          p.parentId
        ) &&
        p.childId !== personId
    )
    .map(
      p => p.childId
    );

}
export function shareParent(
  personAId: number,
  personBId: number,
  parentLinks: ParentLink[]
): boolean {

  const parentsA =
    getParentIds(
      personAId,
      parentLinks
    );

  const parentsB =
    getParentIds(
      personBId,
      parentLinks
    );

  return parentsA.some(
    id =>
      parentsB.includes(id)
  );

}

export function areSiblings(
  personAId: number,
  personBId: number,
  parentLinks: ParentLink[]
): boolean {

  return shareParent(
    personAId,
    personBId,
    parentLinks
  );

}
// ===*==================================*=
// RELATIONSHIP READERS
// =====*==================================*
export function getParents(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {

  return parentLinks
    .filter(
      p => p.childId === personId
    )
    .map(
      p =>
        persons.find(
          person =>
            person.id === p.parentId
        )
    )
    .filter(
      (p): p is Person =>
        p !== undefined
    );
}

export function getChildren(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {

  return parentLinks
    .filter(
      p => p.parentId === personId
    )
    .map(
      p =>
        persons.find(
          person =>
            person.id === p.childId
        )
    )
    .filter(
      (p): p is Person =>
        p !== undefined
    );
}


export function getSpouses(
  personId: number,
  spouseLinks: SpouseLink[],
  persons: Person[]
): Person[] {

  return spouseLinks
    .filter(
      s =>
        s.person1Id === personId ||
        s.person2Id === personId
    )
    .map((s) => {

      const spouseId =
        s.person1Id === personId
          ? s.person2Id
          : s.person1Id;

      return persons.find(
        p => p.id === spouseId
      );

    })
    .filter(
      (p): p is Person =>
        p !== undefined
    );

}

export function getGrandParents(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {

  const parents =
    getParents(
      personId,
      parentLinks,
      persons
    );

  const grandParents: Person[] = [];

  parents.forEach(
    (parent) => {

      const gps =
        getParents(
          parent.id,
          parentLinks,
          persons
        );

      grandParents.push(...gps);

    }
  );

  return uniquePersons(
    grandParents
  );

}
export function getGrandChildren(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {

  const children =
    getChildren(
      personId,
      parentLinks,
      persons
    );

  const grandChildren: Person[] = [];

  children.forEach(
    (child) => {

      const gc =
        getChildren(
          child.id,
          parentLinks,
          persons
        );

      grandChildren.push(...gc);

    }
  );

  return uniquePersons(
    grandChildren
  );

}

export function getUncles(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {

  return getParentsSiblings(
    personId,
    parentLinks,
    persons
  ).filter(
    p => p.gender === "Male"
  );

}

export function getParentsSiblings(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {

  const parents =
    getParents(
      personId,
      parentLinks,
      persons
    );

  const relatives: Person[] = [];

  parents.forEach(
    (parent) => {

      relatives.push(
        ...getSiblings(
          parent.id,
          parentLinks,
          persons
        )
      );

    }
  );

  return uniquePersons(
    relatives
  );

}

export function getAunts(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[],
  spouseLinks: SpouseLink[]
): Person[] {

  // Blood aunts
  const bloodAunts =
    getParentsSiblings(
      personId,
      parentLinks,
      persons
    ).filter(
      p => p.gender === "Female"
    );

  // Uncles
  const uncles =
    getUncles(
      personId,
      parentLinks,
      persons
    );

  // Aunts by marriage
  let marriedAunts: Person[] = [];

  uncles.forEach(
    (uncle) => {

      marriedAunts.push(
        ...getSpouses(
          uncle.id,
          spouseLinks,
          persons
        )
      );

    }
  );

  return uniquePersons([
    ...bloodAunts,
    ...marriedAunts,
  ]);

}

export function getCousins(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[],
  spouseLinks: SpouseLink[]
): Person[] {

  const relatives = [
    ...getUncles(
      personId,
      parentLinks,
      persons
    ),

    ...getAunts(
      personId,
      parentLinks,
      persons,
      spouseLinks

    )
  ];

  const cousins: Person[] = [];

  relatives.forEach(
    (relative) => {

      cousins.push(
        ...getChildren(
          relative.id,
          parentLinks,
          persons
        )
      );

    }
  );

  return uniquePersons(
    cousins
  );

}

export function getAncestors(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {

  const ancestors: Person[] = [];

  function walk(
    currentId: number
  ) {

    const parents =
      getParents(
        currentId,
        parentLinks,
        persons
      );

    parents.forEach(
      (parent) => {

        ancestors.push(parent);

        walk(parent.id);

      }
    );

  }

  walk(personId);

  return uniquePersons(
    ancestors
  );

}

export function getDescendants(
  personId: number,
  parentLinks: ParentLink[],
  persons: Person[]
): Person[] {

  const descendants: Person[] = [];

  function walk(
    currentId: number
  ) {

    const children =
      getChildren(
        currentId,
        parentLinks,
        persons
      );

    children.forEach(
      (child) => {

        descendants.push(child);

        walk(child.id);

      }
    );

  }

  walk(personId);

  return uniquePersons(
    descendants
  );

}



// =======*================================
// RELATIONSHIP WRITERS
// =========*==============================

export function addParentLink(
  childId: number,
  parentId: number,
  parentLinks: ParentLink[]
) {

  const exists =
    parentLinks.some(
      p =>
        p.childId === childId &&
        p.parentId === parentId
    );

  if (exists)
    return parentLinks;

  return [
    ...parentLinks,
    {
      childId,
      parentId,
      type: "biological" as const,
    },
  ];

}

export function addChildLink(
  parentId: number,
  childId: number,
  parentLinks: ParentLink[]
): ParentLink[] {

  return addParentLink(
    childId,
    parentId,
    parentLinks
  );

}

export function addSiblingLinks(
  existingPersonId: number,
  newSiblingId: number,
  parentLinks: ParentLink[]
): ParentLink[] {

  const parentIds =
    getParentIds(
      existingPersonId,
      parentLinks
    );

  let updatedLinks =
    [...parentLinks];

  parentIds.forEach(
    (parentId) => {

      updatedLinks =
        addParentLink(
          newSiblingId,
          parentId,
          updatedLinks
        );

    }
  );

  return updatedLinks;

}

export function addSpouseLink(
  person1Id: number,
  person2Id: number,
  spouseLinks: SpouseLink[]
): SpouseLink[] {

  const exists =
    spouseLinks.some(
      s =>
        (s.person1Id === person1Id &&
          s.person2Id === person2Id) ||

        (s.person1Id === person2Id &&
          s.person2Id === person1Id)
    );

  if (exists)
    return spouseLinks;

  return [
    ...spouseLinks,
    {
      person1Id,
      person2Id,
      status: "married",
    },
  ];

}

export interface FamilyDataV2 {

  persons: Person[];

  parentLinks: ParentLink[];

  spouseLinks: SpouseLink[];

}


export function getSiblings(
    personId: number,
    parentLinks: ParentLink[],
    persons: Person[]
): Person[] {

    const parentIds =
        getParentIds(
            personId,
            parentLinks
        );

    const siblingIds =
        parentLinks
            .filter(
                link =>
                    parentIds.includes(
                        link.parentId
                    ) &&
                    link.childId !== personId
            )
            .map(
                link => link.childId
            );

    return persons.filter(
        person =>
            siblingIds.includes(
                person.id
            )
    );
}






