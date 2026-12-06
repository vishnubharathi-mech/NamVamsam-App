"use client";

import { useState } from "react";
import MemberCard from "./MemberCard";
type Member = {
    id: number;
    name: string;
    gender: string;
    dob: string;
    relationship: string;
};


export default function AddMemberForm({
    members,
    setMembers,
    relationships,
    setRelationships,
    setActiveTab,
    familyDataV2,
    setFamilyDataV2,
}: {
    members?: any[];
    setMembers: any;
    relationships: any[];
    setRelationships: any;
    setActiveTab?: any;
    familyDataV2: any;
    setFamilyDataV2: any;
}) {
    const [name, setName] = useState("");
    const [gender, setGender] = useState("");
    const [dob, setDob] = useState("");

    const [editingId, setEditingId] = useState<number | null>(null);
    return (
        <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md">
            <h2 className="text-2xl font-bold text-center mb-2">
                Who are you?
            </h2>

            <p className="text-center text-gray-500 mb-6">
                Start your family tree with your profile.
            </p>

            <input
                type="text"
                placeholder="Your Full Name"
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
                onChange={(e) => setGender(e.target.value)}
                className="w-full border p-2 mb-3 rounded"
            >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
            </select>



            <button
                onClick={() => {
                    if (name.trim() !== "") {

                        if (editingId) {
                            const updatedMembers =
                                (members || []).map((member) =>
                                    member.id === editingId
                                        ? {
                                            ...member,
                                            name,
                                            gender,
                                            dob,

                                        }
                                        : member
                                );

                            setMembers(updatedMembers);


                            setEditingId(null);
                        } else {
                            const newMember = {
                                id: Date.now(),
                                name,
                                gender,
                                dob
                            };

                            setMembers([
                                ...(members || []),
                                newMember,
                            ]);
                            setFamilyDataV2((prev: any) => ({
                                ...prev,
                                persons: [
                                    ...prev.persons,
                                    newMember,
                                ],
                            }));

                            setActiveTab?.("family");
                        }

                        setName("");
                        setGender("");
                        setDob("");

                    }
                }}
                className="w-full bg-green-600 text-white p-2 rounded hover:bg-green-700"
            >
                {editingId ? "Update Member" : "Create My Family"}
            </button>
            <div className="mt-4">
                <h3 className="font-bold mb-2">Family Members</h3>

                <ul>
                    {(members || []).map((member, index) => (
                        <MemberCard
                            key={member.id}
                            name={member.name}
                            gender={member.gender}
                            dob={member.dob}

                            onEdit={() => {
                                setEditingId(member.id);

                                setName(member.name);
                                setGender(member.gender);
                                setDob(member.dob);

                            }}
                            onDelete={() => {
                                const updatedMembers =
                                    (members || []).filter(
                                        (m) => m.id !== member.id
                                    );

                                const updatedRelationships =
                                    relationships.filter(
                                        (r) =>
                                            r.from !== member.name &&
                                            r.to !== member.name
                                    );

                                setMembers(updatedMembers);

                            }}
                        />
                    ))}
                </ul>
            </div>
        </div>
    );
}