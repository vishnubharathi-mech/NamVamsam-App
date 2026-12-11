"use client";

import { useEffect, useMemo, useState } from "react";

import {
    FamilyDataV2,
    Gender,
    Person,
    RelativeKind,
    addRelative,
    updatePerson,
    deletePerson,
    getParents,
    getChildren,
    getSpouses,
    getSiblings,
    getGrandParents,
    getGrandChildren,
    getUncles,
    getAunts,
    getCousins,
    getAncestors,
    getDescendants,
    isHalfSibling,
} from "../utils/genealogyEngineV2";

import { buildForest, FamilyNodeV2 } from "../utils/genealogyTreeV2";

// ---------------------------------------------------------------------
// One branch of the tree
// ---------------------------------------------------------------------

function TreeBranch({
    node,
    selectedId,
    onSelect,
}: {
    node: FamilyNodeV2;
    selectedId: string | null;
    onSelect: (id: string) => void;
}) {
    const { person } = node;
    const isSelected = person.id === selectedId;

    return (
        <li>
            <div
                onClick={() => onSelect(person.id)}
                className={`inline-block min-w-[140px] border-2 rounded-xl px-4 py-3 shadow-md hover:shadow-lg transition cursor-pointer ${person.placeholder
                        ? "border-dashed border-yellow-500 bg-yellow-50"
                        : "bg-gradient-to-b from-blue-50 to-blue-100"
                    } ${isSelected
                        ? "border-green-600 ring-2 ring-green-300"
                        : person.placeholder
                            ? ""
                            : "border-blue-300"
                    }`}
            >
                <div className="font-bold">{person.name}</div>

                {person.dob && (
                    <div className="text-xs text-gray-500">b. {person.dob}</div>
                )}

                {node.spouses.map((spouse) => (
                    <div
                        key={spouse.id}
                        onClick={(e) => {
                            e.stopPropagation();
                            onSelect(spouse.id);
                        }}
                        className="text-pink-600 text-sm hover:underline"
                    >
                        ❤️ {spouse.name}
                    </div>
                ))}

                {node.childrenShownElsewhere && (
                    <div className="text-[10px] text-gray-500 mt-1">
                        more children shown under the spouse&apos;s family
                    </div>
                )}
            </div>

            {node.children.length > 0 && (
                <ul>
                    {node.children.map((child) => (
                        <TreeBranch
                            key={child.person.id}
                            node={child}
                            selectedId={selectedId}
                            onSelect={onSelect}
                        />
                    ))}
                </ul>
            )}
        </li>
    );
}

// ---------------------------------------------------------------------
// A small list of relatives (names are clickable)
// ---------------------------------------------------------------------

