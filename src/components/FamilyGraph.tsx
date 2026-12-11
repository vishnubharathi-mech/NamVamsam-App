"use client";

import { useMemo } from "react";
import dagre from "dagre";

import ReactFlow, {
    Background,
    Controls,
    Node,
    Edge,
} from "reactflow";

import "reactflow/dist/style.css";

import {
    FamilyDataV2,
    getParentIds,
} from "../utils/genealogyEngineV2";

const PERSON_W = 190;
const PERSON_H = 70;
const MARRIAGE_SIZE = 40;

type Props = {
    data: FamilyDataV2;
};

function buildGraph(data: FamilyDataV2): { nodes: Node[]; edges: Edge[] } {
    const { persons, parentLinks, spouseLinks } = data;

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

    // one small heart node per couple
    const marriageIdOf = new Map<number, string>();
    spouseLinks.forEach((s, index) => {
        const mid = `m-${index}`;
        marriageIdOf.set(index, mid);

        nodes.push({
            id: mid,
            position: { x: 0, y: 0 },
            data: { label: "❤️" },
            style: {
                width: MARRIAGE_SIZE,
                height: MARRIAGE_SIZE,
                borderRadius: "50%",
                fontSize: "16px",
                padding: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid #ccc",
            },
        });

        edges.push({
            id: `s1-${index}`,
            source: `p-${s.person1Id}`,
            target: mid,
        });
        edges.push({
            id: `s2-${index}`,
            source: `p-${s.person2Id}`,
            target: mid,
        });
    });

    // children hang from the couple (heart) when both parents are a couple,
    // otherwise directly from each parent
    persons.forEach((child) => {
        const parentIds = getParentIds(child.id, parentLinks);
        if (parentIds.length === 0) return;

        const covered = new Set<string>();

        spouseLinks.forEach((s, index) => {
            if (
                parentIds.includes(s.person1Id) &&
                parentIds.includes(s.person2Id) &&
                !covered.has(s.person1Id) &&
                !covered.has(s.person2Id)
            ) {
                covered.add(s.person1Id);
                covered.add(s.person2Id);
                edges.push({
                    id: `c-m${index}-${child.id}`,
                    source: marriageIdOf.get(index) as string,
                    target: `p-${child.id}`,
                });
            }
        });

        parentIds.forEach((pid) => {
            if (covered.has(pid)) return;
            edges.push({
                id: `c-${pid}-${child.id}`,
                source: `p-${pid}`,
                target: `p-${child.id}`,
            });
        });
    });

    // layout (a NEW graph every time, so deleted people never linger)
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: "TB", nodesep: 40, ranksep: 70 });

    nodes.forEach((n) => {
        const isMarriage = n.id.startsWith("m-");
        g.setNode(n.id, {
            width: isMarriage ? MARRIAGE_SIZE : PERSON_W,
            height: isMarriage ? MARRIAGE_SIZE : PERSON_H,
        });
    });
    edges.forEach((e) => g.setEdge(e.source, e.target));

    dagre.layout(g);

    const laidOut = nodes.map((n) => {
        const pos = g.node(n.id);
        const isMarriage = n.id.startsWith("m-");
        const w = isMarriage ? MARRIAGE_SIZE : PERSON_W;
        const h = isMarriage ? MARRIAGE_SIZE : PERSON_H;
        return {
            ...n,
            position: { x: pos.x - w / 2, y: pos.y - h / 2 },
        };
    });

    return { nodes: laidOut, edges };
}

export default function FamilyGraph({ data }: Props) {
    const { nodes, edges } = useMemo(() => buildGraph(data), [data]);

    if (data.persons.length === 0) {
        return (
            <div className="text-center text-gray-500 p-6">
                No family members yet.
            </div>
        );
    }

    return (
        <div style={{ width: "100%", height: "600px" }}>
            <ReactFlow nodes={nodes} edges={edges} fitView>
                <Background />
                <Controls />
            </ReactFlow>
        </div>
    );
}
