type MemberCardProps = {
    name: string;
    gender: string;
    dob: string;
    placeholder?: boolean;
    onDelete: () => void;
    onEdit: () => void;
};

export default function MemberCard({
    name,
    gender,
    dob,
    placeholder,
    onDelete,
    onEdit,
}: MemberCardProps) {
    return (
        <div
            className={`border rounded-lg p-4 mb-3 shadow-sm ${placeholder
                    ? "border-dashed bg-yellow-50"
                    : "bg-gray-50"
                }`}
        >
            <h3 className="text-lg font-bold text-blue-900">
                {name}
            </h3>

            {placeholder && (
                <p className="text-xs text-yellow-700">
                    Not named yet - tap Edit to add details
                </p>
            )}

            <p>Gender: {gender}</p>
            <p>Date of Birth: {dob || "-"}</p>

            <div className="mt-2 flex gap-2">
                <button
                    onClick={onEdit}
                    className="bg-blue-500 text-white px-3 py-1 rounded"
                >
                    Edit
                </button>

                <button
                    onClick={onDelete}
                    className="bg-red-500 text-white px-3 py-1 rounded"
                >
                    Delete
                </button>
            </div>
        </div>
    );
}
