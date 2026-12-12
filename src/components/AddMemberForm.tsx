"use client";

import { useState } from "react";
import MemberCard from "./MemberCard";
import DeleteDialog from "./DeleteDialog";
import {
    FamilyDataV2,
    Gender,
    addPerson,
    updatePerson,
    deletePerson,
} from "../utils/genealogyEngineV2";

type Props = {
    data: FamilyDataV2;
    setData: (data: FamilyDataV2) => void;
    setActiveTab?: (tab: string) => void;
};

export default function AddMemberForm({
    data,
    setData,
    setActiveTab,
}: Props) {
    const [name, setName] = useState("");
    const [gender, setGender] = useState<"" | Gender>("");
    const [dob, setDob] = useState("");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [error, setError] = useState("");

    const isFirst = data.persons.length === 0;

    function resetForm() {
        setName("");
        setGender("");
        setDob("");
        setEditingId(null);
        setError("");
    }

    function handleSave() {
        if (!name.trim()) {
            setError("Please enter a name.");
            return;
        }
        if (!gender) {
            setError("Please select a gender.");
            return;
        }

        if (editingId) {
            const res = updatePerson(data, editingId, { name, gender, dob });
            if (!res.ok) {
                setError(res.message);
                return;
            }
            setData(res.data);
            resetForm();
            return;
        }

        const res = addPerson(data, { name, gender, dob });
        if (!res.ok) {
            setError(res.message);
            return;
        }
        setData(res.data);
        resetForm();
        setActiveTab?.("family");
    }

    function handleDeleteConfirmed(keepAsUnknown: boolean) {
        if (!deleteId) return;
        const res = deletePerson(data, deleteId, { keepAsUnknown });
        if (!res.ok) {
            setError(res.message);
            setDeleteId(null);
            return;
        }
        setData(res.data);
        if (editingId === deleteId) resetForm();
        setDeleteId(null);
    }

    return (
        <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md">
            <h2 className="text-2xl font-bold text-center mb-2">
                {isFirst ? "Who are you?" : "Add or Edit Person"}
            </h2>

            <p className="text-center text-gray-500 mb-6">
                {isFirst
                    ? "Start your family tree with your profile."
                    : "Advanced tools: add a separate person or edit anyone."}
            </p>

            <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border p-2 mb-3 rounded"
            />

            <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full border p-2 mb-3 rounded"
            />

            <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "" | Gender)}
                className="w-full border p-2 mb-3 rounded"
            >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
            </select>

            {error && (
                <p className="text-red-600 text-sm mb-3">{error}</p>
            )}

            <div className="flex gap-2">
                <button
                    onClick={handleSave}
                    className="flex-1 bg-green-600 text-white p-2 rounded hover:bg-green-700"
                >
                    {editingId
                        ? "Update Member"
                        : isFirst
                            ? "Create My Family"
                            : "Add Person"}
                </button>

                {editingId && (
                    <button
                        onClick={resetForm}
                        className="bg-gray-500 text-white px-4 rounded hover:bg-gray-600"
                    >
                        Cancel
                    </button>
                )}
            </div>

            {data.persons.length > 0 && (
                <div className="mt-6">
                    <h3 className="font-bold mb-2">Family Members</h3>

                    <ul>
                        {data.persons.map((member) => (
                            <MemberCard
                                key={member.id}
                                name={member.name}
                                gender={member.gender}
                                dob={member.dob}
                                placeholder={member.placeholder}
                                onEdit={() => {
                                    setEditingId(member.id);
                                    setName(member.placeholder ? "" : member.name);
                                    setGender(member.gender);
                                    setDob(member.dob);
                                    setError("");
                                }}
                                onDelete={() => setDeleteId(member.id)}
                            />
                        ))}
                    </ul>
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
        </div>
    );
}
