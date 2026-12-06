type RelationshipCardProps = {
  from: string;
  relation: string;
  to: string;
  onDelete: () => void;
};

export default function RelationshipCard({
  from,
  relation,
  to,
  onDelete,
}: RelationshipCardProps) {
  return (
    <div className="border rounded-lg p-3 mb-2 bg-gray-50 shadow-sm">
      <div className="font-semibold">
        {from}
      </div>

      <div className="text-purple-700 font-medium">
        ↓ {relation} ↓
      </div>

      <div className="font-semibold">
        {to}
      </div>

      <button
        onClick={onDelete}
        className="mt-2 bg-red-500 text-white px-3 py-1 rounded"
      >
        Delete
      </button>
    </div>
  );
}