function RelativesList({
    title,
    people,
    onSelect,
    halfOf,
    data,
}: {
    title: string;
    people: Person[];
    onSelect: (id: string) => void;
    halfOf?: string;
    data: FamilyDataV2;
}) {
    if (people.length === 0) return null;

    return (
        <div className="mt-3">
            <strong>{title}:</strong>
            <ul className="ml-4 list-disc">
                {people.map((p) => (
                    <li key={p.id}>
                        <button
                            onClick={() => onSelect(p.id)}
                            className="text-blue-700 hover:underline text-left"
                        >
                            {p.name}
                        </button>
                        {halfOf && isHalfSibling(halfOf, p.id, data.parentLinks) && (
                            <span className="text-xs text-gray-500"> (half)</span>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ---------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------

type Props = {
    data: FamilyDataV2;
    setData: (data: FamilyDataV2) => void;
};

type ModalState =
    | { mode: "add"; kind: RelativeKind }
    | { mode: "edit" }
    | null;

const ADD_BUTTONS: { kind: RelativeKind; label: string; color: string }[] = [
    { kind: "Father", label: "➕ Father", color: "bg-blue-500" },
    { kind: "Mother", label: "➕ Mother", color: "bg-pink-500" },
    { kind: "Spouse", label: "❤️ Spouse", color: "bg-green-500" },
    { kind: "Child", label: "👶 Child", color: "bg-purple-500" },
    { kind: "Brother", label: "👦 Brother", color: "bg-orange-500" },
    { kind: "Sister", label: "👧 Sister", color: "bg-indigo-500" },
];

export default function FamilyTree({ data, setData }: Props) {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [modal, setModal] = useState<ModalState>(null);

    const [name, setName] = useState("");
    const [gender, setGender] = useState<Gender>("Male");
    const [dob, setDob] = useState("");
    const [otherParentId, setOtherParentId] = useState("");
    const [modalError, setModalError] = useState("");

    const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(
        null
    );

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 4000);
        return () => clearTimeout(timer);
    }, [toast]);

    const forest = useMemo(() => buildForest(data), [data]);

    // the person whose details are shown
    const selected: Person | undefined =
        data.persons.find((p) => p.id === selectedId) ??
        (data.persons.length === 1 ? data.persons[0] : undefined);

    // -----------------------------------------------------------------
    // modal helpers
    // -----------------------------------------------------------------

    function closeModal() {
        setModal(null);
        setName("");
        setDob("");
        setModalError("");
        setOtherParentId("");
    }

    function openAdd(kind: RelativeKind) {
        if (!selected) return;

        setName("");
        setDob("");
        setModalError("");

        let g: Gender = "Male";
        if (kind === "Mother" || kind === "Sister") g = "Female";
        if (kind === "Spouse") g = selected.gender === "Male" ? "Female" : "Male";
        setGender(g);

        let autoOther = "";
        if (kind === "Child") {
            const current = data.spouseLinks.filter(
                (s) =>
                    s.status === "married" &&
                    (s.person1Id === selected.id || s.person2Id === selected.id)
            );
            if (current.length === 1) {
                autoOther =
                    current[0].person1Id === selected.id
                        ? current[0].person2Id
                        : current[0].person1Id;
            }
        }
        setOtherParentId(autoOther);

        setModal({ mode: "add", kind });
    }

    function openEdit() {
        if (!selected) return;
        setName(selected.placeholder ? "" : selected.name);
        setGender(selected.gender);
        setDob(selected.dob);
        setModalError("");
        setModal({ mode: "edit" });
    }

    function handleSave() {
        if (!selected || !modal) return;

        if (modal.mode === "edit") {
            const res = updatePerson(data, selected.id, { name, gender, dob });
            if (!res.ok) {
                setModalError(res.message);
                return;
            }
            setData(res.data);
            setSelectedId(selected.id);
            closeModal();
            setToast({ text: res.message, ok: true });
            return;
        }

        const res = addRelative(
            data,
            selected.id,
            modal.kind,
            { name, gender, dob },
            modal.kind === "Child"
                ? { otherParentId: otherParentId === "" ? null : otherParentId }
                : {}
        );

        if (!res.ok) {
            setModalError(res.message);
            return;
        }

        setData(res.data);
        setSelectedId(selected.id); // stay on the same person so you can keep adding
        closeModal();
        setToast({ text: res.message, ok: true });
    }

    function handleDelete() {
        if (!selected) return;
        const ok = window.confirm(
            `Delete ${selected.name}? Their relationships will be removed, but their children and relatives stay in the tree.`
        );
        if (!ok) return;
        const res = deletePerson(data, selected.id);
        setData(res.data);
        setSelectedId(null);
        setToast({ text: res.message, ok: res.ok });
    }

    // -----------------------------------------------------------------
    // calculated relatives for the selected person
    // -----------------------------------------------------------------

    const { persons, parentLinks, spouseLinks } = data;

    const spouses = selected ? getSpouses(selected.id, spouseLinks, persons) : [];

    const isAdd = modal?.mode === "add";
    const lockedGender =
        modal?.mode === "add" &&
        (modal.kind === "Father" ||
            modal.kind === "Mother" ||
            modal.kind === "Brother" ||
            modal.kind === "Sister");

    return (
        <div className="mt-6 border rounded-xl p-4 md:p-8 bg-white shadow-lg overflow-auto w-full">
            <h2 className="text-2xl font-bold mb-6">Family Tree</h2>

            <div className="overflow-x-auto pb-4">
                <div className="ftree">
                    {forest.map((root) => (
                        <ul key={root.person.id}>
                            <TreeBranch
                                node={root}
                                selectedId={selected?.id ?? null}
                                onSelect={setSelectedId}
                            />
                        </ul>
                    ))}
                </div>
            </div>

            {!selected && data.persons.length > 1 && (
                <p className="text-center text-gray-500 mt-4">
                    Tap any person in the tree to see their details and add relatives.
                </p>
            )}

            {toast && (
                <div
                    className={`fixed top-5 left-1/2 -translate-x-1/2 max-w-[90vw] text-white px-5 py-3 rounded-lg shadow-lg z-[9999] font-semibold ${toast.ok ? "bg-green-600" : "bg-red-600"
                        }`}
                >
                    {toast.ok ? "✅ " : "⚠️ "}
                    {toast.text}
                </div>
            )}

            {selected && (
                <div className="mt-8 border rounded-xl p-6 bg-white shadow-lg">
                    <h3 className="text-xl font-bold mb-4">Member Details</h3>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
                        {ADD_BUTTONS.map((b) => (
                            <button
                                key={b.kind}
                                onClick={() => openAdd(b.kind)}
                                className={`${b.color} text-white p-2 rounded`}
                            >
                                {b.label}
                            </button>
                        ))}
                    </div>

                    <p>
                        <strong>Name:</strong> {selected.name}
                        {selected.placeholder && (
                            <span className="text-xs text-yellow-700">
                                {" "}
                                (not named yet)
                            </span>
                        )}
                    </p>
                    <p>
                        <strong>Gender:</strong> {selected.gender}
                    </p>
                    <p>
                        <strong>Date of Birth:</strong> {selected.dob || "-"}
                    </p>

                    <div className="flex gap-2 mt-3">
                        <button
                            onClick={openEdit}
                            className="bg-blue-600 text-white px-3 py-1 rounded"
                        >
                            ✏️ Edit
                        </button>
                        <button
                            onClick={handleDelete}
                            className="bg-red-600 text-white px-3 py-1 rounded"
                        >
                            🗑 Delete
                        </button>
                    </div>

                    <RelativesList
                        title="Parents"
                        people={getParents(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                        data={data}
                    />
                    <RelativesList
                        title="Spouse"
                        people={spouses}
                        onSelect={setSelectedId}
                        data={data}
                    />
                    <RelativesList
                        title="Children"
                        people={getChildren(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                        data={data}
                    />
                    <RelativesList
                        title="Brothers & Sisters"
                        people={getSiblings(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                        halfOf={selected.id}
                        data={data}
                    />
                    <RelativesList
                        title="Grandparents"
                        people={getGrandParents(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                        data={data}
                    />
                    <RelativesList
                        title="Grandchildren"
                        people={getGrandChildren(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                        data={data}
                    />
                    <RelativesList
                        title="Uncles"
                        people={getUncles(selected.id, parentLinks, persons, spouseLinks)}
                        onSelect={setSelectedId}
                        data={data}
                    />
                    <RelativesList
                        title="Aunts"
                        people={getAunts(selected.id, parentLinks, persons, spouseLinks)}
                        onSelect={setSelectedId}
                        data={data}
                    />
                    <RelativesList
                        title="Cousins"
                        people={getCousins(selected.id, parentLinks, persons, spouseLinks)}
                        onSelect={setSelectedId}
                        data={data}
                    />
                    <RelativesList
                        title="All Ancestors"
                        people={getAncestors(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                        data={data}
                    />
                    <RelativesList
                        title="All Descendants"
                        people={getDescendants(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                        data={data}
                    />
                </div>
            )}

            {/* ---------------- Add / Edit popup ---------------- */}
            {modal && selected && (
                <div
                    className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
                    onClick={closeModal}
                >
                    <div
                        className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="text-xl font-bold">
                                {modal.mode === "add"
                                    ? `Add ${modal.kind} of ${selected.name}`
                                    : `Edit ${selected.name}`}
                            </h4>
                            <button
                                onClick={closeModal}
                                className="text-gray-500 hover:text-red-500 text-2xl font-bold"
                            >
                                ✕
                            </button>
                        </div>

                        <input
                            type="text"
                            autoFocus
                            placeholder={
                                modal.mode === "add" ? `${modal.kind} Name` : "Name"
                            }
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="border p-2 rounded w-full mb-2"
                        />

                        <select
                            value={gender}
                            disabled={lockedGender}
                            onChange={(e) => setGender(e.target.value as Gender)}
                            className="border p-2 rounded w-full mb-2"
                        >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>

                        <label className="block font-medium mb-1">Date of Birth</label>
                        <input
                            type="date"
                            value={dob}
                            onChange={(e) => setDob(e.target.value)}
                            className="border p-2 rounded w-full mb-2"
                        />

                        {isAdd && modal.kind === "Child" && spouses.length > 0 && (
                            <>
                                <label className="block font-medium mb-1">
                                    Other parent
                                </label>
                                <select
                                    value={otherParentId}
                                    onChange={(e) => setOtherParentId(e.target.value)}
                                    className="border p-2 rounded w-full mb-2"
                                >
                                    <option value="">None / unknown</option>
                                    {spouses.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </>
                        )}

                        {modalError && (
                            <p className="text-red-600 text-sm mt-2">{modalError}</p>
                        )}

                        <div className="flex gap-3 mt-4">
                            <button
                                onClick={handleSave}
                                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded-lg shadow"
                            >
                                Save
                            </button>

                            <button
                                onClick={closeModal}
                                className="flex-1 bg-gray-500 hover:bg-gray-600 text-white font-semibold px-4 py-2 rounded-lg shadow"
                            >
                                ❌ Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
