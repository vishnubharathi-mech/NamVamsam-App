"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";

import {
    FamilyDataV2,
    Gender,
    Person,
    RelativeKind,
    SiblingType,
    SpouseStatus,
    SPOUSE_STATUSES,
    addRelative,
    updatePerson,
    deletePerson,
    removeParentLink,
    setPartnership,
    getParents,
    getChildren,
    getSiblings,
    getSiblingIds,
    getSiblingKind,
    getPartnerIds,
    getPartnerCandidates,
    getSpouseStatus,
    getGrandParents,
    getGrandChildren,
    getUncles,
    getAunts,
    getCousins,
    getAncestors,
    getDescendants,
} from "../utils/genealogyEngineV2";

import {
    buildForest,
    relationLabel,
    FamilyNodeV2,
    FamilyUnit,
} from "../utils/genealogyTreeV2";

import DeleteDialog from "./DeleteDialog";

// ---------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------

function PersonCard({
    person,
    selectedId,
    onSelect,
    children,
}: {
    person: Person;
    selectedId: string | null;
    onSelect: (id: string) => void;
    children?: ReactNode;
}) {
    const isSelected = person.id === selectedId;

    return (
        <div
            data-person-id={person.id}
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
            {children}
        </div>
    );
}

function PartnerLine({
    unit,
    onSelect,
}: {
    unit: FamilyUnit;
    onSelect: (id: string) => void;
}) {
    if (!unit.partner) return null;
    const partner = unit.partner;
    return (
        <div
            data-partner-id={partner.id}
            onClick={(e) => {
                e.stopPropagation();
                onSelect(partner.id);
            }}
            className="mt-1 border-t border-pink-200 pt-1 hover:underline"
        >
            <div className="text-pink-700 text-sm">{partner.name}</div>
            <div className="text-[10px] text-gray-500">
                {relationLabel(unit.relation)}
            </div>
        </div>
    );
}

function UnitChildren({
    unit,
    selectedId,
    onSelect,
}: {
    unit: FamilyUnit;
    selectedId: string | null;
    onSelect: (id: string) => void;
}) {
    return (
        <>
            {unit.childrenShownElsewhere && (
                <div className="text-[10px] text-gray-500 mt-1">
                    more children are shown in the partner&apos;s own family
                </div>
            )}
            {unit.children.length > 0 && (
                <ul>
                    {unit.children.map((child) => (
                        <TreeBranch
                            key={child.person.id}
                            node={child}
                            selectedId={selectedId}
                            onSelect={onSelect}
                        />
                    ))}
                </ul>
            )}
        </>
    );
}

