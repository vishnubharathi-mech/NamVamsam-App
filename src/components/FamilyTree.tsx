"use client";
import { useEffect } from "react";
import { useState } from "react";




import {
    addParentLink,
    addSpouseLink,
    addSiblingLinks,
} from "../utils/genealogyEngineV2";

import {
    getParents as getParentsV2,
    getChildren as getChildrenV2,
    getSpouses as getSpousesV2,
    getGrandParents as getGrandParentsV2,
    getAncestors as getAncestorsV2,
    getDescendants as getDescendantsV2,
    getUncles,
    getAunts,
    getCousins,
    getSiblings,
} from "../utils/genealogyEngineV2";

import {
    getRootMembersV2,
    buildFamilyNodeV2,
    FamilyNodeV2
} from "../utils/genealogyTreeV2";
function TreeNode({
    node,
    members,
    onSelect,
}: {
    node: FamilyNodeV2;
    members: any[];
    onSelect: (member: any) => void;
}) {
    return (
        <div className="flex flex-col items-center">
            <div
                onClick={() => {
                    const member =
                        members.find(
                            (m) => m.name === node.name
                        );

                    onSelect(member);
                }}
                className="min-w-[140px] border-2 border-blue-300 rounded-xl bg-gradient-to-b from-blue-50 to-blue-100 px-4 py-3 shadow-md hover:shadow-lg transition cursor-pointer"
            >
                <div className="font-bold">
                    {node.name}
                </div>

                {node.spouse && (
                    <div className="text-pink-600">
                        ❤️ {node.spouse}
                    </div>
                )}
            </div>

            {node.children.length > 0 && (
                <>
                    {/* Vertical connector */}

                    <div className="w-[2px] h-6 bg-gray-500"></div>

                    {/* Horizontal connector */}

                    <div className="flex flex-col items-center">
                        <div
                            className="h-[2px] bg-gray-500"
                            style={{
                                width: `${Math.max(
                                    node.children.length * 120,
                                    120
                                )}px`,
                            }}
                        />

                        <div className="flex gap-8 justify-center mt-4">
                            {node.children.map(
                                (child, index) => (
                                    <div
                                        key={index}
                                        className="flex flex-col items-center"
                                    >
                                        <div className="w-[2px] h-6 bg-gray-500"></div>

                                        <TreeNode
                                            node={child}
                                            members={members}
                                            onSelect={onSelect}
                                        />
                                    </div>
                                )
                            )}
                        </div>
                    </div>
                </>
            )}

        </div>
    );
}


// 👇 MAIN COMPONENT STARTS HERE

type Props = {
    members: any[];
    relationships: any[];
    setMembers: any;
    setRelationships: any;

    familyDataV2: any;
    setFamilyDataV2: any;
};



