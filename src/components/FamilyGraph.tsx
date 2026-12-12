"use client";

import { useMemo } from "react";
import dagre from "dagre";

import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    ReactFlowProvider,
    useReactFlow,
    Node,
    Edge,
} from "reactflow";

import "reactflow/dist/style.css";

import {
    FamilyDataV2,
    SpouseStatus,
    getParentIds,
    getSpouseStatus,
} from "../utils/genealogyEngineV2";

const PERSON_W = 190;
const PERSON_H = 70;
const UNION_SIZE = 40;

type Props = {
    data: FamilyDataV2;
};

const STATUS_ICON: Record<SpouseStatus, string> = {
    married: "❤️",
    partner: "🤝",
    divorced: "💔",
    separated: "↔",
    widowed: "🕊",
};

function unionNode(id: string, icon: string): Node {
    return {
        id,
        position: { x: 0, y: 0 },
        data: { label: icon },
        style: {
            width: UNION_SIZE,
            height: UNION_SIZE,
            borderRadius: "50%",
            fontSize: "16px",
            padding: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "1px solid #ccc",
            background: "#fff",
        },
    };
}

function buildGraph(data: FamilyDataV2): { nodes: Node[]; edges: Edge[] } {
    const { persons, parentLinks, spouseLinks } = data;
    const exists = new Set(persons.map((p) => p.id));

    const nodes: Node[] = [];
    const edges: Edge[] = [];

    persons.forEach((person) => {
        const bg =
            person.gender === "Male"
                ? "#dbeafe"
                : person.gender === "Female"
                    ? "#fce7f3"
                    : "#f3f4f6";

        nodes.push({
            id: `p-${person.id}`,
            position: { x: 0, y: 0 },
            data: {
                label: (
                    <div style={{ padding: "6px", textAlign: "center" }}>
                        <div style={{ fontWeight: "bold" }}>{person.name}</div>
                        {person.dob && (
                            <div style={{ fontSize: "11px", color: "#6b7280" }}>
                                b. {person.dob}
                            </div>
                        )}
                    </div>
                ),
            },
            style: {
                width: PERSON_W,
                background: bg,
                border: person.placeholder
                    ? "2px dashed #ca8a04"
                    : "1px solid #94a3b8",
                borderRadius: 12,
            },
        });
    });

    // ONE small node per set of parents (the "parental unit").
    // It shows the couple's status only when someone recorded one.
    const unionKeys = new Set<string>();
    const edgeIds = new Set<string>();
    const addEdge = (source: string, target: string) => {
        const id = `e-${source}-${target}`;
        if (edgeIds.has(id)) return;
        edgeIds.add(id);
        edges.push({ id, source, target, type: "smoothstep" });
    };

    persons.forEach((child) => {
        const parentIds = getParentIds(child.id, parentLinks).filter((id) =>
            exists.has(id)
        );
        if (parentIds.length === 0) return;

        if (parentIds.length === 1) {
            addEdge(`p-${parentIds[0]}`, `p-${child.id}`);
            return;
        }

        const key = [...parentIds].sort().join("&");
        const uid = `u-${key}`;
        if (!unionKeys.has(key)) {
            unionKeys.add(key);
            const status =
                parentIds.length === 2
                    ? getSpouseStatus(parentIds[0], parentIds[1], spouseLinks)
                    : null;
            nodes.push(unionNode(uid, status ? STATUS_ICON[status] : "•"));
            parentIds.forEach((pid) => addEdge(`p-${pid}`, uid));
        }
        addEdge(uid, `p-${child.id}`);
    });

    // couples without shared children
    spouseLinks.forEach((s, index) => {
        if (!exists.has(s.person1Id) || !exists.has(s.person2Id)) return;
        const key = [s.person1Id, s.person2Id].sort().join("&");
        if (unionKeys.has(key)) return;
        const mid = `m-${index}`;
        nodes.push(unionNode(mid, STATUS_ICON[s.status]));
        addEdge(`p-${s.person1Id}`, mid);
        addEdge(`p-${s.person2Id}`, mid);
    });

    // layout (a NEW graph every time, so deleted people never linger)
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: "TB", nodesep: 40, ranksep: 70 });

    const isPerson = (id: string) => id.startsWith("p-");
    nodes.forEach((n) => {
        g.setNode(n.id, {
            width: isPerson(n.id) ? PERSON_W : UNION_SIZE,
            height: isPerson(n.id) ? PERSON_H : UNION_SIZE,
        });
    });
    edges.forEach((e) => g.setEdge(e.source, e.target));

    dagre.layout(g);

    const laidOut = nodes.map((n) => {
        const pos = g.node(n.id);
        const w = isPerson(n.id) ? PERSON_W : UNION_SIZE;
        const h = isPerson(n.id) ? PERSON_H : UNION_SIZE;
        return { ...n, position: { x: pos.x - w / 2, y: pos.y - h / 2 } };
    });

    return { nodes: laidOut, edges };
}

function GraphInner({ data }: Props) {
    const { nodes, edges } = useMemo(() => buildGraph(data), [data]);
    const { fitView } = useReactFlow();

    if (data.persons.length === 0) {
        return (
            <div className="text-center text-gray-500 p-6">
                No family members yet.
            </div>
        );
    }

    const sorted = [...data.persons].sort((a, b) => a.name.localeCompare(b.name));

    return (
        <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
                <select
                    aria-label="Jump to person"
                    defaultValue=""
                    onChange={(e) => {
                        if (!e.target.value) return;
                        fitView({
                            nodes: [{ id: `p-${e.target.value}` }],
                            duration: 400,
                            maxZoom: 1.2,
                            padding: 0.6,
                        });
                    }}
                    className="border rounded p-2 text-sm bg-white"
                >
                    <option value="">🔎 Jump to person</option>
                    {sorted.map((p) => (
                        <option key={p.id} value={p.id}>
                            {p.name}
                        </option>
                    ))}
                </select>

                <button
                    onClick={() => fitView({ duration: 400, padding: 0.2 })}
                    className="border rounded px-3 py-2 text-sm bg-white"
                >
                    Fit all
                </button>

                <span className="text-xs text-gray-500">
                    Drag to move, pinch or use + / − to zoom.
                </span>
            </div>

            <div className="w-full h-[70vh] min-h-[360px] border rounded-xl bg-white">
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    fitView
                    fitViewOptions={{ padding: 0.2 }}
                    minZoom={0.1}
                    maxZoom={2}
                    nodesDraggable={false}
                    nodesConnectable={false}
                    zoomOnPinch
                    zoomOnDoubleClick
                    panOnDrag
                >
                    <Background />
                    <Controls showInteractive={false} />
                    <MiniMap pannable zoomable className="!hidden sm:!block" />
                </ReactFlow>
            </div>
        </div>
    );
}

export default function FamilyGraph({ data }: Props) {
    return (
        <ReactFlowProvider>
            <GraphInner data={data} />
        </ReactFlowProvider>
    );
}
