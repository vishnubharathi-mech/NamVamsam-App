"use client";

import { useState } from "react";
import { FamilyDataV2, getDeletionImpact } from "../utils/genealogyEngineV2";

type Props = {
    data: FamilyDataV2;
    personId: string;
    /** keepAsUnknown = true  -> keep an "unknown" stand-in so nobody loses a link */
    onConfirm: (keepAsUnknown: boolean) => void;
    onCancel: () => void;
};

const names = (people: { name: string }[]) =>
    people.map((p) => p.name).join(", ");

export default function DeleteDialog({
    data,
    personId,
    onConfirm,
    onCancel,
}: Props) {
    const impact = getDeletionImpact(data, personId);
    const [keep, setKeep] = useState(true);

    if (!impact) return null;

    const hasChildren = impact.children.length > 0;

    return (
        <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70]"
            onClick={onCancel}
        >
            <div
                role="dialog"
                aria-label="Delete person"
                className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4"
                onClick={(e) => e.stopPropagation()}
            >
                <h4 className="text-xl font-bold mb-3">
                    Delete {impact.person.name}?
                </h4>

                {impact.spouses.length > 0 && (
                    <p className="text-sm text-gray-700 mb-1">
                        Couple link will be removed: {names(impact.spouses)}
                    </p>
                )}

                {hasChildren && (
                    <>
                        <p className="text-sm text-gray-700 mb-3">
                            Children: <strong>{names(impact.children)}</strong>
                        </p>

                        <label className="flex gap-2 items-start mb-2 cursor-pointer">
                            <input
                                type="radio"
                                name="delete-mode"
                                checked={keep}
                                onChange={() => setKeep(true)}
                                className="mt-1"
                            />
                            <span className="text-sm">
                                <strong>Keep the family connected</strong> (recommended)
                                <br />
                                Remove the name and details, but keep an &quot;unknown&quot;
                                parent so children, brothers/sisters and couples stay linked.
                            </span>
                        </label>

                        <label className="flex gap-2 items-start mb-3 cursor-pointer">
                            <input
                                type="radio"
                                name="delete-mode"
                                checked={!keep}
                                onChange={() => setKeep(false)}
                                className="mt-1"
                            />
                            <span className="text-sm">
                                <strong>Delete completely</strong>
                                <br />
                                The children stay, but this parent link is gone.
                                {impact.disconnectedSiblings.length > 0 && (
                                    <span className="text-red-600">
                                        {" "}
                                        These will stop being connected as brothers/sisters:{" "}
                                        {names(impact.disconnectedSiblings)}.
                                    </span>
                                )}
                            </span>
                        </label>
                    </>
                )}

                {!hasChildren && (
                    <p className="text-sm text-gray-700 mb-3">
                        This person has no children recorded. Their links will be removed.
                    </p>
                )}

                <div className="flex gap-3">
                    <button
                        onClick={() => onConfirm(hasChildren && keep)}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-lg"
                    >
                        Delete
                    </button>
                    <button
                        onClick={onCancel}
                        className="flex-1 bg-gray-500 hover:bg-gray-600 text-white font-semibold px-4 py-2 rounded-lg"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}