export default function FamilyTree({
    members,
    relationships,
    setMembers,
    setRelationships,

    familyDataV2,
    setFamilyDataV2,
}: Props) {


    const [selectedMember, setSelectedMember] =
        useState<any>(null);
    const [quickAction, setQuickAction] =
        useState("");

    const [relativeName, setRelativeName] =
        useState("");
    const [relativeGender, setRelativeGender] =
        useState("Male");

    const [relativeDob, setRelativeDob] =
        useState("");
    const [toast, setToast] =
        useState("Testing Toast");

    // ADD HERE 👇

    useEffect(() => {

        if (quickAction === "Father") {
            setRelativeGender("Male");
        }

        if (quickAction === "Mother") {
            setRelativeGender("Female");
        }

        if (quickAction === "Brother") {
            setRelativeGender("Male");
        }

        if (quickAction === "Sister") {
            setRelativeGender("Female");
        }

        if (
            quickAction === "Spouse" &&
            selectedMember
        ) {
            setRelativeGender(
                selectedMember.gender === "Male"
                    ? "Female"
                    : "Male"
            );
        }

    }, [
        quickAction,
        selectedMember
    ]);
    useEffect(() => {

        if (!toast) return;

        const timer = setTimeout(() => {
            setToast("");
        }, 3000);

        return () => clearTimeout(timer);

    }, [toast]);


    // Existing code continues



    const rootsV2 =
        getRootMembersV2(
            familyDataV2.persons,
            familyDataV2.parentLinks,
            familyDataV2.spouseLinks

        );




    const v2Ancestors =
        selectedMember
            ? getAncestorsV2(
                selectedMember.id,
                familyDataV2.parentLinks,
                familyDataV2.persons
            )
            : [];
    const v2Descendants =
        selectedMember
            ? getDescendantsV2(
                selectedMember.id,
                familyDataV2.parentLinks,
                familyDataV2.persons
            )
            : [];
    const v2Uncles =
        selectedMember
            ? getUncles(
                selectedMember.id,
                familyDataV2.parentLinks,
                familyDataV2.persons
            )
            : [];

    const v2Aunts =
        selectedMember
            ? getAunts(
                selectedMember.id,
                familyDataV2.parentLinks,
                familyDataV2.persons,
                familyDataV2.spouseLinks
            )
            : [];
    const v2Cousins =
        selectedMember
            ? getCousins(
                selectedMember.id,
                familyDataV2.parentLinks,
                familyDataV2.persons,
                familyDataV2.spouseLinks
            )
            : [];
    const v2Parents =
        selectedMember
            ? getParentsV2(
                selectedMember.id,
                familyDataV2.parentLinks,
                familyDataV2.persons
            )
            : [];
    const v2Children =
        selectedMember
            ? getChildrenV2(
                selectedMember.id,
                familyDataV2.parentLinks,
                familyDataV2.persons
            )
            : [];
    const v2Siblings =
        selectedMember
            ? getSiblings(
                selectedMember.id,
                familyDataV2.parentLinks,
                familyDataV2.persons
            )
            : [];

    const v2Spouses =
        selectedMember
            ? getSpousesV2(
                selectedMember.id,
                familyDataV2.spouseLinks,
                familyDataV2.persons
            )
            : [];
    const v2GrandParents =
        selectedMember
            ? getGrandParentsV2(
                selectedMember.id,
                familyDataV2.parentLinks,
                familyDataV2.persons
            )
            : [];

    if (selectedMember) {

        //

    }
    return (
        <div className="mt-6 border rounded-xl p-4 md:p-8 bg-white shadow-lg overflow-auto w-full">
            <h2 className="text-2xl font-bold mb-6">
                Family Tree
            </h2>

            <div className="overflow-x-auto">
                <div className="flex flex-col gap-12 items-center">
                    {/* OLD TREE ENGINE
                    {roots.map((root: any) => {

                        const tree =
                            buildFamilyNode(
                                root.name,
                                relationships
                            );

                        return (
                            <TreeNode
                                key={root.id}
                                node={tree}
                                members={members}
                                onSelect={setSelectedMember}
                            />
                        );
                    })} */}
                    {rootsV2.map((root: any) => {

                        const tree =
                            buildFamilyNodeV2(
                                root.id,
                                familyDataV2.persons,
                                familyDataV2.parentLinks,
                                familyDataV2.spouseLinks
                            );

                        return (
                            <TreeNode
                                key={root.id}
                                node={tree}
                                members={members}
                                onSelect={setSelectedMember}
                            />
                        );

                    })}
                </div>
            </div>


            {toast && (
                <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-green-600 text-white px-5 py-3 rounded-lg shadow-lg z-[9999] font-semibold">
                    ✅ {toast}
                </div>
            )}
            {selectedMember && (
                <div className="mt-8 border rounded-xl p-6 bg-white shadow-lg">
                    <h3 className="text-xl font-bold mb-4">
                        Member Details
                    </h3>
                    <div className="grid grid-cols-2 gap-2 mb-4">

                        <button
                            onClick={() => setQuickAction("Father")}
                            className="bg-blue-500 text-white p-2 rounded"
                        >
                            ➕ Father
                        </button>

                        <button
                            onClick={() => setQuickAction("Mother")}
                            className="bg-pink-500 text-white p-2 rounded"
                        >
                            ➕ Mother
                        </button>

                        <button
                            onClick={() => setQuickAction("Spouse")}
                            className="bg-green-500 text-white p-2 rounded"
                        >
                            ❤️ Spouse
                        </button>

                        <button
                            onClick={() => setQuickAction("Child")}
                            className="bg-purple-500 text-white p-2 rounded"
                        >
                            👶 Child
                        </button>

                        <button
                            onClick={() => setQuickAction("Brother")}
                            className="bg-orange-500 text-white p-2 rounded"
                        >
                            👦 Brother
                        </button>

                        <button
                            onClick={() => setQuickAction("Sister")}
                            className="bg-indigo-500 text-white p-2 rounded"
                        >
                            👧 Sister
                        </button>


                    </div>
                    {quickAction && (

                        <div
                            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
                            onClick={() => {

                                setRelativeName("");
                                setRelativeDob("");
                                setRelativeGender("Male");
                                setQuickAction("");

                            }}
                        >


                            <div
                                className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4"
                                onClick={(e) => e.stopPropagation()}
                            >

                                <div className="flex justify-between items-center mb-4">

                                    <h4 className="text-xl font-bold">
                                        Add {quickAction}
                                    </h4>

                                    <button
                                        onClick={() => {

                                            setRelativeName("");
                                            setRelativeDob("");
                                            setRelativeGender("Male");
                                            setQuickAction("");

                                        }}
                                        className="text-gray-500 hover:text-red-500 text-2xl font-bold"
                                    >
                                        ✕
                                    </button>

                                </div>

                                <input
                                    type="text"
                                    placeholder={`${quickAction} Name`}
                                    value={relativeName}
                                    onChange={(e) =>
                                        setRelativeName(
                                            e.target.value
                                        )
                                    }
                                    className="border p-2 rounded w-full mb-2"
                                />
                                <select
                                    value={relativeGender}
                                    disabled={quickAction === "Spouse"}
                                    onChange={(e) =>
                                        setRelativeGender(
                                            e.target.value
                                        )
                                    }
                                    className="border p-2 rounded w-full mb-2"
                                >
                                    <option value="Male">
                                        Male
                                    </option>

                                    <option value="Female">
                                        Female
                                    </option>
                                </select>
                                <label className="block font-medium mb-1">
                                    Date of Birth
                                </label>
                                <input
                                    type="date"
                                    value={relativeDob}
                                    onChange={(e) =>
                                        setRelativeDob(
                                            e.target.value
                                        )
                                    }
                                    className="border p-2 rounded w-full mb-2"
                                />
                                <div className="flex gap-3 mt-4">

                                    <button
                                        onClick={() => {

                                            if (
                                                !selectedMember ||
                                                !relativeName
                                            ) {
                                                return;
                                            }

                                            const newMember = {
                                                id: Date.now(),
                                                name: relativeName,
                                                gender: relativeGender,
                                                dob: relativeDob,
                                            };
                                            const selectedPerson =
                                                familyDataV2.persons.find(
                                                    (p: any) =>
                                                        p.id === selectedMember.id
                                                );

                                            let newRelationship;

                                            switch (quickAction) {

                                                case "Father":

                                                    newRelationship = {
                                                        from: relativeName,
                                                        relation: "Father Of",
                                                        to: selectedMember.name,
                                                        source: "manual",
                                                    };
                                                    break;

                                                case "Mother":

                                                    newRelationship = {
                                                        from: relativeName,
                                                        relation: "Mother Of",
                                                        to: selectedMember.name,
                                                        source: "manual",
                                                    };
                                                    break;

                                                case "Spouse":

                                                    newRelationship = {
                                                        from: selectedMember.name,
                                                        relation:
                                                            selectedMember.gender === "Male"
                                                                ? "Husband Of"
                                                                : "Wife Of",
                                                        to: relativeName,
                                                        source: "manual",
                                                    };
                                                    break;

                                                case "Child":

                                                    newRelationship = {
                                                        from: selectedMember.name,
                                                        relation:
                                                            selectedMember.gender === "Male"
                                                                ? "Father Of"
                                                                : "Mother Of",
                                                        to: relativeName,
                                                        source: "manual",
                                                    };
                                                    break;

                                                case "Brother":
                                                case "Sister": {

                                                    const parents = relationships.filter(
                                                        (r) =>
                                                            r.to === selectedMember.name &&
                                                            (
                                                                r.relation === "Father Of" ||
                                                                r.relation === "Mother Of"
                                                            )
                                                    );

                                                    const siblingRelationships = parents.map(
                                                        (parent) => ({
                                                            from: parent.from,
                                                            relation: parent.relation,
                                                            to: relativeName,
                                                            source: "inferred",
                                                        })
                                                    );

                                                    setMembers([
                                                        ...members,
                                                        newMember,
                                                    ]);

                                                    setFamilyDataV2((prev: any) => ({
                                                        ...prev,
                                                        persons: [
                                                            ...prev.persons,
                                                            newMember,
                                                        ],
                                                    }));
                                                    setFamilyDataV2((prev: any) => ({

                                                        ...prev,

                                                        parentLinks:
                                                            addSiblingLinks(
                                                                selectedMember.id,
                                                                newMember.id,
                                                                prev.parentLinks
                                                            ),

                                                    }));

                                                    setRelationships([
                                                        ...relationships,
                                                        ...siblingRelationships,
                                                    ]);

                                                    setRelativeName("");
                                                    setRelativeDob("");
                                                    setRelativeGender("Male");
                                                    setQuickAction("");

                                                    setToast(
                                                        `${quickAction} added successfully`
                                                    );

                                                    return;
                                                }



                                                default:
                                                    return;
                                            }

                                            setMembers([
                                                ...members,
                                                newMember,
                                            ]);
                                            setFamilyDataV2((prev: any) => ({
                                                ...prev,

                                                persons: [
                                                    ...prev.persons,
                                                    newMember,
                                                ],
                                            }));

                                            const existingParent = relationships.find(
                                                (r) =>
                                                    r.to === selectedMember.name &&
                                                    (
                                                        r.relation === "Father Of" ||
                                                        r.relation === "Mother Of"
                                                    )
                                            );
                                            let updatedRelationships = [
                                                ...relationships,
                                                newRelationship,
                                            ];
                                            if (
                                                existingParent &&
                                                (
                                                    quickAction === "Father" ||
                                                    quickAction === "Mother"
                                                )
                                            ) {

                                                updatedRelationships.push({
                                                    from: existingParent.from,
                                                    relation: "Husband Of",
                                                    to: relativeName,
                                                    source: "inferred",
                                                });

                                            }
                                            if (
                                                existingParent &&
                                                (
                                                    quickAction === "Father" ||
                                                    quickAction === "Mother"
                                                )
                                            ) {

                                                const existingParentPerson =
                                                    familyDataV2.persons.find(
                                                        (p: any) =>
                                                            p.name === existingParent.from
                                                    );

                                                if (existingParentPerson) {

                                                    setFamilyDataV2(
                                                        (prev: any) => ({
                                                            ...prev,

                                                            spouseLinks:
                                                                addSpouseLink(
                                                                    existingParentPerson.id,
                                                                    newMember.id,
                                                                    prev.spouseLinks
                                                                )
                                                        })
                                                    );

                                                }

                                            }
                                            if (
                                                (
                                                    quickAction === "Father" ||
                                                    quickAction === "Mother"
                                                ) &&
                                                selectedPerson
                                            ) {

                                                setFamilyDataV2(
                                                    (prev: any) => ({

                                                        ...prev,

                                                        parentLinks:
                                                            addParentLink(
                                                                selectedMember.id,
                                                                newMember.id,
                                                                prev.parentLinks
                                                            ),

                                                    })
                                                );

                                            }
                                            if (
                                                quickAction === "Child"
                                            ) {

                                                setFamilyDataV2(
                                                    (prev: any) => ({

                                                        ...prev,

                                                        parentLinks:
                                                            addParentLink(
                                                                newMember.id,
                                                                selectedMember.id,
                                                                prev.parentLinks
                                                            ),

                                                    })
                                                );

                                            }
                                            if (
                                                quickAction === "Spouse"
                                            ) {

                                                setFamilyDataV2(
                                                    (prev: any) => ({

                                                        ...prev,

                                                        spouseLinks:
                                                            addSpouseLink(
                                                                selectedMember.id,
                                                                newMember.id,
                                                                prev.spouseLinks
                                                            ),

                                                    })
                                                );

                                            }

                                            setRelationships(
                                                updatedRelationships
                                            );
                                            //setSelectedMember(
                                            //</div> newMember
                                            //);

                                            setRelativeName("");
                                            setRelativeDob("");
                                            setRelativeGender(
                                                "Male"
                                            );
                                            setQuickAction("");
                                            setToast(
                                                `${quickAction} added successfully`
                                            );





                                        }} className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded-lg shadow">
                                        Save
                                    </button>

                                    <button
                                        onClick={() => {

                                            setRelativeName("");
                                            setRelativeDob("");
                                            setRelativeGender("Male");
                                            setQuickAction("");

                                        }}
                                        className="flex-1 bg-gray-500 hover:bg-gray-600 text-white font-semibold px-4 py-2 rounded-lg shadow"
                                    >
                                        ❌ Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                    <p>
                        <strong>Name:</strong>{" "}
                        {selectedMember.name}
                    </p>

                    <p>
                        <strong>Gender:</strong>{" "}
                        {selectedMember.gender}
                    </p>

                    <p>
                        <strong>Date of Birth:</strong>{" "}
                        {selectedMember.dob}
                    </p>
                    {/* OLD ENGINE SPOUSE
                    {memberRelations.spouse && (
                        <div className="mt-3">
                            <strong>Spouse:</strong>{" "}
                            {memberRelations.spouse.from ===
                                selectedMember.name
                                ? memberRelations.spouse.to
                                : memberRelations.spouse.from}
                        </div>
                    )} */}
                    {v2Spouses.length > 0 && (

                        <div className="mt-3">

                            <strong>
                                Spouse:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2Spouses.map(
                                    (spouse: any) => (

                                        <li key={spouse.id}>
                                            {spouse.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>

                    )}
                    {/* OLD ENGINE CHILDREN
                    {memberRelations.children.length > 0 && (
                        <div className="mt-3">
                            <strong>Children:</strong>

                            <ul className="ml-4 list-disc">
                                {memberRelations.children.map(
                                    (child, index) => (
                                        <li key={index}>
                                            {child.to}
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                    )} */}
                    {v2Children.length > 0 && (

                        <div className="mt-3">

                            <strong>
                                Children:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2Children.map(
                                    (child: any) => (

                                        <li key={child.id}>
                                            {child.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>

                    )}
                    {/* OLD ENGINE PARENTS
                    {memberRelations.parents.length > 0 && (
                        <div className="mt-3">
                            <strong>Parents:</strong>

                            <ul className="ml-4 list-disc">
                                {memberRelations.parents.map(
                                    (parent, index) => (
                                        <li key={index}>
                                            {parent.from}
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                    )} */}
                    {v2Parents.length > 0 && (
                        <div className="mt-3">

                            <strong>
                                Parents:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2Parents.map(
                                    (parent: any) => (

                                        <li key={parent.id}>
                                            {parent.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>
                    )}
                    {/* OLD ENGINE SIBLINGS 
                    {memberRelations.siblings.length > 0 && (
                        <div className="mt-3">
                            <strong>Siblings:</strong>

                            <ul className="ml-4 list-disc">
                                {memberRelations.siblings.map(
                                    (sibling, index) => (
                                        <li key={index}>
                                            {sibling.to}
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                    )} */}
                    {v2Siblings.length > 0 && (

                        <div className="mt-3">

                            <strong>
                                Siblings:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2Siblings.map(
                                    (sibling: any) => (

                                        <li key={sibling.id}>
                                            {sibling.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>

                    )}

                    {/* OLD ENGINE GRANDPARENTS
                    {memberRelations?.parents?.length > 0 && (
                        <div className="mt-3">
                            <strong>Grandparents:</strong>

                            <ul className="ml-4 list-disc">
                                {memberRelations.parents.flatMap(
                                    (parent) =>
                                        getParents(
                                            parent.from,
                                            relationships
                                        )
                                ).map((grandParent, index) => (
                                    <li key={index}>
                                        {grandParent.from}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )} */}
                    {v2GrandParents.length > 0 && (

                        <div className="mt-3">

                            <strong>
                                Grandparents:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2GrandParents.map(
                                    (grandParent: any) => (

                                        <li key={grandParent.id}>
                                            {grandParent.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>

                    )}

                    {/* OLD ENGINE UNCLES/AUNTS

                    {uncleAunts.length > 0 && (
                        <div className="mt-3">
                            <strong>
                                Uncles / Aunts:
                            </strong>

                            <ul className="ml-4 list-disc">
                                {uncleAunts.map(
                                    (relative, index) => (
                                        <li key={index}>
                                            {relative.name}
                                            {" ("}
                                            {relative.relation}
                                            {")"}
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                    )} */}
                    {v2Uncles.length > 0 && (

                        <div className="mt-3">

                            <strong>
                                Uncles:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2Uncles.map(
                                    (uncle: any) => (

                                        <li key={uncle.id}>
                                            {uncle.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>

                    )}
                    {v2Aunts.length > 0 && (

                        <div className="mt-3">

                            <strong>
                                Aunts:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2Aunts.map(
                                    (aunt: any) => (

                                        <li key={aunt.id}>
                                            {aunt.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>

                    )}

                    {/* OLD ENGINE COUSINS

                    {cousins.length > 0 && (
                        <div className="mt-3">
                            <strong>
                                Cousins:
                            </strong>

                            <ul className="ml-4 list-disc">
                                {cousins.map(
                                    (cousin, index) => (
                                        <li key={index}>
                                            {cousin}
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                    )} */}
                    {v2Cousins.length > 0 && (

                        <div className="mt-3">

                            <strong>
                                Cousins:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2Cousins.map(
                                    (cousin: any) => (

                                        <li key={cousin.id}>
                                            {cousin.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>

                    )}
                    {/* OLD ENGINE ANCESTORS
                    {ancestors.length > 0 && (
                        <div className="mt-3">
                            <strong>
                                Ancestors:
                            </strong>

                            <ul className="ml-4 list-disc">
                                {ancestors.map(
                                    (ancestor, index) => (
                                        <li key={index}>
                                            {ancestor}
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                    )} */}
                    {v2Ancestors.length > 0 && (

                        <div className="mt-3">

                            <strong>
                                Ancestors:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2Ancestors.map(
                                    (ancestor: any) => (

                                        <li key={ancestor.id}>
                                            {ancestor.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>

                    )}
                    {/* OLD ENGINE DESCENDANTS
                    {descendants.length > 0 && (
                        <div className="mt-3">
                            <strong>
                                Descendants:
                            </strong>

                            <ul className="ml-4 list-disc">
                                {descendants.map(
                                    (descendant, index) => (
                                        <li key={index}>
                                            {descendant}
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                    )} */}
                    {v2Descendants.length > 0 && (

                        <div className="mt-3">

                            <strong>
                                Descendants:
                            </strong>

                            <ul className="ml-4 list-disc">

                                {v2Descendants.map(
                                    (descendant: any) => (

                                        <li key={descendant.id}>
                                            {descendant.name}
                                        </li>

                                    )
                                )}

                            </ul>

                        </div>

                    )}
                </div>
            )}
        </div>
    );
}

