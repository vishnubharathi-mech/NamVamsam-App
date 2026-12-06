import {
    Person,
    ParentLink,
    SpouseLink,
    getParentIds,
} from "./genealogyEngineV2";

export interface FamilyNodeV2 {
    id: number;
    name: string;
    spouse?: string;
    children: FamilyNodeV2[];
}



export function getRootMembersV2(
    persons: Person[],
    parentLinks: ParentLink[],
    spouseLinks: SpouseLink[]
): Person[] {

    const roots = persons.filter(
        person =>
            getParentIds(
                person.id,
                parentLinks
            ).length === 0
    );

    return roots.filter(root => {

        const spouseLink =
            spouseLinks.find(
                s =>
                    s.person1Id === root.id ||
                    s.person2Id === root.id
            );

        if (!spouseLink) {
            return true;
        }

        return spouseLink.person1Id === root.id;

    });
}

export function buildFamilyNodeV2(
    personId: number,
    persons: Person[],
    parentLinks: ParentLink[],
    spouseLinks: SpouseLink[]
): FamilyNodeV2 {

    const person =
        persons.find(
            p => p.id === personId
        );
    const spouseLink =
        spouseLinks.find(
            s =>
                s.person1Id === personId ||
                s.person2Id === personId
        );
    const spouseId =
        spouseLink
            ? spouseLink.person1Id === personId
                ? spouseLink.person2Id
                : spouseLink.person1Id
            : null;

    const spouse =
        spouseId
            ? persons.find(
                p => p.id === spouseId
            )
            : undefined;


    const spouseParentIds =
        spouseLink
            ? [
                personId,
                spouseId
            ].filter(Boolean)
            : [personId];

    const children =
        parentLinks
            .filter(
                link =>
                    spouseParentIds.includes(
                        link.parentId
                    )
            )
            .map(
                link => link.childId
            )
            .filter(
                (id, index, array) =>
                    array.indexOf(id) === index
            )
            .map(
                childId =>
                    buildFamilyNodeV2(
                        childId,
                        persons,
                        parentLinks,
                        spouseLinks
                    )
            );

    return {
        id: personId,
        name: person?.name || "Unknown",
        spouse: spouse?.name,
        children,
    };

}