function TreeBranch({
    node,
    selectedId,
    onSelect,
}: {
    node: FamilyNodeV2;
    selectedId: string | null;
    onSelect: (id: string) => void;
}) {
    const single = node.units.length <= 1;
    const only = node.units[0];

    return (
        <li>
            <PersonCard
                person={node.person}
                selectedId={selectedId}
                onSelect={onSelect}
            >
                {single && only && <PartnerLine unit={only} onSelect={onSelect} />}
            </PersonCard>

            {single && only && (
                <UnitChildren unit={only} selectedId={selectedId} onSelect={onSelect} />
            )}

            {!single && (
                <ul>
                    {node.units.map((unit, index) => (
                        <li key={(unit.partner?.id ?? "none") + index}>
                            <div
                                data-partner-id={unit.partner?.id ?? ""}
                                onClick={() => unit.partner && onSelect(unit.partner.id)}
                                className={`inline-block min-w-[120px] border rounded-lg px-3 py-2 text-sm ${unit.partner
                                        ? "bg-pink-50 border-pink-300 cursor-pointer hover:shadow"
                                        : "bg-gray-50 border-dashed border-gray-400"
                                    }`}
                            >
                                <div className="font-semibold text-pink-700">
                                    {unit.partner ? unit.partner.name : "—"}
                                </div>
                                <div className="text-[10px] text-gray-500">
                                    {relationLabel(unit.relation)}
                                </div>
                            </div>
                            <UnitChildren
                                unit={unit}
                                selectedId={selectedId}
                                onSelect={onSelect}
                            />
                        </li>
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
    suffix,
    extra,
}: {
    title: string;
    people: Person[];
    onSelect: (id: string) => void;
    suffix?: (p: Person) => string;
    extra?: (p: Person) => ReactNode;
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
                        {suffix && (
                            <span className="text-xs text-gray-500"> {suffix(p)}</span>
                        )}
                        {extra && <span className="ml-2">{extra(p)}</span>}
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
    { kind: "Spouse", label: "❤️ Spouse / Partner", color: "bg-green-500" },
    { kind: "Child", label: "👶 Child", color: "bg-purple-500" },
    { kind: "Brother", label: "👦 Brother", color: "bg-orange-500" },
    { kind: "Sister", label: "👧 Sister", color: "bg-indigo-500" },
];

const STATUS_LABEL: Record<SpouseStatus, string> = {
    married: "Married",
    partner: "Partners (not married)",
    divorced: "Divorced",
    separated: "Separated",
    widowed: "Widowed",
};

export default function FamilyTree({ data, setData }: Props) {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [modal, setModal] = useState<ModalState>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [scale, setScale] = useState(1);

    // form fields
    const [name, setName] = useState("");
    const [gender, setGender] = useState<Gender>("Male");
    const [dob, setDob] = useState("");
    const [otherParent, setOtherParent] = useState(""); // "" = not chosen yet
    const [siblingType, setSiblingType] = useState<SiblingType>("full");
    const [spouseStatus, setSpouseStatus] = useState<SpouseStatus>("married");
    const [partnership, setPartnershipChoice] = useState<"none" | SpouseStatus>(
        "none"
    );
    const [alsoIds, setAlsoIds] = useState<string[]>([]);
    const [modalError, setModalError] = useState("");

    const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(
        null
    );

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 5000);
        return () => clearTimeout(timer);
    }, [toast]);

    const forest = useMemo(() => buildForest(data), [data]);

    const { persons, parentLinks, spouseLinks } = data;

    // the person whose details are shown
    const selected: Person | undefined =
        persons.find((p) => p.id === selectedId) ??
        (persons.length === 1 ? persons[0] : undefined);

    // keep the selected card visible (important on phones)
    const selectedKey = selected?.id ?? null;
    useEffect(() => {
        if (!selectedKey) return;
        const el = Array.from(
            document.querySelectorAll<HTMLElement>("[data-person-id]")
        ).find((e) => e.getAttribute("data-person-id") === selectedKey);
        el?.scrollIntoView?.({ behavior: "smooth", inline: "center", block: "nearest" });
    }, [selectedKey]);

    // -----------------------------------------------------------------
    // modal helpers
    // -----------------------------------------------------------------

    function closeModal() {
        setModal(null);
        setName("");
        setDob("");
        setModalError("");
        setOtherParent("");
        setSiblingType("full");
        setSpouseStatus("married");
        setPartnershipChoice("none");
        setAlsoIds([]);
    }

    function openAdd(kind: RelativeKind) {
        if (!selected) return;
        closeModal();

        let g: Gender = "Male";
        if (kind === "Mother" || kind === "Sister") g = "Female";
        if (kind === "Spouse") g = selected.gender === "Male" ? "Female" : "Male";
        setGender(g);

        setModal({ mode: "add", kind });
    }

    function openEdit() {
        if (!selected) return;
        closeModal();
        setName(selected.placeholder ? "" : selected.name);
        setGender(selected.gender);
        setDob(selected.dob);
        setModal({ mode: "edit" });
    }

    function toggleAlso(id: string) {
        setAlsoIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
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

        if (modal.kind === "Child") {
            const candidates = getPartnerCandidates(data, selected.id);
            if (candidates.length > 0 && otherParent === "") {
                setModalError(
                    "Please choose the other parent, or pick \"Not recorded\"."
                );
                return;
            }
        }

        const res = addRelative(
            data,
            selected.id,
            modal.kind,
            { name, gender, dob },
            {
                otherParentId:
                    modal.kind === "Child" && otherParent !== "" && otherParent !== "none"
                        ? otherParent
                        : null,
                siblingType,
                spouseStatus,
                parentsPartnership: partnership,
                alsoParentOfIds: alsoIds,
            }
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

    function handleDeleteConfirmed(keepAsUnknown: boolean) {
        if (!deleteId) return;
        const res = deletePerson(data, deleteId, { keepAsUnknown });
        setData(res.data);
        setDeleteId(null);
        if (deleteId === selected?.id && !keepAsUnknown) setSelectedId(null);
        setToast({ text: res.message, ok: res.ok });
    }

    function applyResult(res: { data: FamilyDataV2; ok: boolean; message: string }) {
        if (res.ok) setData(res.data);
        setToast({ text: res.message, ok: res.ok });
    }

    // -----------------------------------------------------------------
    // calculated relatives for the selected person
    // -----------------------------------------------------------------

    const parents = selected ? getParents(selected.id, parentLinks, persons) : [];
    const partnerIds = selected
        ? getPartnerIds(selected.id, parentLinks, spouseLinks)
        : [];
    const partners = partnerIds
        .map((id) => persons.find((p) => p.id === id))
        .filter((p): p is Person => p !== undefined);

    const isAdd = modal?.mode === "add";
    const kind = modal?.mode === "add" ? modal.kind : null;
    const lockedGender =
        kind === "Father" || kind === "Mother" || kind === "Brother" || kind === "Sister";

    // brothers/sisters who could ALSO get the new parent (never automatic)
    const role: Gender | null =
        kind === "Father" ? "Male" : kind === "Mother" ? "Female" : null;
    const alsoCandidates: Person[] =
        selected && role
            ? getSiblingIds(selected.id, parentLinks)
                .map((id) => persons.find((p) => p.id === id))
                .filter((p): p is Person => p !== undefined)
                .filter(
                    (p) =>
                        !getParents(p.id, parentLinks, persons).some(
                            (x) => x.gender === role
                        )
                )
            : [];
    const otherParentsOfSelected = role
        ? parents.filter((p) => p.gender !== role)
        : [];
    const childCandidates =
        selected && kind === "Child" ? getPartnerCandidates(data, selected.id) : [];

    return (
        <div className="mt-6 border rounded-xl p-4 md:p-8 bg-white shadow-lg overflow-auto w-full">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-2xl font-bold">Family Tree</h2>

                <div className="flex items-center gap-2">
                    <select
                        aria-label="Find a person"
                        value={selected?.id ?? ""}
                        onChange={(e) => setSelectedId(e.target.value || null)}
                        className="border rounded p-1 text-sm max-w-[160px]"
                    >
                        <option value="">🔎 Find a person</option>
                        {[...persons]
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                    </select>

                    <button
                        aria-label="Zoom out"
                        onClick={() => setScale((s) => Math.max(0.4, +(s - 0.2).toFixed(1)))}
                        className="border rounded px-3 py-1 font-bold"
                    >
                        −
                    </button>
                    <button
                        aria-label="Zoom in"
                        onClick={() => setScale((s) => Math.min(1.6, +(s + 0.2).toFixed(1)))}
                        className="border rounded px-3 py-1 font-bold"
                    >
                        +
                    </button>
                    <button
                        aria-label="Reset zoom"
                        onClick={() => setScale(1)}
                        className="border rounded px-2 py-1 text-sm"
                    >
                        100%
                    </button>
                </div>
            </div>

            <div className="overflow-auto pb-4 max-h-[75vh]">
                <div className="ftree" style={{ zoom: scale }}>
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

            {!selected && persons.length > 1 && (
                <p className="text-center text-gray-500 mt-4">
                    Tap any person in the tree (or use Find a person) to see details and
                    add relatives.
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
                            <span className="text-xs text-yellow-700"> (not named yet)</span>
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
                            onClick={() => setDeleteId(selected.id)}
                            className="bg-red-600 text-white px-3 py-1 rounded"
                        >
                            🗑 Delete
                        </button>
                    </div>

                    <RelativesList
                        title="Parents"
                        people={parents}
                        onSelect={setSelectedId}
                        extra={(p) => (
                            <button
                                aria-label={`Unlink parent ${p.name}`}
                                title="Remove only this parent link"
                                onClick={() =>
                                    applyResult(removeParentLink(data, selected.id, p.id))
                                }
                                className="text-xs text-red-600 hover:underline"
                            >
                                unlink
                            </button>
                        )}
                    />

                    {parents.length === 2 && (
                        <div className="mt-2 ml-4 text-sm">
                            {parents[0].name} &amp; {parents[1].name}:{" "}
                            <select
                                aria-label="Parents relationship"
                                value={getSpouseStatus(parents[0].id, parents[1].id, spouseLinks) ?? ""}
                                onChange={(e) =>
                                    applyResult(
                                        setPartnership(
                                            data,
                                            parents[0].id,
                                            parents[1].id,
                                            e.target.value === ""
                                                ? null
                                                : (e.target.value as SpouseStatus)
                                        )
                                    )
                                }
                                className="border rounded p-1"
                            >
                                <option value="">Not recorded as a couple</option>
                                {SPOUSE_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                        {STATUS_LABEL[s]}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <RelativesList
                        title="Spouses / Partners"
                        people={partners}
                        onSelect={setSelectedId}
                        extra={(p) => (
                            <select
                                aria-label={`Relationship with ${p.name}`}
                                value={getSpouseStatus(selected.id, p.id, spouseLinks) ?? ""}
                                onChange={(e) =>
                                    applyResult(
                                        setPartnership(
                                            data,
                                            selected.id,
                                            p.id,
                                            e.target.value === ""
                                                ? null
                                                : (e.target.value as SpouseStatus)
                                        )
                                    )
                                }
                                className="border rounded p-1 text-xs"
                            >
                                <option value="">Not recorded as a couple</option>
                                {SPOUSE_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                        {STATUS_LABEL[s]}
                                    </option>
                                ))}
                            </select>
                        )}
                    />

                    <RelativesList
                        title="Children"
                        people={getChildren(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                    />
                    <RelativesList
                        title="Brothers & Sisters"
                        people={getSiblings(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                        suffix={(p) => {
                            const k = getSiblingKind(selected.id, p.id, parentLinks);
                            return k === "half"
                                ? "(half)"
                                : k === "unconfirmed"
                                    ? "(full or half - not confirmed)"
                                    : "";
                        }}
                    />
                    <RelativesList
                        title="Grandparents"
                        people={getGrandParents(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                    />
                    <RelativesList
                        title="Grandchildren"
                        people={getGrandChildren(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                    />
                    <RelativesList
                        title="Uncles"
                        people={getUncles(selected.id, parentLinks, persons, spouseLinks)}
                        onSelect={setSelectedId}
                    />
                    <RelativesList
                        title="Aunts"
                        people={getAunts(selected.id, parentLinks, persons, spouseLinks)}
                        onSelect={setSelectedId}
                    />
                    <RelativesList
                        title="Cousins"
                        people={getCousins(selected.id, parentLinks, persons, spouseLinks)}
                        onSelect={setSelectedId}
                    />
                    <RelativesList
                        title="All Ancestors"
                        people={getAncestors(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                    />
                    <RelativesList
                        title="All Descendants"
                        people={getDescendants(selected.id, parentLinks, persons)}
                        onSelect={setSelectedId}
                    />
                </div>
            )}

            {deleteId && (
                <DeleteDialog
                    data={data}
                    personId={deleteId}
                    onConfirm={handleDeleteConfirmed}
                    onCancel={() => setDeleteId(null)}
                />
            )}

            {/* ---------------- Add / Edit popup ---------------- */}
            {modal && selected && (
                <div
                    className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto"
                    onClick={closeModal}
                >
                    <div
                        role="dialog"
                        aria-label="Add or edit person"
                        className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4 my-4"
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
                            placeholder={modal.mode === "add" ? `${modal.kind} Name` : "Name"}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="border p-2 rounded w-full mb-2"
                        />

                        <select
                            aria-label="Gender"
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

                        {/* Brother / Sister: full or half */}
                        {isAdd && (kind === "Brother" || kind === "Sister") && (
                            <>
                                <label className="block font-medium mb-1">Sibling type</label>
                                <select
                                    aria-label="Sibling type"
                                    value={siblingType}
                                    onChange={(e) => setSiblingType(e.target.value as SiblingType)}
                                    className="border p-2 rounded w-full mb-2"
                                >
                                    <option value="full">Full (same father and mother)</option>
                                    <option value="fatherOnly">Half (same father only)</option>
                                    <option value="motherOnly">Half (same mother only)</option>
                                </select>
                            </>
                        )}

                        {/* Spouse: married or partner */}
                        {isAdd && kind === "Spouse" && (
                            <>
                                <label className="block font-medium mb-1">Relationship</label>
                                <select
                                    aria-label="Relationship"
                                    value={spouseStatus}
                                    onChange={(e) => setSpouseStatus(e.target.value as SpouseStatus)}
                                    className="border p-2 rounded w-full mb-2"
                                >
                                    <option value="married">Married</option>
                                    <option value="partner">Partner (not married)</option>
                                    <option value="divorced">Divorced</option>
                                    <option value="separated">Separated</option>
                                    <option value="widowed">Widowed</option>
                                </select>
                            </>
                        )}

                        {/* Child: other parent must be chosen */}
                        {isAdd && kind === "Child" && childCandidates.length > 0 && (
                            <>
                                <label className="block font-medium mb-1">Other parent</label>
                                <select
                                    aria-label="Other parent"
                                    value={otherParent}
                                    onChange={(e) => setOtherParent(e.target.value)}
                                    className="border p-2 rounded w-full mb-2"
                                >
                                    <option value="">— Choose —</option>
                                    {childCandidates.map((c) => (
                                        <option key={c.person.id} value={c.person.id}>
                                            {c.label}
                                        </option>
                                    ))}
                                    <option value="none">Not recorded</option>
                                </select>
                            </>
                        )}

                        {/* Father / Mother: link with the other parent (optional) */}
                        {isAdd &&
                            role &&
                            otherParentsOfSelected.length > 0 && (
                                <>
                                    <label className="block font-medium mb-1">
                                        Relationship with {otherParentsOfSelected[0].name}
                                    </label>
                                    <select
                                        aria-label="Parents relationship choice"
                                        value={partnership}
                                        onChange={(e) =>
                                            setPartnershipChoice(e.target.value as "none" | SpouseStatus)
                                        }
                                        className="border p-2 rounded w-full mb-2"
                                    >
                                        <option value="none">Not recorded</option>
                                        <option value="married">Married</option>
                                        <option value="partner">Partners (not married)</option>
                                        <option value="divorced">Divorced</option>
                                        <option value="separated">Separated</option>
                                        <option value="widowed">Widowed</option>
                                    </select>
                                </>
                            )}

                        {/* Father / Mother: brothers and sisters are chosen, never automatic */}
                        {isAdd && role && alsoCandidates.length > 0 && (
                            <div className="mb-2">
                                <div className="font-medium mb-1">
                                    Also the {kind?.toLowerCase()} of:
                                </div>
                                {alsoCandidates.map((s) => (
                                    <label key={s.id} className="flex gap-2 items-center text-sm">
                                        <input
                                            type="checkbox"
                                            checked={alsoIds.includes(s.id)}
                                            onChange={() => toggleAlso(s.id)}
                                        />
                                        {s.name}
                                    </label>
                                ))}
                                <p className="text-xs text-gray-500">
                                    Leave unticked if they are half brothers/sisters.
                                </p>
                            </div>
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
